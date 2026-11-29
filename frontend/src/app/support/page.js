'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    ArrowLeft,
    Send,
    Loader2,
    MessageSquarePlus,
    Inbox,
    Hash,
    Headphones,
    CheckCircle2,
    Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { ago, dateTime } from '@/lib/format';

// What the customer sees as the status of a conversation.
const statusOf = (t) => {
    if (t.status === 'resolved') {
        return ['Resolved', 'border border-emerald-200 bg-emerald-50 text-emerald-800'];
    }
    if (t.lastReplyBy === 'admin') {
        return ['Replied', 'border border-[#0b2a5b]/15 bg-[#0b2a5b]/10 text-[#0b2a5b]'];
    }
    return ['Open', 'border border-amber-200 bg-amber-50 text-amber-900'];
};

const notifyChange = () => window.dispatchEvent(new Event('bt:support-changed'));

function Bubble({ mine, name, text, time }) {
    return (
        <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
            <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[78%] ${mine
                    ? 'rounded-br-md bg-gradient-to-br from-[#0b2a5b] to-[#133873] text-white'
                    : 'rounded-bl-md border border-amber-900/10 bg-[#FFFDF9] text-slate-800'
                    }`}
            >
                <div className="flex items-center justify-between gap-3">
                    <p
                        className={`text-[11px] font-bold uppercase tracking-wider ${mine ? 'text-amber-200/90' : 'text-[#0b2a5b]'
                            }`}
                    >
                        {name}
                    </p>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 sm:text-[15px]">
                    {text}
                </p>
                <p
                    className={`mt-1.5 text-[10px] font-medium ${mine ? 'text-blue-200/80' : 'text-slate-400'
                        }`}
                >
                    {dateTime(time)}
                </p>
            </div>
        </div>
    );
}

export default function SupportPage() {
    const [items, setItems] = useState(null);
    const [openId, setOpenId] = useState(null);
    const [thread, setThread] = useState(null);
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const endRef = useRef(null);

    const loadList = useCallback(
        () =>
            api('/support')
                .then(setItems)
                .catch((e) => {
                    toast.error(e.message);
                    setItems([]);
                }),
        []
    );

    const loadThread = useCallback(
        (id) =>
            api(`/support/${id}`)
                .then((d) => {
                    setThread(d);
                    notifyChange();
                })
                .catch((e) => toast.error(e.message)),
        []
    );

    useEffect(() => {
        loadList();
        const id = new URLSearchParams(window.location.search).get('open');
        if (id) setOpenId(id);
    }, [loadList]);

    useEffect(() => {
        setThread(null);
        setText('');
        if (openId) loadThread(openId);
    }, [openId, loadThread]);

    // Check for new replies every 30 seconds.
    useEffect(() => {
        const t = setInterval(() => {
            loadList();
            if (openId) loadThread(openId);
        }, 30000);
        return () => clearInterval(t);
    }, [openId, loadList, loadThread]);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, [thread?.replies?.length, thread?._id]);

    const send = async (e) => {
        e?.preventDefault();
        if (text.trim().length < 2) return toast.error('Please write a reply');
        setSending(true);
        try {
            const d = await api(`/support/${openId}/reply`, {
                method: 'POST',
                body: { message: text.trim() },
            });
            setThread(d);
            setText('');
            toast.success('Your reply has been sent');
            loadList();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSending(false);
        }
    };

    const select = (t) => {
        setOpenId(t._id);
        window.history.replaceState(null, '', `/support?open=${t._id}`);
    };

    const back = () => {
        setOpenId(null);
        window.history.replaceState(null, '', '/support');
        loadList();
    };

    return (
        <main className="min-h-screen overflow-x-clip bg-[radial-gradient(circle_at_top,#F4EDE2_0%,#FAF7F2_45%,#F6F2EA_100%)] text-slate-800">

            {/* ===================================
                CLASSIC PREMIUM HEADER BANNER
            =================================== */}

            <section className="relative isolate overflow-hidden border-b border-amber-200/20 bg-gradient-to-br from-[#071B3D] via-[#0B2A5B] to-[#133873] text-white">
                <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-28 right-0 h-80 w-80 rounded-full bg-amber-300/10 blur-3xl" />

                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.06]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                        backgroundSize: '36px 36px',
                    }}
                />

                <div className="wrap relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-11">
                    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                        <div className="min-w-0">
                            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-white/[0.08] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-200 backdrop-blur-sm">
                                <Headphones size={14} className="text-amber-300" />
                                Support Inbox
                            </span>

                            <h1 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl md:text-4xl">
                                My <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-amber-100 bg-clip-text text-transparent">Messages</span>
                            </h1>

                            <p className="mt-1.5 text-xs leading-6 text-blue-100/90 sm:text-sm">
                                Track your support tickets, read responses, and continue conversations with our team.
                            </p>
                        </div>

                        <Link
                            href="/contact"
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-200/30 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-amber-200/60 hover:bg-white/20 hover:text-amber-200 sm:text-sm"
                        >
                            <MessageSquarePlus size={16} className="text-amber-300" />
                            New Message
                        </Link>
                    </div>
                </div>
            </section>

            {/* ===================================
                INBOX & CONVERSATION WORKSPACE
            =================================== */}

            <section className="wrap relative mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
                <div className="grid items-start gap-5 lg:grid-cols-[380px_1fr] lg:gap-7">

                    {/* Conversation List */}
                    <div
                        className={`min-w-0 overflow-hidden rounded-2xl border border-amber-900/10 bg-white shadow-[0_14px_34px_-16px_rgba(11,42,91,0.14)] ${openId ? 'hidden lg:block' : ''
                            }`}
                    >
                        <div className="flex items-center justify-between border-b border-stone-100 bg-gradient-to-r from-[#FAF6EE] to-white px-4 py-3.5">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b2a5b]">
                                Conversations
                            </span>
                            {items && (
                                <span className="rounded-full bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-bold text-slate-600 ring-1 ring-amber-900/10">
                                    {items.length}
                                </span>
                            )}
                        </div>

                        <div className="max-h-[70vh] divide-y divide-stone-100 overflow-y-auto">
                            {!items &&
                                [1, 2, 3].map((i) => (
                                    <div
                                        key={i}
                                        className="m-3 h-20 animate-pulse rounded-xl bg-[#FAF7F2]"
                                    />
                                ))}

                            {items && items.length === 0 && (
                                <div className="grid place-items-center px-6 py-16 text-center">
                                    <div>
                                        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#FAF7F2] text-amber-800/70 ring-1 ring-amber-900/10">
                                            <Inbox className="h-6 w-6" />
                                        </div>
                                        <p className="mt-3 text-sm font-extrabold text-[#0b2a5b]">
                                            No messages yet
                                        </p>
                                        <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                                            Have a question about an order or product? Start a conversation with us.
                                        </p>
                                        <Link
                                            href="/contact"
                                            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0b2a5b] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#082046] hover:text-amber-200"
                                        >
                                            <MessageSquarePlus size={15} />
                                            Contact Us
                                        </Link>
                                    </div>
                                </div>
                            )}

                            {(items || []).map((t) => {
                                const [label, tone] = statusOf(t);
                                const active = openId === t._id;

                                return (
                                    <button
                                        key={t._id}
                                        type="button"
                                        onClick={() => select(t)}
                                        className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${active
                                            ? 'border-l-4 border-l-[#0b2a5b] bg-[#FAF6EE]'
                                            : 'border-l-4 border-l-transparent hover:bg-[#FAF7F2]/75'
                                            }`}
                                    >
                                        <span className="min-w-0 flex-1">
                                            <span className="flex items-center justify-between gap-2">
                                                <span
                                                    className={`truncate text-sm ${t.customerUnread
                                                        ? 'font-extrabold text-[#0b2a5b]'
                                                        : 'font-bold text-slate-800'
                                                        }`}
                                                >
                                                    {t.topic}
                                                </span>
                                                <span className="shrink-0 text-[11px] font-medium text-slate-400">
                                                    {ago(t.lastActivityAt || t.createdAt)}
                                                </span>
                                            </span>

                                            <span className="mt-1 line-clamp-2 block text-xs leading-5 text-slate-500">
                                                {t.message}
                                            </span>

                                            <span className="mt-2.5 flex flex-wrap items-center gap-2">
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${tone}`}
                                                >
                                                    {label}
                                                </span>
                                                {t.customerUnread && (
                                                    <span className="rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                                                        New reply
                                                    </span>
                                                )}
                                                {t.replyCount > 0 && (
                                                    <span className="text-[11px] font-medium text-slate-400">
                                                        {t.replyCount} {t.replyCount === 1 ? 'reply' : 'replies'}
                                                    </span>
                                                )}
                                            </span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Conversation Thread Panel */}
                    <div className={`min-w-0 ${openId ? '' : 'hidden lg:block'}`}>
                        {!openId ? (
                            <div className="grid min-h-[360px] place-items-center rounded-2xl border border-amber-900/10 bg-white p-10 text-center shadow-[0_14px_34px_-16px_rgba(11,42,91,0.12)]">
                                <div>
                                    <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#FAF7F2] text-[#0b2a5b] ring-1 ring-amber-900/10">
                                        <Sparkles className="h-6 w-6 text-amber-700" />
                                    </div>
                                    <p className="mt-4 text-base font-extrabold text-[#0b2a5b]">
                                        Select a conversation
                                    </p>
                                    <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                                        Choose any ticket from the left panel to read message history and send a reply.
                                    </p>
                                </div>
                            </div>
                        ) : !thread ? (
                            <div className="space-y-3 rounded-2xl border border-amber-900/10 bg-white p-5 shadow-[0_14px_34px_-16px_rgba(11,42,91,0.12)]">
                                {[1, 2, 3].map((i) => (
                                    <div
                                        key={i}
                                        className="h-16 animate-pulse rounded-xl bg-[#FAF7F2]"
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="overflow-hidden rounded-2xl border border-amber-900/10 bg-white shadow-[0_20px_50px_-18px_rgba(11,42,91,0.16)]">
                                {/* Thread Header */}
                                <div className="flex items-center gap-3 border-b border-stone-100 bg-gradient-to-r from-[#FAF6EE] to-white px-4 py-4 sm:px-6">
                                    <button
                                        type="button"
                                        onClick={back}
                                        aria-label="Back to messages"
                                        className="rounded-xl border border-stone-200 bg-white p-2 text-slate-700 transition hover:border-[#0b2a5b] hover:text-[#0b2a5b] lg:hidden"
                                    >
                                        <ArrowLeft size={17} />
                                    </button>

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-base font-extrabold text-[#0b2a5b]">
                                            {thread.topic}
                                        </p>
                                        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                                            <span>Started {dateTime(thread.createdAt)}</span>
                                            {thread.orderId && (
                                                <span className="inline-flex items-center gap-1 rounded-md bg-[#FAF7F2] px-2 py-0.5 font-semibold text-slate-700 ring-1 ring-amber-900/10">
                                                    <Hash size={11} className="text-amber-700" />
                                                    Order {thread.orderId}
                                                </span>
                                            )}
                                        </p>
                                    </div>

                                    <span
                                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${statusOf(thread)[1]
                                            }`}
                                    >
                                        {statusOf(thread)[0]}
                                    </span>
                                </div>

                                {/* Messages Area */}
                                <div className="max-h-[52vh] space-y-3.5 overflow-y-auto bg-[#FAF7F2]/55 p-4 sm:p-6">
                                    <Bubble
                                        mine
                                        name="You"
                                        text={thread.message}
                                        time={thread.createdAt}
                                    />
                                    {(thread.replies || []).map((r) => (
                                        <Bubble
                                            key={r._id}
                                            mine={r.from === 'customer'}
                                            name={r.from === 'customer' ? 'You' : 'Balothia Support'}
                                            text={r.message}
                                            time={r.createdAt}
                                        />
                                    ))}
                                    <div ref={endRef} />
                                </div>

                                {/* Reply Composer */}
                                <form
                                    onSubmit={send}
                                    className="space-y-3 border-t border-stone-100 bg-white p-4 sm:p-5"
                                >
                                    {thread.status === 'resolved' && (
                                        <div className="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
                                            <CheckCircle2 size={15} className="shrink-0 text-emerald-700" />
                                            <span>
                                                This conversation is marked as resolved. Replying below will reopen it for our team.
                                            </span>
                                        </div>
                                    )}

                                    <textarea
                                        rows={3}
                                        maxLength={1500}
                                        value={text}
                                        onChange={(e) => setText(e.target.value)}
                                        onKeyDown={(e) => {
                                            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                                                send(e);
                                            }
                                        }}
                                        placeholder="Write your reply... (Ctrl/Cmd + Enter to send)"
                                        className="w-full min-w-0 resize-y rounded-xl border border-stone-200/90 bg-[#FFFDF9] px-4 py-3 text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none transition hover:border-amber-800/35 focus:border-[#0b2a5b] focus:bg-white focus:ring-4 focus:ring-[#0b2a5b]/[0.08]"
                                    />

                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-xs font-medium tabular-nums text-slate-400">
                                            {text.length} / 1500
                                        </span>

                                        <button
                                            type="submit"
                                            disabled={sending}
                                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b2a5b] px-5 py-2.5 text-xs font-extrabold text-white shadow-md shadow-[#0b2a5b]/15 transition hover:-translate-y-0.5 hover:bg-[#082046] hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                                        >
                                            {sending ? (
                                                <Loader2 size={16} className="animate-spin" />
                                            ) : (
                                                <Send size={16} />
                                            )}
                                            {sending ? 'Sending...' : 'Send Reply'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            </section>
        </main>
    );
}











// 'use client';
// import Link from 'next/link';
// import { useCallback, useEffect, useRef, useState } from 'react';
// import { ArrowLeft, Send, Loader2, MessageSquarePlus, Inbox, Hash } from 'lucide-react';
// import toast from 'react-hot-toast';
// import { api } from '@/lib/api';
// import { ago, dateTime } from '@/lib/format';

// // What the customer sees as the status of a conversation.
// const statusOf = (t) => {
//     if (t.status === 'resolved') return ['Resolved', 'bg-emerald-100 text-emerald-700'];
//     if (t.lastReplyBy === 'admin') return ['Replied', 'bg-blue-100 text-blue-700'];
//     return ['Open', 'bg-amber-100 text-amber-700'];
// };

// const notifyChange = () => window.dispatchEvent(new Event('bt:support-changed'));

// function Bubble({ mine, name, text, time }) {
//     return (
//         <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
//             <div className={`max-w-[88%] rounded-2xl px-4 py-3 sm:max-w-[80%] ${mine ? 'rounded-br-md bg-blue-700 text-white' : 'rounded-bl-md border bg-slate-50 text-slate-800'}`}>
//                 <p className={`text-[11px] font-semibold ${mine ? 'text-blue-100' : 'text-slate-500'}`}>{name}</p>
//                 <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-6">{text}</p>
//                 <p className={`mt-1.5 text-[10px] ${mine ? 'text-blue-200' : 'text-slate-400'}`}>{dateTime(time)}</p>
//             </div>
//         </div>
//     );
// }

// export default function SupportPage() {
//     const [items, setItems] = useState(null);
//     const [openId, setOpenId] = useState(null);
//     const [thread, setThread] = useState(null);
//     const [text, setText] = useState('');
//     const [sending, setSending] = useState(false);
//     const endRef = useRef(null);

//     const loadList = useCallback(() => api('/support').then(setItems).catch((e) => { toast.error(e.message); setItems([]); }), []);
//     const loadThread = useCallback(
//         (id) => api(`/support/${id}`).then((d) => { setThread(d); notifyChange(); }).catch((e) => toast.error(e.message)),
//         []
//     );

//     useEffect(() => {
//         loadList();
//         const id = new URLSearchParams(window.location.search).get('open');
//         if (id) setOpenId(id);
//     }, [loadList]);

//     useEffect(() => {
//         setThread(null);
//         setText('');
//         if (openId) loadThread(openId);
//     }, [openId, loadThread]);

//     // Check for new replies every 30 seconds.
//     useEffect(() => {
//         const t = setInterval(() => { loadList(); if (openId) loadThread(openId); }, 30000);
//         return () => clearInterval(t);
//     }, [openId, loadList, loadThread]);

//     useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [thread?.replies?.length]);

//     const send = async (e) => {
//         e?.preventDefault();
//         if (text.trim().length < 2) return toast.error('Please write a reply');
//         setSending(true);
//         try {
//             const d = await api(`/support/${openId}/reply`, { method: 'POST', body: { message: text.trim() } });
//             setThread(d);
//             setText('');
//             toast.success('Your reply has been sent');
//             loadList();
//         } catch (err) {
//             toast.error(err.message);
//         } finally {
//             setSending(false);
//         }
//     };

//     const select = (t) => {
//         setOpenId(t._id);
//         window.history.replaceState(null, '', `/support?open=${t._id}`);
//     };
//     const back = () => {
//         setOpenId(null);
//         window.history.replaceState(null, '', '/support');
//         loadList();
//     };

//     return (
//         <div className="wrap py-6 sm:py-8">
//             <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
//                 <div>
//                     <h1 className="text-2xl font-extrabold text-[#0b2a5b]">My Messages</h1>
//                     <p className="text-sm text-slate-500">Your conversations with our support team.</p>
//                 </div>
//                 <Link href="/contact" className="btn"><MessageSquarePlus size={16} /> New message</Link>
//             </div>

//             <div className="grid items-start gap-4 lg:grid-cols-[380px_1fr]">
//                 {/* List */}
//                 <div className={`card overflow-hidden ${openId ? 'hidden lg:block' : ''}`}>
//                     <div className="max-h-[70vh] divide-y overflow-y-auto">
//                         {!items && [1, 2, 3].map((i) => <div key={i} className="m-3 h-20 animate-pulse rounded-lg bg-slate-100" />)}
//                         {items && items.length === 0 && (
//                             <div className="grid place-items-center px-6 py-16 text-center">
//                                 <div>
//                                     <Inbox className="mx-auto h-10 w-10 text-slate-300" />
//                                     <p className="mt-2 font-semibold text-slate-700">No messages yet</p>
//                                     <p className="text-sm text-slate-500">Have a question about an order or a product? We are happy to help.</p>
//                                     <Link href="/contact" className="btn mt-4">Contact us</Link>
//                                 </div>
//                             </div>
//                         )}
//                         {(items || []).map((t) => {
//                             const [label, tone] = statusOf(t);
//                             return (
//                                 <button key={t._id} onClick={() => select(t)} className={`flex w-full items-start gap-3 p-4 text-left transition hover:bg-slate-50 ${openId === t._id ? 'bg-blue-50/70' : ''}`}>
//                                     <span className="min-w-0 flex-1">
//                                         <span className="flex items-center justify-between gap-2">
//                                             <span className={`truncate text-sm ${t.customerUnread ? 'font-extrabold text-slate-900' : 'font-semibold text-slate-700'}`}>{t.topic}</span>
//                                             <span className="shrink-0 text-[11px] text-slate-400">{ago(t.lastActivityAt || t.createdAt)}</span>
//                                         </span>
//                                         <span className="mt-1 line-clamp-2 block text-xs text-slate-500">{t.message}</span>
//                                         <span className="mt-2 flex items-center gap-2">
//                                             <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone}`}>{label}</span>
//                                             {t.customerUnread && <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[11px] font-bold text-white">New reply</span>}
//                                             {t.replyCount > 0 && <span className="text-[11px] text-slate-400">{t.replyCount} {t.replyCount === 1 ? 'reply' : 'replies'}</span>}
//                                         </span>
//                                     </span>
//                                 </button>
//                             );
//                         })}
//                     </div>
//                 </div>

//                 {/* Conversation */}
//                 <div className={openId ? '' : 'hidden lg:block'}>
//                     {!openId ? (
//                         <div className="card grid min-h-[320px] place-items-center p-10 text-center text-slate-400">
//                             <div><Inbox className="mx-auto h-12 w-12" /><p className="mt-3 font-semibold text-slate-600">Select a conversation to read it</p></div>
//                         </div>
//                     ) : !thread ? (
//                         <div className="card space-y-3 p-5">{[1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}</div>
//                     ) : (
//                         <div className="card anim-fade overflow-hidden">
//                             <div className="flex items-center gap-3 border-b p-4">
//                                 <button onClick={back} aria-label="Back to messages" className="rounded-lg p-2 transition hover:bg-slate-100 lg:hidden"><ArrowLeft size={18} /></button>
//                                 <div className="min-w-0 flex-1">
//                                     <p className="truncate font-bold text-slate-900">{thread.topic}</p>
//                                     <p className="flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
//                                         <span>Started {dateTime(thread.createdAt)}</span>
//                                         {thread.orderId && <span className="inline-flex items-center gap-0.5"><Hash size={11} />Order {thread.orderId}</span>}
//                                     </p>
//                                 </div>
//                                 <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusOf(thread)[1]}`}>{statusOf(thread)[0]}</span>
//                             </div>

//                             <div className="max-h-[52vh] space-y-3 overflow-y-auto p-4">
//                                 <Bubble mine name="You" text={thread.message} time={thread.createdAt} />
//                                 {(thread.replies || []).map((r) => (
//                                     <Bubble key={r._id} mine={r.from === 'customer'} name={r.from === 'customer' ? 'You' : 'Balothia Support'} text={r.message} time={r.createdAt} />
//                                 ))}
//                                 <div ref={endRef} />
//                             </div>

//                             <form onSubmit={send} className="space-y-3 border-t bg-slate-50 p-4">
//                                 {thread.status === 'resolved' && (
//                                     <p className="text-xs text-emerald-700">This conversation is marked as resolved. If you still need help, reply below and we will reopen it.</p>
//                                 )}
//                                 <textarea
//                                     rows={3}
//                                     maxLength={1500}
//                                     value={text}
//                                     onChange={(e) => setText(e.target.value)}
//                                     onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') send(e); }}
//                                     placeholder="Write your reply…"
//                                     className="input resize-y bg-white"
//                                 />
//                                 <div className="flex items-center justify-between">
//                                     <span className="text-xs text-slate-400">{text.length}/1500</span>
//                                     <button disabled={sending} className="btn">
//                                         {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
//                                         {sending ? 'Sending…' : 'Send reply'}
//                                     </button>
//                                 </div>
//                             </form>
//                         </div>
//                     )}
//                 </div>
//             </div>
//         </div>
//     );
// }