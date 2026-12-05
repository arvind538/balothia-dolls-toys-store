'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
    Search,
    Plus,
    X,
    ChevronLeft,
    ChevronRight,
    Mail,
    User,
    Lock,
    Loader2,
    Truck,
    ShieldCheck,
    ShoppingBag,
    MoreVertical,
    Eye,
    Trash2,
    AlertTriangle,
    Bike,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, inr } from '@/lib/api';
import { Field, PasswordStrength } from '@/components/AuthUI';
import { isEmail, isPhone, pwError } from '@/lib/validators';
import { ago, dateOnly } from '@/lib/format';

const POLL_MS = 20000;

const ROLE_META = {
    user: {
        label: 'Customer',
        tabLabel: 'Customers',
        pill: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
        activeBtn: 'border-[#0b2a5b] bg-blue-50/80 text-[#0b2a5b] shadow-xs',
    },
    admin: {
        label: 'Admin',
        tabLabel: 'Admins',
        pill: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
        activeBtn: 'border-blue-700 bg-blue-50/80 text-blue-800 shadow-xs',
    },
    delivery: {
        label: 'Delivery Partner',
        tabLabel: 'Delivery Partners',
        pill: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
        activeBtn: 'border-amber-600 bg-amber-50/80 text-amber-900 shadow-xs',
    },
};

const TABS = [
    ['', 'All'],
    ['user', ROLE_META.user.tabLabel],
    ['admin', ROLE_META.admin.tabLabel],
    ['delivery', ROLE_META.delivery.tabLabel],
];

const CREATE_ROLES = [
    { value: 'admin', label: 'Admin', icon: ShieldCheck },
    { value: 'user', label: 'Customer', icon: ShoppingBag },
    { value: 'delivery', label: 'Delivery Partner', icon: Truck },
];

const isNew = (d) => Boolean(d) && Date.now() - new Date(d).getTime() < 86400000;
const stop = (e) => e.stopPropagation();

function RolePill({ role }) {
    const cfg = ROLE_META[role] || { label: role || 'Member', pill: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' };
    return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${cfg.pill}`}>
            {cfg.label}
        </span>
    );
}

/* Orders cell: customers show their order count (click = their orders), delivery partners show completed deliveries */
function OrdersCell({ u }) {
    if (u.role === 'delivery') {
        return (
            <Link
                href={`/admin/orders?deliveryBoy=${u._id}`}
                onClick={stop}
                className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-50 hover:underline"
            >
                <Bike size={13} />
                {u.deliveries ?? 0} deliveries
            </Link>
        );
    }

    return (
        <div className="flex flex-col items-start gap-0.5">
            <Link
                href={`/admin/orders?q=${encodeURIComponent(u.email)}`}
                onClick={stop}
                title="View this customer's orders"
                className="inline-flex min-w-[28px] items-center justify-center rounded-md px-1.5 py-0.5 text-sm font-bold text-blue-700 transition hover:bg-blue-50 hover:underline"
            >
                {u.orders ?? 0}
            </Link>
            {u.pendingOrders > 0 && (
                <span className="text-[10px] font-semibold text-amber-600">{u.pendingOrders} awaiting payment</span>
            )}
            {u.lastOrderAt && <span className="text-[10px] text-slate-400">Last: {dateOnly(u.lastOrderAt)}</span>}
        </div>
    );
}

/* Spent cell: deliveries are not purchases, so partners show a dash */
function SpentCell({ u }) {
    if (u.role === 'delivery') return <span className="text-slate-400">—</span>;
    return <span className="font-semibold text-slate-900">{inr(u.spent ?? 0)}</span>;
}

/* ---------------- Create account modal ---------------- */

function CreateModal({ defaultRole = 'admin', onClose, onCreated }) {
    const initialRole = ROLE_META[defaultRole] ? defaultRole : 'admin';
    const [f, setF] = useState({ name: '', email: '', phone: '', password: '', role: initialRole });
    const [touched, setTouched] = useState({});
    const [busy, setBusy] = useState(false);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const raf = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    const handleClose = useCallback(() => {
        setVisible(false);
        setTimeout(() => onClose(), 180);
    }, [onClose]);

    const errors = useMemo(() => {
        const e = {};
        const trimmedName = f.name.trim();
        const trimmedEmail = f.email.trim();

        if (!trimmedName) e.name = 'Full name is required.';
        else if (trimmedName.length < 2) e.name = 'Full name must be at least 2 characters.';

        if (!trimmedEmail) e.email = 'Email address is required.';
        else if (!isEmail(trimmedEmail)) e.email = 'Please enter a valid email address.';

        if (!f.phone) e.phone = 'Mobile number is required.';
        else if (!isPhone(f.phone)) e.phone = 'Please enter a valid 10-digit mobile number.';

        const pe = pwError(f.password);
        if (!f.password) e.password = 'Password is required.';
        else if (pe) e.password = pe;

        return e;
    }, [f]);

    const bind = (k, tf = (v) => v) => ({
        value: f[k],
        error: touched[k] ? errors[k] : '',
        onChange: (e) => {
            const nextVal = tf(e.target.value);
            setF((prev) => ({ ...prev, [k]: nextVal }));
        },
        onBlur: () => setTouched((prev) => ({ ...prev, [k]: true })),
    });

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape' && !busy) handleClose();
        };
        const prevOverflow = document.body.style.overflow;
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [busy, handleClose]);

    const submit = async (e) => {
        e.preventDefault();
        setTouched({ name: true, email: true, phone: true, password: true });
        if (Object.keys(errors).length > 0) return;

        setBusy(true);
        const payload = {
            name: f.name.trim(),
            email: f.email.trim().toLowerCase(),
            phone: f.phone,
            password: f.password,
        };
        try {
            if (f.role === 'delivery') {
                // Delivery partners have their own endpoint (it sets the delivery role, vehicle and salary fields).
                await api('/admin/delivery-boys', { method: 'POST', body: payload });
            } else {
                await api('/admin/users', { method: 'POST', body: { ...payload, role: f.role } });
            }
            toast.success(`${ROLE_META[f.role]?.label || 'Account'} created successfully.`);
            await onCreated();
            handleClose();
        } catch (err) {
            toast.error(err?.message || 'Unable to create account.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-user-modal-title"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !busy) handleClose();
            }}
            className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] transition-opacity duration-200 sm:items-center sm:p-4 ${visible ? 'opacity-100' : 'opacity-0'}`}
        >
            <form
                onSubmit={submit}
                noValidate
                className={`max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200/80 bg-white p-5 shadow-2xl transition-all duration-200 ease-out sm:rounded-2xl sm:p-6 ${visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-4 scale-[0.98] opacity-0 sm:translate-y-0'}`}
            >
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                        <h2 id="create-user-modal-title" className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                            Create Account
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">Add a customer, admin, or delivery partner to Balothia.</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={busy}
                        aria-label="Close modal"
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="mt-4 space-y-4">
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">Select Role</label>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {CREATE_ROLES.map(({ value, label, icon: Icon }) => {
                                const active = f.role === value;
                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        onClick={() => setF((prev) => ({ ...prev, role: value }))}
                                        className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition sm:text-sm ${active ? ROLE_META[value].activeBtn : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}
                                    >
                                        <Icon size={15} className="shrink-0" />
                                        <span className="truncate">{label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <Field label="Full Name" icon={User} placeholder="Enter full name" autoFocus {...bind('name')} />
                        </div>
                        <Field label="Email Address" icon={Mail} type="email" placeholder="name@example.com" {...bind('email')} />
                        <Field
                            label="Mobile Number"
                            prefix="+91"
                            type="tel"
                            inputMode="numeric"
                            placeholder="10-digit mobile number"
                            {...bind('phone', (v) => v.replace(/\D/g, '').slice(0, 10))}
                        />
                        <div className="sm:col-span-2">
                            <Field label="Password" icon={Lock} type="password" placeholder="Minimum 8 characters" autoComplete="new-password" {...bind('password')} />
                            <div className="mt-1.5">
                                <PasswordStrength value={f.password} />
                            </div>
                        </div>
                    </div>

                    {f.role === 'admin' && (
                        <div className="rounded-xl border border-amber-200/80 bg-amber-50/90 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                            Use a verified email address you control. Password-reset OTPs are sent directly to this inbox.
                        </div>
                    )}
                    {f.role === 'delivery' && (
                        <div className="rounded-xl border border-sky-200/80 bg-sky-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-sky-900">
                            Delivery partners sign in with these credentials. Add vehicle and salary details from the Delivery Partners page.
                        </div>
                    )}

                    <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={busy}
                            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={busy}
                            className="btn inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold sm:w-auto"
                        >
                            {busy && <Loader2 size={16} className="animate-spin" />}
                            {busy ? 'Creating...' : 'Create Account'}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}

/* ---------------- Confirm delete modal ---------------- */

function ConfirmDeleteModal({ targetUser, onClose, onConfirmed }) {
    const [busy, setBusy] = useState(false);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const raf = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    const handleClose = useCallback(() => {
        if (busy) return;
        setVisible(false);
        setTimeout(() => onClose(), 180);
    }, [busy, onClose]);

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && handleClose();
        const prevOverflow = document.body.style.overflow;
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [handleClose]);

    const roleLabel = ROLE_META[targetUser.role]?.label || 'user';

    const confirm = async () => {
        setBusy(true);
        try {
            // A delivery partner is deleted through the delivery-boys endpoint, which blocks deletion while orders are active.
            const endpoint =
                targetUser.role === 'delivery' ? `/admin/delivery-boys/${targetUser._id}` : `/admin/users/${targetUser._id}`;
            await api(endpoint, { method: 'DELETE' });
            toast.success(`${targetUser.name} has been removed`);
            await onConfirmed();
            handleClose();
        } catch (err) {
            toast.error(err?.message || 'Unable to delete this account.');
            setBusy(false);
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !busy) handleClose();
            }}
            className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] transition-opacity duration-200 sm:items-center sm:p-4 ${visible ? 'opacity-100' : 'opacity-0'}`}
        >
            <div
                className={`w-full max-w-sm overflow-hidden rounded-t-2xl border border-slate-200/80 bg-white shadow-2xl transition-all duration-200 ease-out sm:rounded-2xl ${visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-4 scale-[0.98] opacity-0 sm:translate-y-0'}`}
            >
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div className="flex items-start gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red-50 text-red-600">
                            <AlertTriangle size={18} />
                        </span>
                        <div>
                            <h2 id="confirm-delete-title" className="text-base font-bold text-slate-900">
                                Delete {roleLabel}?
                            </h2>
                            <p className="mt-0.5 text-xs text-slate-500">This action cannot be undone.</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={busy}
                        aria-label="Close"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="px-5 py-4">
                    <p className="text-sm text-slate-600">
                        Are you sure you want to permanently remove <b className="text-slate-900">{targetUser.name}</b> ({targetUser.email}) from Balothia?
                    </p>
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 px-5 py-4">
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={busy}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={confirm}
                        disabled={busy}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.99] disabled:opacity-60"
                    >
                        {busy && <Loader2 size={15} className="animate-spin" />}
                        {busy ? 'Deleting...' : 'Delete Account'}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ---------------- Row actions menu (fixed position, never clipped) ---------------- */

function RowActionMenu({ targetUser, onView, onDelete }) {
    const [coords, setCoords] = useState(null);
    const btnRef = useRef(null);
    const menuRef = useRef(null);
    const open = Boolean(coords);

    const toggleMenu = (e) => {
        e.stopPropagation();
        if (open) {
            setCoords(null);
            return;
        }
        const rect = btnRef.current?.getBoundingClientRect();
        if (!rect) return;
        const menuWidth = 190;
        const menuHeight = 96;
        const left = Math.max(12, Math.min(window.innerWidth - menuWidth - 12, rect.right - menuWidth));
        const spaceBelow = window.innerHeight - rect.bottom;
        const top = spaceBelow >= menuHeight + 8 ? rect.bottom + 6 : Math.max(12, rect.top - menuHeight - 6);
        setCoords({ top, left, width: menuWidth });
    };

    useEffect(() => {
        if (!open) return;
        const handleOutside = (e) => {
            if (menuRef.current?.contains(e.target) || btnRef.current?.contains(e.target)) return;
            setCoords(null);
        };
        const handleEsc = (e) => e.key === 'Escape' && setCoords(null);
        const closeOnScroll = () => setCoords(null);
        document.addEventListener('mousedown', handleOutside);
        window.addEventListener('keydown', handleEsc);
        window.addEventListener('scroll', closeOnScroll, true);
        window.addEventListener('resize', closeOnScroll);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            window.removeEventListener('keydown', handleEsc);
            window.removeEventListener('scroll', closeOnScroll, true);
            window.removeEventListener('resize', closeOnScroll);
        };
    }, [open]);

    return (
        <div className="relative inline-flex">
            <button
                ref={btnRef}
                type="button"
                onClick={toggleMenu}
                aria-label={`Actions for ${targetUser.name}`}
                aria-expanded={open}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${open ? 'border-blue-200 bg-blue-50 text-[#0b2a5b]' : 'border-transparent text-slate-500 hover:border-slate-200 hover:bg-slate-100 hover:text-[#0b2a5b]'}`}
            >
                <MoreVertical size={16} />
            </button>

            {open && coords && (
                <div
                    ref={menuRef}
                    role="menu"
                    style={{ position: 'fixed', top: `${coords.top}px`, left: `${coords.left}px`, width: `${coords.width}px` }}
                    className="z-50 overflow-hidden rounded-xl border border-slate-200/90 bg-white py-1 shadow-xl ring-1 ring-black/5"
                >
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setCoords(null);
                            onView(targetUser);
                        }}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-blue-50/80 hover:text-[#0b2a5b]"
                    >
                        <Eye size={14} className="text-blue-600" />
                        View Details
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setCoords(null);
                            onDelete(targetUser);
                        }}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-red-600 transition hover:bg-red-50/80"
                    >
                        <Trash2 size={14} />
                        Delete
                    </button>
                </div>
            )}
        </div>
    );
}

/* ---------------- Page ---------------- */

function Users() {
    const sp = useSearchParams();
    const router = useRouter();

    const role = sp.get('role') || '';
    const q = sp.get('search') || '';
    const page = Math.max(1, Number(sp.get('page') || 1) || 1);
    const qs = sp.toString();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState(q);
    const [creating, setCreating] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [lastSync, setLastSync] = useState(null);

    const closeCreate = useCallback(() => setCreating(false), []);

    useEffect(() => {
        setSearch(q);
    }, [q]);

    const update = useCallback(
        (obj) => {
            const p = new URLSearchParams(sp.toString());
            Object.entries(obj).forEach(([k, v]) => {
                if (v === '' || v == null) p.delete(k);
                else p.set(k, String(v));
            });
            if (!('page' in obj)) p.delete('page');
            const s = p.toString();
            router.replace(s ? `/admin/users?${s}` : '/admin/users', { scroll: false });
        },
        [router, sp]
    );

    useEffect(() => {
        const t = setTimeout(() => {
            const trimmed = search.trim();
            if (trimmed !== q) update({ search: trimmed });
        }, 350);
        return () => clearTimeout(t);
    }, [search, q, update]);

    // silent = true for background refreshes, so a failed poll does not spam error toasts
    const load = useCallback(
        async (silent = false) => {
            try {
                const res = await api(`/admin/users?limit=15&${qs}`);
                setData(res);
                setLastSync(new Date());
            } catch (e) {
                if (!silent) toast.error(e?.message || 'Failed to load users.');
            }
        },
        [qs]
    );

    // Initial load and reload whenever the filter, search or page changes
    useEffect(() => {
        let active = true;
        setLoading(true);
        load().finally(() => {
            if (active) setLoading(false);
        });
        return () => {
            active = false;
        };
    }, [load]);

    // Live updates: every 20 seconds, when the tab regains focus, and when another admin action fires an event
    useEffect(() => {
        const refresh = () => {
            if (document.visibilityState === 'visible') load(true);
        };
        const timer = setInterval(refresh, POLL_MS);
        window.addEventListener('focus', refresh);
        window.addEventListener('bt:admin-activity', refresh);
        return () => {
            clearInterval(timer);
            window.removeEventListener('focus', refresh);
            window.removeEventListener('bt:admin-activity', refresh);
        };
    }, [load]);

    // The role filter is applied by the server, so the page's items are already the right ones
    const items = data?.items || [];

    const c = data?.counts || {};
    const countOf = (v) => (v === '' ? (c.user || 0) + (c.admin || 0) + (c.delivery || 0) : c[v] || 0);

    const viewUser = (u) => router.push(`/admin/users/${u._id}`);

    return (
        <div className="space-y-5">
            {/* Header & Search/Add */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-[#0b2a5b] sm:text-2xl">Users &amp; Team Directory</h1>
                    <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">Manage customers, administrators, and delivery partners across Balothia.</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                        </span>
                        Live · updated {lastSync ? lastSync.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1 sm:w-64 md:w-72">
                        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search name, email, or mobile..."
                            aria-label="Search users"
                            className="input w-full rounded-xl !pl-9 text-sm"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={() => setCreating(true)}
                        className="btn inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-xs transition active:scale-[0.99]"
                    >
                        <Plus size={16} />
                        <span>Add User</span>
                    </button>
                </div>
            </div>

            {/* Role Filter Tabs */}
            <div className="overflow-x-auto pb-1">
                <div role="tablist" aria-label="Filter users by role" className="inline-flex min-w-max rounded-xl border border-slate-200/80 bg-white p-1 text-xs font-semibold shadow-2xs sm:text-sm">
                    {TABS.map(([v, l]) => {
                        const active = role === v;
                        return (
                            <button
                                key={v}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => update({ role: v })}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition-all sm:px-4 ${active ? 'bg-[#0b2a5b] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                            >
                                <span>{l}</span>
                                {data && (
                                    <span className={`rounded-full px-1.5 py-0.5 text-[11px] ${active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                        {countOf(v)}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Desktop & Tablet Table (md and up) */}
            <div className={`card hidden overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-2xs transition-opacity duration-200 md:block ${loading && data ? 'opacity-60' : 'opacity-100'}`}>
                <table className="w-full min-w-[860px] border-collapse text-sm">
                    <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <th className="px-4 py-3">User</th>
                            <th className="px-4 py-3">Mobile</th>
                            <th className="px-4 py-3">Role</th>
                            <th className="px-4 py-3">Orders</th>
                            <th className="px-4 py-3">Spent</th>
                            <th className="px-4 py-3">Joined</th>
                            <th className="px-4 py-3">Last Login</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {!data &&
                            [1, 2, 3, 4].map((i) => (
                                <tr key={i}>
                                    <td colSpan={8} className="px-4 py-3">
                                        <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
                                    </td>
                                </tr>
                            ))}

                        {items.map((u) => (
                            <tr key={u._id} onClick={() => viewUser(u)} className="cursor-pointer transition-colors hover:bg-blue-50/40">
                                <td className="px-4 py-3.5">
                                    <div className="flex items-center gap-3">
                                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0b2a5b] text-xs font-bold text-white">
                                            {u.name?.[0]?.toUpperCase() || '?'}
                                        </span>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <p className="truncate font-semibold text-slate-900">{u.name}</p>
                                                {isNew(u.createdAt) && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">NEW</span>}
                                            </div>
                                            <p className="truncate text-xs text-slate-500">{u.email}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">{u.phone ? `+91 ${u.phone}` : '—'}</td>
                                <td className="whitespace-nowrap px-4 py-3.5">
                                    <RolePill role={u.role} />
                                </td>
                                <td className="px-4 py-3.5">
                                    <OrdersCell u={u} />
                                </td>
                                <td className="whitespace-nowrap px-4 py-3.5">
                                    <SpentCell u={u} />
                                </td>
                                <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">{dateOnly(u.createdAt)}</td>
                                <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">{ago(u.lastLoginAt)}</td>
                                <td className="whitespace-nowrap px-4 py-3.5 text-right">
                                    <RowActionMenu targetUser={u} onView={viewUser} onDelete={setDeleteTarget} />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {data && items.length === 0 && (
                    <div className="py-12 text-center">
                        <p className="text-sm font-medium text-slate-600">No matching users found.</p>
                        <p className="mt-1 text-xs text-slate-400">Try clearing your search or switching role tabs.</p>
                    </div>
                )}
            </div>

            {/* Mobile Cards (< md) */}
            <div className="space-y-3 md:hidden">
                {!data && [1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />)}

                {items.map((u) => (
                    <div
                        key={u._id}
                        onClick={() => viewUser(u)}
                        className="cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition hover:border-blue-300 hover:shadow-sm active:scale-[0.99]"
                    >
                        <div className="flex items-start justify-between gap-2.5">
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#0b2a5b] text-sm font-bold text-white">
                                    {u.name?.[0]?.toUpperCase() || '?'}
                                </span>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <p className="truncate text-sm font-semibold text-slate-900">{u.name}</p>
                                        {isNew(u.createdAt) && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">NEW</span>}
                                    </div>
                                    <p className="truncate text-xs text-slate-500">{u.email}</p>
                                    {u.phone && <p className="mt-0.5 text-xs text-slate-500">+91 {u.phone}</p>}
                                </div>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1.5">
                                <RolePill role={u.role} />
                                <div onClick={stop}>
                                    <RowActionMenu targetUser={u} onView={viewUser} onDelete={setDeleteTarget} />
                                </div>
                            </div>
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5 text-xs">
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{u.role === 'delivery' ? 'Deliveries' : 'Orders'}</p>
                                <div onClick={stop} className="mt-0.5">
                                    {u.role === 'delivery' ? (
                                        <Link href={`/admin/orders?deliveryBoy=${u._id}`} className="font-bold text-amber-700 hover:underline">
                                            {u.deliveries ?? 0}
                                        </Link>
                                    ) : (
                                        <Link href={`/admin/orders?q=${encodeURIComponent(u.email)}`} className="font-bold text-blue-700 hover:underline">
                                            {u.orders ?? 0}
                                        </Link>
                                    )}
                                </div>
                            </div>
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Spent</p>
                                <p className="mt-0.5 font-bold text-slate-900">{u.role === 'delivery' ? '—' : inr(u.spent ?? 0)}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Last order</p>
                                <p className="mt-0.5 font-medium text-slate-700">{u.lastOrderAt ? dateOnly(u.lastOrderAt) : '—'}</p>
                            </div>
                        </div>

                        {u.pendingOrders > 0 && (
                            <p className="mt-2 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">
                                {u.pendingOrders} order{u.pendingOrders === 1 ? '' : 's'} awaiting payment
                            </p>
                        )}
                    </div>
                ))}

                {data && items.length === 0 && (
                    <div className="rounded-2xl border border-slate-200/80 bg-white py-10 text-center text-sm text-slate-500">No matching users found.</div>
                )}
            </div>

            {/* Pagination */}
            {(data?.pages || 1) > 1 && (
                <div className="flex items-center justify-center gap-3 pt-1">
                    <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => update({ page: page - 1 })}
                        aria-label="Previous page"
                        className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-40"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <span className="text-xs font-medium text-slate-600 sm:text-sm">
                        Page <strong>{page}</strong> of <strong>{data.pages}</strong>
                    </span>
                    <button
                        type="button"
                        disabled={page >= data.pages}
                        onClick={() => update({ page: page + 1 })}
                        aria-label="Next page"
                        className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-40"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            )}

            {creating && (
                <CreateModal
                    defaultRole={role === 'delivery' || role === 'user' ? role : 'admin'}
                    onClose={closeCreate}
                    onCreated={() => load(true)}
                />
            )}

            {deleteTarget && (
                <ConfirmDeleteModal targetUser={deleteTarget} onClose={() => setDeleteTarget(null)} onConfirmed={() => load(true)} />
            )}
        </div>
    );
}

export default function AdminUsersPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center py-20 text-sm text-slate-500">Loading users...</div>}>
            <Users />
        </Suspense>
    );
}