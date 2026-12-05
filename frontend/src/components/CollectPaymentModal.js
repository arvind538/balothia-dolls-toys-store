'use client';
import { useEffect, useRef, useState } from 'react';
import { Banknote, QrCode, Loader2, CheckCircle2, RefreshCw, Timer } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, inr } from '@/lib/api';
import Modal from '@/components/Modal';

const POLL_MS = 3000;

export default function CollectPaymentModal({ order, open, onClose, onPaid }) {
    const [tab, setTab] = useState('upi');
    const [qr, setQr] = useState(null); // { qrImageUrl, amount, expiresAt }
    const [loadingQr, setLoadingQr] = useState(false);
    const [paid, setPaid] = useState(false);
    const [busyCash, setBusyCash] = useState(false);
    const pollRef = useRef(null);
    const requestedRef = useRef(false);

    const stopPolling = () => {
        if (pollRef.current) {
            clearInterval(pollRef.current);
            pollRef.current = null;
        }
    };

    // Reset everything when the popup closes, and stop polling.
    useEffect(() => {
        if (!open) {
            stopPolling();
            setQr(null);
            setPaid(false);
            setTab('upi');
            requestedRef.current = false;
        }
        return stopPolling;
    }, [open]);

    const finishPaid = (method) => {
        setPaid(true);
        stopPolling();
        toast.success(method === 'cash' ? 'Cash payment recorded' : 'Payment received via UPI');
        setTimeout(() => {
            onPaid?.();
            onClose?.();
        }, 1400);
    };

    const checkStatus = async () => {
        if (!order) return;
        try {
            const res = await api(`/delivery/orders/${order._id}/door-payment`);
            if (res?.paid) finishPaid(res.method);
        } catch {
            // Keep polling. A single failed request should not stop the flow.
        }
    };

    const generateQr = async () => {
        if (!order) return;
        setLoadingQr(true);
        try {
            const res = await api(`/delivery/orders/${order._id}/door-qr`, { method: 'POST' });
            setQr(res);
            stopPolling();
            pollRef.current = setInterval(checkStatus, POLL_MS);
        } catch (e) {
            toast.error(e.message);
        } finally {
            setLoadingQr(false);
        }
    };

    // Create the QR automatically the first time the UPI tab opens.
    useEffect(() => {
        if (open && tab === 'upi' && !qr && !paid && !requestedRef.current) {
            requestedRef.current = true;
            generateQr();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, tab, qr, paid]);

    const confirmCash = async () => {
        if (!order) return;
        setBusyCash(true);
        try {
            await api(`/delivery/orders/${order._id}/cash-collected`, { method: 'POST' });
            finishPaid('cash');
        } catch (e) {
            toast.error(e.message);
        } finally {
            setBusyCash(false);
        }
    };

    if (!order) return null;

    const amount = order.totalPrice || 0;
    const items = order.items || [];
    const itemCount = items.reduce((s, i) => s + (i.qty || 1), 0);

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="md"
            icon={Banknote}
            title="Collect payment (COD)"
            subtitle={`Order #${String(order._id).slice(-6).toUpperCase()} · ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
        >
            <div className="space-y-4">
                {/* Amount and product list */}
                <div className="rounded-2xl bg-amber-50 p-4 text-center">
                    <p className="text-xs font-semibold text-amber-700">Amount to collect</p>
                    <p className="mt-1 text-4xl font-black text-amber-900">{inr(amount)}</p>
                </div>

                <div className="max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                    {items.map((it, idx) => (
                        <div key={it.product || idx} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                            <span className="min-w-0 truncate font-semibold text-slate-800">
                                {it.name} <span className="text-slate-400">× {it.qty || 1}</span>
                            </span>
                            <span className="shrink-0 font-bold text-slate-900">{inr((it.price || 0) * (it.qty || 1))}</span>
                        </div>
                    ))}
                </div>

                {/* Method tabs */}
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
                    {[
                        { key: 'upi', label: 'UPI QR', icon: QrCode },
                        { key: 'cash', label: 'Cash', icon: Banknote },
                    ].map(({ key, label, icon: Icon }) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setTab(key)}
                            disabled={paid}
                            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition ${tab === key ? 'bg-[#0b2a5b] text-white shadow-xs' : 'text-slate-600 hover:bg-white'
                                }`}
                        >
                            <Icon size={15} />
                            <span>{label}</span>
                        </button>
                    ))}
                </div>

                {/* Paid success state */}
                {paid && (
                    <div className="flex flex-col items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                        <CheckCircle2 size={44} className="text-emerald-600" />
                        <p className="text-base font-extrabold text-emerald-800">Payment received</p>
                        <p className="text-xs text-emerald-700">You can now mark the order as delivered.</p>
                    </div>
                )}

                {/* UPI QR panel */}
                {!paid && tab === 'upi' && (
                    <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                        {loadingQr && !qr && (
                            <div className="grid h-[260px] w-full place-items-center text-sm text-slate-500">
                                <Loader2 className="mr-2 animate-spin text-blue-600" size={18} />
                                Generating QR…
                            </div>
                        )}

                        {qr && (
                            <>
                                <img
                                    src={qr.qrImageUrl}
                                    alt={`UPI QR for ${inr(qr.amount)}`}
                                    className="h-[240px] w-[240px] rounded-xl border border-slate-200 bg-white object-contain p-2"
                                />
                                <p className="text-center text-sm font-bold text-slate-900">Ask the customer to scan and pay {inr(qr.amount)}</p>
                                <p className="flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                                    <Loader2 size={13} className="animate-spin" />
                                    Waiting for payment… this updates automatically
                                </p>
                                <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                                    <Timer size={12} />
                                    Valid for {Math.round((new Date(qr.expiresAt).getTime() - Date.now()) / 60000)} minutes
                                </p>
                                <button
                                    type="button"
                                    onClick={generateQr}
                                    disabled={loadingQr}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                >
                                    <RefreshCw size={12} className={loadingQr ? 'animate-spin' : ''} />
                                    Generate new QR
                                </button>
                            </>
                        )}
                    </div>
                )}

                {/* Cash panel */}
                {!paid && tab === 'cash' && (
                    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                        <p className="text-sm text-slate-600">
                            Collect <b className="text-slate-900">{inr(amount)}</b> in cash from the customer, then confirm below.
                        </p>
                        <button
                            type="button"
                            onClick={confirmCash}
                            disabled={busyCash}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60"
                        >
                            {busyCash ? <Loader2 size={16} className="animate-spin" /> : <Banknote size={16} />}
                            <span>{busyCash ? 'Recording…' : `Cash received ${inr(amount)}`}</span>
                        </button>
                    </div>
                )}
            </div>
        </Modal>
    );
}