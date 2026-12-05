'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Search,
    Mail,
    Phone,
    Hash,
    Trash2,
    CheckCheck,
    Inbox,
    ArrowLeft,
    Clock,
    RotateCcw,
    ChevronLeft,
    ChevronRight,
    User,
    ExternalLink,
    Send,
    Loader2,
    MessageSquare,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { ago, dateTime } from '@/lib/format';

const TABS = [
    { value: '', label: 'All', key: 'all' },
    { value: 'new', label: 'New', key: 'new' },
    { value: 'read', label: 'Open', key: 'read' },
    { value: 'resolved', label: 'Resolved', key: 'resolved' },
];

const TOPICS = [
    'Order status',
    'Return or refund',
    'Cancellation',
    'Product question',
    'Payment issue',
    'Feedback',
    'Other',
];

const STATUS_STYLE = {
    new: 'bg-blue-100 text-blue-700 ring-blue-200',
    read: 'bg-slate-100 text-slate-600 ring-slate-200',
    resolved: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
};

const STATUS_LABEL = {
    new: 'New',
    read: 'Open',
    resolved: 'Resolved',
};

const AVATAR_GRADIENTS = [
    'from-[#0b2a5b] to-blue-600',
    'from-indigo-600 to-violet-500',
    'from-emerald-600 to-teal-500',
    'from-amber-500 to-orange-500',
    'from-rose-500 to-pink-500',
];

const avatarGradient = (seed = '') => {
    let sum = 0;
    for (let i = 0; i < seed.length; i += 1) sum += seed.charCodeAt(i);
    return AVATAR_GRADIENTS[sum % AVATAR_GRADIENTS.length];
};

const SIGN = '\n\nKind regards,\nBalothia Refrigeration Support Team';

// Quick-reply templates. {name} is replaced with the customer's first name.
const TEMPLATES = [
    [
        'Order update',
        (n) =>
            `Dear ${n},\n\nThank you for reaching out to us. We have reviewed your order and it is currently being processed. We will share the dispatch details as soon as it ships.${SIGN}`,
    ],
    [
        'Return approved',
        (n) =>
            `Dear ${n},\n\nWe regret the inconvenience caused. Your return request has been approved. Please pack the item securely in its original packaging with all accessories. Our team will be in touch shortly with the pickup arrangements.${SIGN}`,
    ],
    [
        'Request details',
        (n) =>
            `Dear ${n},\n\nThank you for contacting us. To assist you promptly, could you please share your order reference number along with a clear photograph or brief video of the concern?${SIGN}`,
    ],
    [
        'Apology',
        (n) =>
            `Dear ${n},\n\nPlease accept our sincere apologies for the inconvenience experienced. We are investigating this matter on priority and will provide an update shortly.${SIGN}`,
    ],
];

// Notifies the sidebar badge and dashboard widgets to refresh.
const notifyChange = () => window.dispatchEvent(new Event('bt:messages-changed'));

function Bubble({ who, name, text, time }) {
    const admin = who === 'admin';
    return (
        <div className={`flex ${admin ? 'justify-end' : 'justify-start'}`}>
            <div
                className={`max-w-[88%] rounded-2xl px-4 py-2.5 shadow-sm transition-all duration-200 sm:max-w-[75%] ${admin
                    ? 'rounded-br-md bg-gradient-to-br from-[#0b2a5b] to-blue-700 text-white'
                    : 'rounded-bl-md border border-slate-200/80 bg-white text-slate-800'
                    }`}
            >
                <p className={`text-[11px] font-bold ${admin ? 'text-blue-200' : 'text-slate-500'}`}>
                    {admin ? `${name || 'Support'} · Support` : name}
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed">{text}</p>
                <p className={`mt-1.5 text-right text-[10px] ${admin ? 'text-blue-200/80' : 'text-slate-400'}`}>
                    {dateTime(time)}
                </p>
            </div>
        </div>
    );
}

function Detail({ m, onBack, onStatus, onDelete, onChanged }) {
    const [full, setFull] = useState(null);
    const [text, setText] = useState('');
    const [resolve, setResolve] = useState(false);
    const [sending, setSending] = useState(false);
    const threadRef = useRef(null);

    const first = (m.name || 'Customer').trim().split(/\s+/)[0];
    const status = full?.status || m.status;

    // Load the full conversation thread for the selected message.
    useEffect(() => {
        let alive = true;
        setFull(null);
        setText('');
        setResolve(false);

        api(`/admin/messages/${m._id}`)
            .then((d) => alive && setFull(d))
            .catch((e) => toast.error(e.message));

        return () => {
            alive = false;
        };
    }, [m._id]);

    // Refresh the thread if the list reports new replies while it is open.
    useEffect(() => {
        if (!full || m.replyCount === undefined) return;
        const currentCount = full.replies?.length ?? full.replyCount ?? 0;
        if (m.replyCount !== currentCount) {
            api(`/admin/messages/${m._id}`)
                .then((d) => setFull(d))
                .catch(() => { });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [m.replyCount, m._id]);

    // Keep the newest message in view inside the thread container only (the page itself does not jump).
    useEffect(() => {
        const el = threadRef.current;
        if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }, [full?.replies?.length, m._id]);

    const send = async (e) => {
        e?.preventDefault();
        if (sending) return;
        if (text.trim().length < 2) {
            toast.error('Please enter a reply before sending.');
            return;
        }

        setSending(true);
        try {
            const d = await api(`/admin/messages/${m._id}/reply`, {
                method: 'POST',
                body: { message: text.trim(), resolve },
            });
            setFull(d.message);
            setText('');
            setResolve(false);

            if (d.emailed) {
                toast.success('Reply sent by email and saved in the customer account.');
            } else {
                toast.success('Reply saved in the customer account. Email delivery is currently unavailable.', {
                    duration: 6000,
                });
            }

            notifyChange();
            onChanged();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            {/* Header */}
            <header className="flex items-center gap-3 border-b border-slate-100 bg-white px-4 py-3.5 sm:px-5">
                <button
                    type="button"
                    onClick={onBack}
                    aria-label="Back to conversations"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 active:scale-95 lg:hidden"
                >
                    <ArrowLeft size={17} />
                </button>

                <span
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-sm font-extrabold text-white shadow-md ${avatarGradient(m._id)}`}
                >
                    {(m.name || '?')[0].toUpperCase()}
                </span>

                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-slate-900 sm:text-base">{m.name}</p>
                    <p className="flex items-center gap-1 text-xs text-slate-500">
                        <Clock size={11} className="shrink-0" />
                        <span className="truncate">Opened {ago(m.createdAt)}</span>
                    </p>
                </div>

                <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${STATUS_STYLE[status] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}
                >
                    {STATUS_LABEL[status] || status}
                </span>
            </header>

            <div className="space-y-4 p-4 sm:p-5">
                {/* Customer details */}
                <div className="grid gap-2 text-sm sm:grid-cols-2">
                    <a
                        href={`mailto:${m.email}`}
                        className="group flex min-w-0 items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                    >
                        <Mail size={15} className="shrink-0 text-slate-400 group-hover:text-blue-600" />
                        <span className="truncate">{m.email}</span>
                    </a>

                    {m.phone && (
                        <a
                            href={`tel:${m.phone}`}
                            className="group flex min-w-0 items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                            <Phone size={15} className="shrink-0 text-slate-400 group-hover:text-blue-600" />
                            <span className="truncate">+91 {m.phone}</span>
                        </a>
                    )}

                    {m.orderId && (
                        <Link
                            href={`/admin/orders?q=${encodeURIComponent(m.orderId.replace('#', ''))}`}
                            className="group flex min-w-0 items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                            <Hash size={15} className="shrink-0 text-slate-400 group-hover:text-blue-600" />
                            <span className="truncate">Order {m.orderId}</span>
                            <ExternalLink size={12} className="ml-auto shrink-0 text-slate-400" />
                        </Link>
                    )}

                    {m.userId && (
                        <Link
                            href={`/admin/users/${m.userId}`}
                            className="group flex min-w-0 items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                            <User size={15} className="shrink-0 text-slate-400 group-hover:text-blue-600" />
                            <span className="truncate">Customer profile</span>
                            <ExternalLink size={12} className="ml-auto shrink-0 text-slate-400" />
                        </Link>
                    )}
                </div>

                <div>
                    <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 ring-1 ring-indigo-100">
                        {m.topic}
                    </span>
                </div>

                {/* Conversation thread */}
                <div
                    ref={threadRef}
                    role="log"
                    aria-live="polite"
                    className="max-h-[48vh] min-h-[200px] space-y-3 overflow-y-auto rounded-2xl border border-slate-200/80 bg-gradient-to-b from-slate-50 to-white p-3 sm:p-4"
                >
                    <Bubble who="customer" name={m.name} text={m.message} time={m.createdAt} />

                    {!full && <div className="h-14 w-3/4 animate-pulse rounded-2xl bg-slate-100" />}

                    {(full?.replies || []).map((r) => (
                        <Bubble
                            key={r._id}
                            who={r.from}
                            name={r.from === 'admin' ? r.name : m.name}
                            text={r.message}
                            time={r.createdAt}
                        />
                    ))}
                </div>

                {/* Reply composer */}
                <form onSubmit={send} className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3.5 sm:p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-xs font-bold text-slate-500">Templates</span>
                        {TEMPLATES.map(([label, make]) => (
                            <button
                                key={label}
                                type="button"
                                onClick={() => setText(make(first))}
                                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 active:scale-95"
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <textarea
                        rows={4}
                        maxLength={2000}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={(e) => {
                            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                                e.preventDefault();
                                send(e);
                            }
                        }}
                        placeholder={`Write a reply to ${first}…`}
                        className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#0b2a5b] focus:ring-2 focus:ring-[#0b2a5b]/15"
                    />

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-slate-600">
                            <input
                                type="checkbox"
                                checked={resolve}
                                onChange={(e) => setResolve(e.target.checked)}
                                className="h-4 w-4 rounded border-slate-300 text-[#0b2a5b] focus:ring-[#0b2a5b]"
                            />
                            <span>Mark as resolved after sending</span>
                        </label>

                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                            <span className="text-xs tabular-nums text-slate-400">{text.length}/2000</span>
                            <button
                                type="submit"
                                disabled={sending}
                                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#0b2a5b] to-blue-700 px-5 text-sm font-bold text-white shadow-md transition hover:shadow-lg active:scale-[0.98] disabled:opacity-60"
                            >
                                {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                                <span>{sending ? 'Sending…' : 'Send reply'}</span>
                            </button>
                        </div>
                    </div>

                    <p className="text-[11px] text-slate-400">
                        The reply is emailed to the customer and saved in their account inbox. Press Ctrl + Enter to send.
                    </p>
                </form>

                {/* Status and delete actions */}
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                    {status !== 'resolved' ? (
                        <button
                            type="button"
                            onClick={() => onStatus(m, 'resolved')}
                            className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 active:scale-[0.98]"
                        >
                            <CheckCheck size={16} />
                            <span>Mark as resolved</span>
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => onStatus(m, 'read')}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
                        >
                            <RotateCcw size={16} />
                            <span>Reopen</span>
                        </button>
                    )}

                    {status === 'read' && (
                        <button
                            type="button"
                            onClick={() => onStatus(m, 'new')}
                            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
                        >
                            Mark as unread
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => onDelete(m)}
                        className="ml-auto inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 active:scale-[0.98]"
                    >
                        <Trash2 size={16} />
                        <span>Delete</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function AdminMessages() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState('');
    const [topic, setTopic] = useState('');
    const [search, setSearch] = useState('');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState(null);
    const [ready, setReady] = useState(false);

    // Debounced search
    useEffect(() => {
        const t = setTimeout(() => {
            setQ(search.trim());
            setPage(1);
        }, 350);
        return () => clearTimeout(t);
    }, [search]);

    const load = useCallback(() => {
        const p = new URLSearchParams({ page, limit: 20 });
        if (status) p.set('status', status);
        if (topic) p.set('topic', topic);
        if (q) p.set('q', q);

        return api(`/admin/messages?${p}`)
            .then((d) => {
                setData(d);
                setSelected((s) => (s ? d.items.find((i) => i._id === s._id) || s : s));
            })
            .catch((e) => toast.error(e.message))
            .finally(() => setLoading(false));
    }, [page, status, topic, q]);

    const patchLocal = useCallback((id, next) => {
        setData((d) => d && { ...d, items: d.items.map((i) => (i._id === id ? { ...i, status: next } : i)) });
        setSelected((s) => (s && s._id === id ? { ...s, status: next } : s));
    }, []);

    const changeStatus = useCallback(
        async (m, next, quiet = false) => {
            const prev = m.status;
            patchLocal(m._id, next);
            try {
                await api(`/admin/messages/${m._id}`, { method: 'PATCH', body: { status: next } });
                if (!quiet) toast.success(`Conversation marked as ${STATUS_LABEL[next].toLowerCase()}.`);
                notifyChange();
                load();
            } catch (e) {
                patchLocal(m._id, prev);
                toast.error(e.message);
            }
        },
        [load, patchLocal]
    );

    const openMessage = useCallback(
        (m) => {
            setSelected(m);
            if (m.status === 'new') changeStatus(m, 'read', true);
        },
        [changeStatus]
    );

    // Lets the one-time URL handler below always call the latest openMessage.
    const openRef = useRef(openMessage);
    openRef.current = openMessage;

    const remove = async (m) => {
        if (!window.confirm(`Permanently delete the conversation with ${m.name}? This cannot be undone.`)) return;
        try {
            await api(`/admin/messages/${m._id}`, { method: 'DELETE' });
            toast.success('Conversation deleted.');
            setSelected((s) => (s?._id === m._id ? null : s));
            notifyChange();
            load();
        } catch (e) {
            toast.error(e.message);
        }
    };

    // Reads ?status= and ?open= once when the page is opened.
    useEffect(() => {
        const p = new URLSearchParams(window.location.search);
        if (p.get('status')) setStatus(p.get('status'));
        setReady(true);

        const id = p.get('open');
        if (id) {
            api(`/admin/messages/${id}`)
                .then((msg) => msg && openRef.current(msg))
                .catch(() => { });
            window.history.replaceState(null, '', '/admin/messages');
        }
    }, []);

    useEffect(() => {
        if (!ready) return;
        setLoading(true);
        load();
    }, [load, ready]);

    // Periodic refresh and live activity updates
    useEffect(() => {
        if (!ready) return undefined;
        const t = setInterval(load, 30000);
        window.addEventListener('bt:admin-activity', load);
        return () => {
            clearInterval(t);
            window.removeEventListener('bt:admin-activity', load);
        };
    }, [load, ready]);

    const items = data?.items || [];
    const counts = data?.counts || {};
    const pendingReplies = (counts.new || 0) + (counts.read || 0);

    return (
        <div className="min-w-0 space-y-5">
            {/* Hero header */}
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b2a5b] via-blue-800 to-indigo-700 p-5 text-white shadow-lg sm:p-6">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-cyan-300/10 blur-2xl" />

                <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-blue-200">Customer support</p>
                        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Messages</h1>
                        <p className="mt-1 text-sm text-blue-100/90">
                            {counts.new > 0
                                ? `${counts.new} new ${counts.new === 1 ? 'conversation is' : 'conversations are'} waiting for your reply.`
                                : 'All enquiries are reviewed. Great work.'}
                        </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 lg:min-w-[420px]">
                        {[
                            { label: 'New', value: counts.new ?? 0, icon: MessageSquare, tone: 'text-blue-200' },
                            { label: 'Open', value: pendingReplies - (counts.new || 0), icon: Inbox, tone: 'text-amber-200' },
                            { label: 'Resolved', value: counts.resolved ?? 0, icon: CheckCheck, tone: 'text-emerald-200' },
                        ].map(({ label, value, icon: Icon, tone }) => (
                            <div key={label} className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-semibold text-blue-100/90">{label}</span>
                                    <Icon size={14} className={tone} />
                                </div>
                                <p className="mt-1.5 text-xl font-extrabold tabular-nums">{data ? value : '—'}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Filters: search, topic and status tabs */}
            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-3.5">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                    <div className="relative flex-1">
                        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search name, email, or order ID…"
                            aria-label="Search messages"
                            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#0b2a5b] focus:bg-white focus:ring-2 focus:ring-[#0b2a5b]/15"
                        />
                    </div>
                    <select
                        aria-label="Filter by topic"
                        value={topic}
                        onChange={(e) => {
                            setTopic(e.target.value);
                            setPage(1);
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-[#0b2a5b] focus:bg-white focus:ring-2 focus:ring-[#0b2a5b]/15 sm:w-56"
                    >
                        <option value="">All topics</option>
                        {TOPICS.map((t) => (
                            <option key={t} value={t}>
                                {t}
                            </option>
                        ))}
                    </select>
                </div>

                <div role="tablist" aria-label="Message status filters" className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
                    {TABS.map((tab) => {
                        const active = status === tab.value;
                        return (
                            <button
                                key={tab.value || 'all'}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => {
                                    setStatus(tab.value);
                                    setPage(1);
                                }}
                                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-200 active:scale-[0.97] sm:text-sm ${active
                                    ? 'bg-[#0b2a5b] text-white shadow-md'
                                    : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                                    }`}
                            >
                                <span>{tab.label}</span>
                                <span
                                    className={`inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}
                                >
                                    {data ? counts[tab.key] ?? 0 : '…'}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Master-detail layout */}
            <div className="grid items-start gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
                {/* Conversation list */}
                <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm lg:sticky lg:top-4">
                    <div
                        className={`max-h-[calc(100vh-22rem)] min-h-[260px] divide-y divide-slate-100 overflow-y-auto transition-opacity duration-300 ${loading && data ? 'opacity-60' : 'opacity-100'
                            }`}
                    >
                        {!data &&
                            [1, 2, 3, 4].map((i) => <div key={i} className="m-3 h-20 animate-pulse rounded-xl bg-slate-100" />)}

                        {data && items.length === 0 && (
                            <div className="grid min-h-[260px] place-items-center px-4 py-12 text-center">
                                <div>
                                    <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100">
                                        <Inbox className="h-7 w-7 text-slate-400" />
                                    </div>
                                    <p className="mt-3 font-bold text-slate-800">No messages found</p>
                                    <p className="mt-1 text-xs text-slate-500">Customer enquiries will appear here once submitted.</p>
                                </div>
                            </div>
                        )}

                        {items.map((m) => {
                            const isNew = m.status === 'new';
                            const active = selected?._id === m._id;
                            const customerReplied = isNew && m.lastReplyBy === 'customer';

                            return (
                                <button
                                    key={m._id}
                                    type="button"
                                    onClick={() => openMessage(m)}
                                    className={`group relative flex w-full items-start gap-3 p-3.5 text-left transition-colors duration-200 ${active ? 'bg-blue-50/70' : 'bg-white hover:bg-slate-50/80'
                                        }`}
                                >
                                    {active && (
                                        <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#0b2a5b]" />
                                    )}

                                    <span className="relative shrink-0">
                                        <span
                                            className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br text-sm font-extrabold text-white shadow-sm transition duration-200 group-hover:scale-105 ${avatarGradient(m._id)}`}
                                        >
                                            {(m.name || '?')[0].toUpperCase()}
                                        </span>
                                        {isNew && (
                                            <span aria-hidden="true" className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-blue-600 ring-2 ring-white" />
                                        )}
                                    </span>

                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-center justify-between gap-2">
                                            <span className={`truncate text-sm ${isNew ? 'font-extrabold text-slate-900' : 'font-semibold text-slate-700'}`}>
                                                {m.name}
                                            </span>
                                            <span className="shrink-0 text-[11px] text-slate-400">{ago(m.lastActivityAt || m.createdAt)}</span>
                                        </span>

                                        <span className="mt-1 flex flex-wrap items-center gap-1.5">
                                            <span className="truncate rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                                                {m.topic}
                                            </span>
                                            {customerReplied && (
                                                <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-800">
                                                    Customer replied
                                                </span>
                                            )}
                                            {!customerReplied && m.lastReplyBy === 'admin' && m.status !== 'resolved' && (
                                                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                                                    Replied
                                                </span>
                                            )}
                                            {m.status === 'resolved' && (
                                                <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700">
                                                    Resolved
                                                </span>
                                            )}
                                            {m.replyCount > 0 && (
                                                <span className="text-[11px] text-slate-400">
                                                    {m.replyCount} {m.replyCount === 1 ? 'reply' : 'replies'}
                                                </span>
                                            )}
                                        </span>

                                        <span className="mt-1.5 line-clamp-2 block text-xs leading-relaxed text-slate-500">{m.message}</span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {(data?.pages || 1) > 1 && (
                        <div className="flex items-center justify-center gap-3 border-t border-slate-100 bg-slate-50/60 p-2.5">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage((p) => p - 1)}
                                aria-label="Previous page"
                                className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-blue-50 active:scale-95 disabled:opacity-40"
                            >
                                <ChevronLeft size={16} />
                            </button>
                            <span className="text-xs font-semibold text-slate-600 tabular-nums">
                                Page {page} of {data.pages}
                            </span>
                            <button
                                type="button"
                                disabled={page >= data.pages}
                                onClick={() => setPage((p) => p + 1)}
                                aria-label="Next page"
                                className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-blue-50 active:scale-95 disabled:opacity-40"
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    )}
                </div>

                {/* Conversation panel: full-screen on mobile, side panel on desktop */}
                <div
                    className={
                        selected
                            ? 'fixed inset-0 z-[60] overflow-y-auto bg-slate-50 p-3 sm:p-4 lg:static lg:z-auto lg:overflow-visible lg:bg-transparent lg:p-0'
                            : 'hidden lg:block'
                    }
                >
                    {selected ? (
                        <Detail
                            key={selected._id}
                            m={selected}
                            onBack={() => setSelected(null)}
                            onStatus={changeStatus}
                            onDelete={remove}
                            onChanged={load}
                        />
                    ) : (
                        <div className="grid min-h-[420px] place-items-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                            <div>
                                <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50">
                                    <MessageSquare className="h-8 w-8 text-blue-400" />
                                </div>
                                <p className="mt-4 font-bold text-slate-700">Select a conversation</p>
                                <p className="mt-1 text-xs text-slate-500">
                                    Choose a customer message from the list to read the full history and reply.
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}