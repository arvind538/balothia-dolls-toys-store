'use client';

import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
    Loader2,
    KeyRound,
    User,
    Phone,
    Mail,
    Bike,
    ShieldCheck,
    Eye,
    EyeOff,
    ArrowLeft,
    CheckCircle2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function DeliveryProfile() {
    const { user } = useAuth();

    const [f, setF] = useState({
        currentPassword: '',
        newPassword: '',
        confirm: '',
    });
    const [busy, setBusy] = useState(false);
    const [showPass, setShowPass] = useState({
        current: false,
        next: false,
        confirm: false,
    });

    const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
    const toggleVis = (k) => setShowPass((s) => ({ ...s, [k]: !s[k] }));

    const submit = async (e) => {
        e.preventDefault();

        const currentPassword = f.currentPassword.trim();
        const newPassword = f.newPassword.trim();
        const confirm = f.confirm.trim();

        if (!currentPassword) {
            return toast.error('Please enter your current password');
        }
        if (newPassword.length < 6) {
            return toast.error('New password must be at least 6 characters');
        }
        if (newPassword === currentPassword) {
            return toast.error('New password must be different from current password');
        }
        if (newPassword !== confirm) {
            return toast.error('New passwords do not match');
        }

        setBusy(true);
        try {
            await api('/delivery/change-password', {
                method: 'POST',
                body: { currentPassword, newPassword },
            });
            toast.success('Password updated successfully');
            setF({ currentPassword: '', newPassword: '', confirm: '' });
        } catch (err) {
            toast.error(err?.message || 'Unable to update password');
        } finally {
            setBusy(false);
        }
    };

    const passwordRules = [
        { ok: f.newPassword.length >= 6, label: 'At least 6 characters' },
        {
            ok: Boolean(f.newPassword && f.currentPassword && f.newPassword !== f.currentPassword),
            label: 'Different from current password',
        },
        {
            ok: Boolean(f.newPassword && f.confirm && f.newPassword === f.confirm),
            label: 'Matches confirm password',
        },
    ];

    return (
        <div className="w-full p-4 sm:p-6 lg:p-7">
            <div className="w-full space-y-5">
                {/* Page Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs sm:px-6">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/delivery"
                            aria-label="Back to orders"
                            title="Back to orders"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 active:scale-95"
                        >
                            <ArrowLeft size={16} />
                        </Link>
                        <div>
                            <h1 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
                                Partner Profile & Security
                            </h1>
                            <p className="text-xs font-medium text-slate-500">
                                Account details & password management
                            </p>
                        </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                        <ShieldCheck size={14} />
                        <span>Verified Rider</span>
                    </span>
                </div>

                {/* Full-Width Responsive Grid */}
                <div className="grid w-full grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Left Column: Rider Account Card */}
                    <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6 lg:col-span-5">
                        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
                            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#0b2a5b] text-lg font-black text-white shadow-2xs">
                                {(user?.name || 'D')[0].toUpperCase()}
                            </span>
                            <div className="min-w-0">
                                <h2 className="truncate text-base font-extrabold text-slate-900 sm:text-lg">
                                    {user?.name || 'Delivery Partner'}
                                </h2>
                                <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                                    <Bike size={14} />
                                    <span>Balothia Delivery Fleet</span>
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 space-y-3.5 text-sm">
                            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                                <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-500">
                                    <User size={15} className="text-slate-400" />
                                    Full Name
                                </span>
                                <span className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                                    {user?.name || '—'}
                                </span>
                            </div>

                            {user?.phone && (
                                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                                    <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-500">
                                        <Phone size={15} className="text-slate-400" />
                                        Mobile
                                    </span>
                                    <span className="text-xs font-bold text-slate-900 sm:text-sm">
                                        {user.phone}
                                    </span>
                                </div>
                            )}

                            {user?.email && (
                                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                                    <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-500">
                                        <Mail size={15} className="text-slate-400" />
                                        Email
                                    </span>
                                    <span className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                                        {user.email}
                                    </span>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Right Column: Change Password Form */}
                    <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6 lg:col-span-7">
                        <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                                <KeyRound size={19} />
                            </span>
                            <div>
                                <h2 className="text-base font-extrabold text-slate-900">
                                    Change Password
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Keep your delivery account secure with a strong password
                                </p>
                            </div>
                        </div>

                        <form onSubmit={submit} noValidate className="space-y-4">
                            <div>
                                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                    Current password
                                </label>
                                <div className="relative">
                                    <input
                                        required
                                        type={showPass.current ? 'text' : 'password'}
                                        placeholder="Enter current password"
                                        value={f.currentPassword}
                                        onChange={(e) => set('currentPassword', e.target.value)}
                                        className="input w-full !rounded-xl !pr-10"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => toggleVis('current')}
                                        aria-label={showPass.current ? 'Hide password' : 'Show password'}
                                        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                                    >
                                        {showPass.current ? <EyeOff size={17} /> : <Eye size={17} />}
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                        New password
                                    </label>
                                    <div className="relative">
                                        <input
                                            required
                                            type={showPass.next ? 'text' : 'password'}
                                            placeholder="At least 6 characters"
                                            value={f.newPassword}
                                            onChange={(e) => set('newPassword', e.target.value)}
                                            className="input w-full !rounded-xl !pr-10"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => toggleVis('next')}
                                            aria-label={showPass.next ? 'Hide password' : 'Show password'}
                                            className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                                        >
                                            {showPass.next ? <EyeOff size={17} /> : <Eye size={17} />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                        Confirm new password
                                    </label>
                                    <div className="relative">
                                        <input
                                            required
                                            type={showPass.confirm ? 'text' : 'password'}
                                            placeholder="Re-enter new password"
                                            value={f.confirm}
                                            onChange={(e) => set('confirm', e.target.value)}
                                            className="input w-full !rounded-xl !pr-10"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => toggleVis('confirm')}
                                            aria-label={showPass.confirm ? 'Hide password' : 'Show password'}
                                            className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                                        >
                                            {showPass.confirm ? <EyeOff size={17} /> : <Eye size={17} />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Live Password Checklist */}
                            <div className="flex flex-wrap gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                                {passwordRules.map((rule) => (
                                    <span
                                        key={rule.label}
                                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${rule.ok
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-white text-slate-500 border border-slate-200/70'
                                            }`}
                                    >
                                        <CheckCircle2
                                            size={13}
                                            className={rule.ok ? 'text-emerald-600' : 'text-slate-300'}
                                        />
                                        <span>{rule.label}</span>
                                    </span>
                                ))}
                            </div>

                            <div className="pt-1">
                                <button
                                    type="submit"
                                    disabled={busy}
                                    className="btn inline-flex w-full items-center justify-center gap-2 !rounded-xl !py-2.5 text-sm font-bold sm:w-auto sm:px-6"
                                >
                                    {busy && <Loader2 className="animate-spin" size={16} />}
                                    <span>{busy ? 'Updating...' : 'Update Password'}</span>
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            </div>
        </div>
    );
}