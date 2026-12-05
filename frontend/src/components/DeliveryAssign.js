'use client';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';

export default function DeliveryAssign({ order, onAssigned }) {
    const [boys, setBoys] = useState([]);
    const [selected, setSelected] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => { api('/admin/delivery-boys').then(setBoys).catch(() => { }); }, []);

    const assign = async () => {
        if (!selected) return toast.error('Please choose a delivery partner');
        setBusy(true);
        try {
            await api(`/admin/orders/${order._id}/assign-delivery`, { method: 'POST', body: { deliveryBoyId: selected } });
            toast.success('Order assigned');
            onAssigned();
        } catch (e) {
            toast.error(e.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="rounded-xl border bg-slate-50 p-4">
            <p className="mb-2 text-sm font-bold text-slate-800">Delivery assignment</p>
            {order.deliveryBoy ? (
                <p className="text-sm text-slate-700">
                    Assigned to <b>{order.deliveryBoy.name}</b> — status: <b>{order.deliveryStatus}</b>
                </p>
            ) : (
                <div className="flex gap-2">
                    <select value={selected} onChange={(e) => setSelected(e.target.value)} className="input flex-1">
                        <option value="">Choose a delivery partner</option>
                        {boys.map((b) => <option key={b._id} value={b._id}>{b.name} ({b.activeOrders} active)</option>)}
                    </select>
                    <button onClick={assign} disabled={busy} className="btn">Assign</button>
                </div>
            )}
        </div>
    );
}