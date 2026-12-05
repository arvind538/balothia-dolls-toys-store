'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
    User, Lock, Mail, Package, Heart, LogOut, ShieldCheck, IndianRupee,
    ChevronRight, CalendarDays, Loader2, LayoutDashboard, Bike,
    CheckCircle2, Sparkles, ArrowUpRight, KeyRound, Phone,
} from 'lucide-react';
import { api, inr } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Field, PasswordStrength, ServerError } from '@/components/AuthUI';
import { isPhone, pwError } from '@/lib/validators';

/* ---------------- Desktop Sidebar Item Styling ---------------- */
const desktopNavCls = (active) =>
    `group relative flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${active
        ? 'bg-[#0b2a5b] text-white shadow-md shadow-blue-950/15'
        : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#0b2a5b]'
    }`;

/* ---------------- Stat Card ---------------- */
function StatCard({ href, icon: Icon, label, value, subtext, loading, accent = 'blue' }) {
    const accents = {
        blue: 'bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white',
        rose: 'bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white',
        emerald: 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
    };

    return (
        <Link
            href={href}
            className="group relative flex min-w-0 items-center gap-3.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-300/80 hover:shadow-lg hover:shadow-blue-950/5 sm:gap-4 sm:p-5"
        >
            <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl transition-colors duration-300 sm:h-12 sm:w-12 ${accents[accent]}`}>
                <Icon size={20} strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
                {loading ? (
                    <div className="mt-1.5 h-6 w-20 animate-pulse rounded-md bg-slate-200" />
                ) : (
                    <p className="mt-0.5 truncate text-lg font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                        {value}
                    </p>
                )}
                {subtext && <p className="mt-0.5 truncate text-[11px] text-slate-400">{subtext}</p>}
            </div>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-50 text-slate-400 transition-all duration-300 group-hover:bg-blue-50 group-hover:text-blue-700">
                <ChevronRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5" />
            </span>
        </Link>
    );
}

/* ---------------- Delivery Partner Banner ---------------- */
function DeliveryPartnerBanner() {
    return (
        <div className="mb-5 flex flex-col items-start justify-between gap-3.5 rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-blue-50 to-white p-4 shadow-sm sm:mb-6 sm:flex-row sm:items-center sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20 sm:h-11 sm:w-11">
                    <Bike size={20} />
                </span>
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-slate-900">Delivery Partner Account</p>
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-700">
                            Active
                        </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                        Manage assigned deliveries, live routes, and payouts from your partner workspace.
                    </p>
                </div>
            </div>
            <Link
                href="/delivery"
                className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 sm:w-auto"
            >
                Open Dashboard <ArrowUpRight size={15} />
            </Link>
        </div>
    );
}

/* ---------------- Personal Info Form ---------------- */
function PersonalInfo({ user, updateUser }) {
    const [f, setF] = useState({ name: user.name || '', phone: user.phone || '' });
    const [touched, setTouched] = useState({});
    const [busy, setBusy] = useState(false);
    const [serverError, setServerError] = useState('');

    useEffect(() => {
        setF({ name: user.name || '', phone: user.phone || '' });
    }, [user.name, user.phone]);

    const errors = {};
    if (f.name.trim().length < 2) errors.name = 'Please enter at least 2 letters';
    else if (!/^[\p{L} .'-]+$/u.test(f.name.trim())) errors.name = 'The name should contain only letters.';
    if (!f.phone) errors.phone = 'Enter the mobile number';
    else if (!isPhone(f.phone)) errors.phone = 'Enter a valid 10-digit mobile number';

    const dirty = f.name.trim() !== (user.name || '') || f.phone !== (user.phone || '');

    const submit = async (e) => {
        e.preventDefault();
        setTouched({ name: true, phone: true });
        if (Object.keys(errors).length || !dirty) return;
        setBusy(true);
        setServerError('');
        try {
            const d = await api('/auth/profile', {
                method: 'PUT',
                body: { name: f.name.trim(), phone: f.phone },
            });
            updateUser(d.user);
            toast.success('Profile updated successfully!');
        } catch (err) {
            setServerError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} noValidate className="min-w-0 space-y-5 sm:space-y-6">
            <ServerError msg={serverError} />

            {/* Responsive 2-column grid on tablet/desktop */}
            <div className="grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-5">
                <div className="min-w-0">
                    <Field
                        label="Full Name"
                        icon={User}
                        placeholder="Your full name"
                        autoComplete="name"
                        value={f.name}
                        error={touched.name ? errors.name : ''}
                        onChange={(e) => {
                            setF({ ...f, name: e.target.value });
                            setServerError('');
                        }}
                        onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                    />
                </div>

                <div className="min-w-0">
                    <Field
                        label="Mobile Number"
                        prefix="+91"
                        type="tel"
                        inputMode="numeric"
                        placeholder="10-digit mobile number"
                        autoComplete="tel-national"
                        value={f.phone}
                        error={touched.phone ? errors.phone : ''}
                        onChange={(e) => {
                            setF({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) });
                            setServerError('');
                        }}
                        onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                    />
                </div>
            </div>

            {/* Verified Email Block */}
            <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Registered Email Address
                    </label>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                        <CheckCircle2 size={12} /> Verified & Locked
                    </span>
                </div>
                <div className="mt-2.5 flex min-w-0 items-center gap-3 text-sm font-medium text-slate-800">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-slate-500 shadow-xs ring-1 ring-slate-200/80">
                        <Mail size={16} />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{user.email}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    For security reasons, your primary email cannot be changed directly. Contact Balothia Support for assistance.
                </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-center text-xs text-slate-400 sm:text-left">
                    {dirty ? 'You have unsaved changes.' : 'All profile details are up to date.'}
                </p>
                <div className="flex w-full items-center gap-3 sm:w-auto">
                    {dirty && !busy && (
                        <button
                            type="button"
                            onClick={() => {
                                setF({ name: user.name || '', phone: user.phone || '' });
                                setTouched({});
                            }}
                            className="w-full rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 sm:w-auto"
                        >
                            Discard
                        </button>
                    )}
                    <button
                        disabled={!dirty || busy}
                        className="btn w-full justify-center !rounded-xl !px-6 !py-2.5 shadow-sm transition-all disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        {busy && <Loader2 size={16} className="animate-spin" />}
                        {busy ? 'Saving…' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </form>
    );
}

/* ---------------- Change Password Form ---------------- */
function ChangePassword() {
    const EMPTY = { current: '', next: '', confirm: '' };
    const [f, setF] = useState(EMPTY);
    const [touched, setTouched] = useState({});
    const [busy, setBusy] = useState(false);
    const [serverError, setServerError] = useState('');

    const errors = {};
    if (!f.current) errors.current = 'Enter your current password';
    const ne = pwError(f.next);
    if (ne) errors.next = ne;
    else if (f.next === f.current) errors.next = 'The new password must be different from the old one.';
    if (!f.confirm) errors.confirm = 'Enter the password again';
    else if (f.confirm !== f.next) errors.confirm = 'The passwords do not match.';

    const bind = (k) => ({
        value: f[k],
        error: touched[k] ? errors[k] : '',
        onChange: (e) => {
            setF({ ...f, [k]: e.target.value });
            setServerError('');
        },
        onBlur: () => setTouched((t) => ({ ...t, [k]: true })),
    });

    const submit = async (e) => {
        e.preventDefault();
        setTouched({ current: true, next: true, confirm: true });
        if (Object.keys(errors).length) return;
        setBusy(true);
        setServerError('');
        try {
            await api('/auth/change-password', {
                method: 'PUT',
                body: { currentPassword: f.current, newPassword: f.next },
            });
            toast.success('Your password has been updated securely.');
            setF(EMPTY);
            setTouched({});
        } catch (err) {
            setServerError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} noValidate className="min-w-0 space-y-5">
            <ServerError msg={serverError} />

            <div className="min-w-0 max-w-lg space-y-4 sm:space-y-5">
                <div className="min-w-0">
                    <Field
                        label="Current Password"
                        icon={KeyRound}
                        type="password"
                        placeholder="Enter current password"
                        autoComplete="current-password"
                        {...bind('current')}
                    />
                </div>

                <div className="min-w-0 space-y-4 rounded-xl border border-slate-200/70 bg-slate-50/60 p-3.5 sm:p-4">
                    <div className="min-w-0">
                        <Field
                            label="New Password"
                            icon={Lock}
                            type="password"
                            placeholder="Minimum 8 characters"
                            autoComplete="new-password"
                            {...bind('next')}
                        />
                        <div className="mt-2">
                            <PasswordStrength value={f.next} />
                        </div>
                    </div>

                    <div className="min-w-0">
                        <Field
                            label="Confirm New Password"
                            icon={Lock}
                            type="password"
                            placeholder="Re-enter new password"
                            autoComplete="new-password"
                            {...bind('confirm')}
                        />
                    </div>
                </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-center text-xs text-slate-400 sm:text-left">
                    Use at least 8 characters with a mix of letters & numbers.
                </p>
                <button
                    disabled={busy}
                    className="btn w-full justify-center !rounded-xl !px-6 !py-2.5 shadow-sm sm:w-auto"
                >
                    {busy && <Loader2 size={16} className="animate-spin" />}
                    {busy ? 'Updating…' : 'Update Password'}
                </button>
            </div>
        </form>
    );
}

/* ---------------- Main Profile Page ---------------- */
export default function ProfilePage() {
    const { user, updateUser, logout } = useAuth();
    const [tab, setTab] = useState('info');
    const [orders, setOrders] = useState(null);

    useEffect(() => {
        api('/orders/mine')
            .then(setOrders)
            .catch(() => setOrders([]));
    }, []);

    if (!user) return null;

    const initial = user.name?.[0]?.toUpperCase() || '?';
    const wishCount = user.wishlist?.length || 0;
    const validOrders = (orders || []).filter((o) => o.status !== 'Cancelled');
    const spent = validOrders.reduce((s, o) => s + o.totalPrice, 0);
    const since = user.createdAt
        ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
        : null;

    return (
        <div className="min-h-[80vh] overflow-x-hidden bg-slate-50/50 py-5 sm:py-10">
            <div className="wrap max-w-6xl">
                {user.role === 'delivery' && <DeliveryPartnerBanner />}

                {/* Classic Premium Hero Profile Header */}
                <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm sm:rounded-3xl">
                    {/* Decorative Cover */}
                    <div className="relative h-24 bg-gradient-to-r from-[#071d42] via-[#0b2a5b] to-blue-700 sm:h-36">
                        <div
                            className="absolute inset-0 opacity-15"
                            style={{
                                backgroundImage:
                                    'radial-gradient(circle at 20% 50%, #ffffff 1px, transparent 1px), radial-gradient(circle at 80% 30%, #ffffff 1px, transparent 1px)',
                                backgroundSize: '28px 28px',
                            }}
                        />
                        <div className="absolute right-4 top-4 hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-md sm:flex">
                            <Sparkles size={13} className="text-amber-300" /> Balothia Member
                        </div>
                    </div>

                    {/* Profile Identity Row */}
                    <div className="px-4 pb-5 sm:px-8 sm:pb-7">
                        <div className="-mt-10 flex flex-col gap-3.5 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
                            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
                                {/* Avatar */}
                                <div className="relative grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-[#0b2a5b] text-2xl font-extrabold text-white shadow-lg shadow-blue-950/20 ring-4 ring-white transition-transform duration-300 hover:scale-[1.03] sm:h-28 sm:w-28 sm:rounded-3xl sm:text-4xl">
                                    {initial}
                                    <span
                                        title="Active Account"
                                        className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500 sm:h-4 sm:w-4"
                                    />
                                </div>

                                {/* Name & Contact */}
                                <div className="min-w-0 sm:pb-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h1 className="truncate text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                                            {user.name}
                                        </h1>
                                        {user.role === 'admin' && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700 ring-1 ring-inset ring-blue-600/20">
                                                <ShieldCheck size={13} /> Admin
                                            </span>
                                        )}
                                        {user.role === 'delivery' && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                                                <Bike size={13} /> Partner
                                            </span>
                                        )}
                                    </div>

                                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-500 sm:text-sm">
                                        <span className="inline-flex max-w-full items-center gap-1.5 truncate">
                                            <Mail size={14} className="shrink-0 text-slate-400" />
                                            <span className="truncate">{user.email}</span>
                                        </span>
                                        {user.phone && (
                                            <span className="inline-flex items-center gap-1.5">
                                                <Phone size={14} className="shrink-0 text-slate-400" /> +91 {user.phone}
                                            </span>
                                        )}
                                        {since && (
                                            <span className="inline-flex items-center gap-1.5 text-slate-400">
                                                <CalendarDays size={14} className="shrink-0" /> Joined {since}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Quick Action Button */}
                            <div className="flex items-center gap-2.5 pt-1 sm:pb-1">
                                <Link
                                    href="/orders"
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 sm:w-auto"
                                >
                                    <Package size={15} /> Track Orders
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stats Overview Grid */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:mt-5 sm:grid-cols-3 sm:gap-4">
                    <StatCard
                        href="/orders"
                        icon={Package}
                        label="Total Orders"
                        value={orders?.length ?? 0}
                        subtext="View order history & invoices"
                        loading={orders === null}
                        accent="blue"
                    />
                    <StatCard
                        href="/wishlist"
                        icon={Heart}
                        label="Saved Wishlist"
                        value={`${wishCount} ${wishCount === 1 ? 'Item' : 'Items'}`}
                        subtext="Toys & items saved for later"
                        accent="rose"
                    />
                    <StatCard
                        href="/orders"
                        icon={IndianRupee}
                        label="Total Spent"
                        value={inr(spent)}
                        subtext={`Across ${validOrders.length} completed order${validOrders.length === 1 ? '' : 's'}`}
                        loading={orders === null}
                        accent="emerald"
                    />
                </div>

                {/* MOBILE & TABLET SEGMENTED TAB SWITCHER (< lg) */}
                <div className="mt-5 lg:hidden">
                    <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm">
                        <button
                            type="button"
                            onClick={() => setTab('info')}
                            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-all sm:text-sm ${tab === 'info'
                                ? 'bg-[#0b2a5b] text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-50'
                                }`}
                        >
                            <User size={16} className="shrink-0" />
                            <span>Personal Info</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab('password')}
                            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-all sm:text-sm ${tab === 'password'
                                ? 'bg-[#0b2a5b] text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-50'
                                }`}
                        >
                            <Lock size={16} className="shrink-0" />
                            <span>Password</span>
                        </button>
                    </div>
                </div>

                {/* Main Content Workspace */}
                <div className="mt-4 grid min-w-0 items-start gap-6 lg:mt-6 lg:grid-cols-[270px_1fr]">
                    {/* DESKTOP STICKY SIDEBAR (lg+) */}
                    <aside className="hidden min-w-0 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm lg:sticky lg:top-28 lg:block">
                        <p className="px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Account Settings
                        </p>
                        <nav className="flex flex-col gap-1">
                            <button onClick={() => setTab('info')} className={desktopNavCls(tab === 'info')}>
                                <span className="flex items-center gap-3">
                                    <User size={17} /> Personal Info
                                </span>
                                <ChevronRight
                                    size={15}
                                    className={`transition-transform ${tab === 'info' ? 'translate-x-0.5 text-white/80' : 'text-slate-300'
                                        }`}
                                />
                            </button>

                            <button onClick={() => setTab('password')} className={desktopNavCls(tab === 'password')}>
                                <span className="flex items-center gap-3">
                                    <Lock size={17} /> Security & Password
                                </span>
                                <ChevronRight
                                    size={15}
                                    className={`transition-transform ${tab === 'password' ? 'translate-x-0.5 text-white/80' : 'text-slate-300'
                                        }`}
                                />
                            </button>

                            <div className="my-1.5 border-t border-slate-100" />
                            <p className="px-3 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                Quick Shortcuts
                            </p>

                            <Link href="/orders" className={desktopNavCls(false)}>
                                <span className="flex items-center gap-3">
                                    <Package size={17} /> My Orders
                                </span>
                                <ArrowUpRight size={14} className="text-slate-400" />
                            </Link>

                            <Link href="/wishlist" className={desktopNavCls(false)}>
                                <span className="flex items-center gap-3">
                                    <Heart size={17} /> My Wishlist
                                </span>
                                <ArrowUpRight size={14} className="text-slate-400" />
                            </Link>

                            {user.role === 'admin' && (
                                <Link
                                    href="/admin"
                                    className="flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                                >
                                    <span className="flex items-center gap-3">
                                        <LayoutDashboard size={17} /> Admin Panel
                                    </span>
                                    <ArrowUpRight size={14} />
                                </Link>
                            )}

                            {user.role === 'delivery' && (
                                <Link
                                    href="/delivery"
                                    className="flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
                                >
                                    <span className="flex items-center gap-3">
                                        <Bike size={17} /> Delivery Dashboard
                                    </span>
                                    <ArrowUpRight size={14} />
                                </Link>
                            )}

                            <div className="my-1.5 border-t border-slate-100" />

                            <button
                                onClick={logout}
                                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                            >
                                <LogOut size={17} /> Sign Out
                            </button>
                        </nav>
                    </aside>

                    {/* Active Tab Panel */}
                    <section
                        key={tab}
                        className="anim-fade min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-8"
                    >
                        <div className="mb-5 flex items-start justify-between gap-4 border-b border-slate-100 pb-4 sm:mb-6 sm:pb-5">
                            <div className="min-w-0">
                                <h2 className="text-lg font-extrabold tracking-tight text-[#0b2a5b] sm:text-2xl">
                                    {tab === 'info' ? 'Personal Information' : 'Security & Password'}
                                </h2>
                                <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
                                    {tab === 'info'
                                        ? 'Manage your display name and contact details used for order updates.'
                                        : 'Update your account password to keep your Balothia account protected.'}
                                </p>
                            </div>
                            <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-50 text-[#0b2a5b] sm:grid">
                                {tab === 'info' ? <User size={20} /> : <Lock size={20} />}
                            </span>
                        </div>

                        {tab === 'info' ? (
                            <PersonalInfo user={user} updateUser={updateUser} />
                        ) : (
                            <ChangePassword />
                        )}
                    </section>
                </div>

                {/* MOBILE & TABLET QUICK SHORTCUTS & SIGN OUT (< lg) */}
                <div className="mt-5 space-y-2.5 lg:hidden">
                    <div className="grid grid-cols-2 gap-2.5">
                        <Link
                            href="/orders"
                            className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 text-xs font-bold text-slate-700 shadow-2xs transition active:scale-[0.99]"
                        >
                            <span className="flex items-center gap-2.5">
                                <Package size={16} className="text-blue-700" /> My Orders
                            </span>
                            <ChevronRight size={15} className="text-slate-400" />
                        </Link>

                        <Link
                            href="/wishlist"
                            className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 text-xs font-bold text-slate-700 shadow-2xs transition active:scale-[0.99]"
                        >
                            <span className="flex items-center gap-2.5">
                                <Heart size={16} className="text-rose-600" /> Wishlist
                            </span>
                            <ChevronRight size={15} className="text-slate-400" />
                        </Link>
                    </div>

                    {user.role === 'admin' && (
                        <Link
                            href="/admin"
                            className="flex w-full items-center justify-between rounded-2xl border border-blue-200/80 bg-blue-50/70 px-4 py-3.5 text-xs font-bold text-blue-800"
                        >
                            <span className="flex items-center gap-2.5">
                                <LayoutDashboard size={16} /> Open Admin Panel
                            </span>
                            <ArrowUpRight size={16} />
                        </Link>
                    )}

                    {user.role === 'delivery' && (
                        <Link
                            href="/delivery"
                            className="flex w-full items-center justify-between rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3.5 text-xs font-bold text-indigo-800"
                        >
                            <span className="flex items-center gap-2.5">
                                <Bike size={16} /> Open Delivery Dashboard
                            </span>
                            <ArrowUpRight size={16} />
                        </Link>
                    )}

                    <button
                        type="button"
                        onClick={logout}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200/80 bg-white px-4 py-3.5 text-xs font-bold text-rose-600 shadow-2xs transition hover:bg-rose-50 active:scale-[0.99]"
                    >
                        <LogOut size={16} /> Sign Out of Account
                    </button>
                </div>
            </div>
        </div>
    );
}