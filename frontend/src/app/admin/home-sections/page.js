'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Plus,
    Pencil,
    Trash2,
    X,
    ArrowUp,
    ArrowDown,
    Loader2,
    AlertTriangle,
    ExternalLink,
    LayoutGrid,
    MoreVertical,
    CheckCircle2,
    Sparkles,
    Layers,
    GripVertical,
    Eye,
    EyeOff,
    Rows3,
    GalleryHorizontal,
    Tag,
    Baby,
    Star,
    TrendingUp,
    Gift,
    Percent,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';

const AGES = ['0-3', '3-6', '6-9', '9-12', '12+'];

const SOURCES = [
    { value: 'category', label: 'A specific category', desc: 'Products from one chosen category.', icon: Tag, tone: 'text-blue-600 bg-blue-50' },
    { value: 'ageGroup', label: 'An age group', desc: 'Products suited to a selected age group.', icon: Baby, tone: 'text-pink-600 bg-pink-50' },
    { value: 'bestSeller', label: 'Best sellers', desc: 'Products marked Best Seller, by sales volume.', icon: TrendingUp, tone: 'text-amber-600 bg-amber-50' },
    { value: 'featured', label: 'Featured products', desc: 'Products marked as Featured.', icon: Star, tone: 'text-violet-600 bg-violet-50' },
    { value: 'newest', label: 'New arrivals', desc: 'The most recently added products.', icon: Gift, tone: 'text-emerald-600 bg-emerald-50' },
    { value: 'offers', label: 'Special offers', desc: 'Products priced below their MRP.', icon: Percent, tone: 'text-rose-600 bg-rose-50' },
];

const sourceMeta = (value) => SOURCES.find((s) => s.value === value) || SOURCES[0];

const sourceLabel = (s) => {
    if (s.source === 'category') return `Category: ${s.category?.name || 'Deleted category'}`;
    if (s.source === 'ageGroup') return `Age group: ${s.ageGroup} years`;
    return sourceMeta(s.source).label;
};

const bodyOf = (s, patch = {}) => ({
    title: s.title,
    source: s.source,
    category: s.category?._id,
    ageGroup: s.ageGroup,
    limit: s.limit,
    isActive: s.isActive,
    ...patch,
});

const inputCls =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#0b2a5b] focus:ring-2 focus:ring-[#0b2a5b]/15 disabled:bg-slate-50';

/* ---------------- Toggle switch ---------------- */
function Toggle({ checked, onChange, label, disabled = false }) {
    return (
        <label
            className={`inline-flex select-none items-center gap-2.5 text-xs font-bold text-slate-700 ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                }`}
        >
            <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
                <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={(e) => onChange(e.target.checked)}
                    className="peer sr-only"
                />
                <span className="absolute inset-0 rounded-full bg-slate-300 transition-colors duration-200 peer-checked:bg-emerald-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-400" />
                <span className="absolute left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 peer-checked:translate-x-4" />
            </span>
            {label}
        </label>
    );
}

/* ---------------- Matched products progress ---------------- */
function MatchMeter({ matched, limit }) {
    const pct = Math.min(100, Math.round((matched / Math.max(1, limit)) * 100));
    const state = matched === 0 ? 'empty' : matched < limit ? 'low' : 'full';
    const bar = { empty: 'bg-rose-400', low: 'bg-amber-400', full: 'bg-emerald-500' }[state];
    const text = { empty: 'text-rose-700', low: 'text-amber-700', full: 'text-emerald-700' }[state];

    return (
        <div className="min-w-[140px]">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
                <span className={text}>
                    {matched}/{limit} products
                </span>
                <span className="text-slate-400">{pct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full transition-all duration-700 ease-out ${bar}`} style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}

/* ---------------- Status badges ---------------- */
function MatchBadge({ matched, limit }) {
    if (matched === 0) {
        return (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200/70">
                <AlertTriangle size={11} /> No matching products
            </span>
        );
    }
    if (matched < limit) {
        return (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/70">
                <AlertTriangle size={11} /> Partly filled
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
            <CheckCircle2 size={11} /> Full row
        </span>
    );
}

function LayoutChip({ limit }) {
    const slider = limit > 4;
    const Icon = slider ? GalleryHorizontal : Rows3;
    return (
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
            <Icon size={12} className="text-slate-400" />
            Up to {limit} · {slider ? 'Slider' : 'Grid'}
        </span>
    );
}

/* ---------------- Row menu (fixed position, never clipped) ---------------- */
function RowMenu({ onEdit, onDelete }) {
    const [pos, setPos] = useState(null);
    const btnRef = useRef(null);
    const menuRef = useRef(null);
    const open = !!pos;
    const close = useCallback(() => setPos(null), []);

    const toggle = () => {
        if (open) return close();
        const r = btnRef.current.getBoundingClientRect();
        const openUp = window.innerHeight - r.bottom < 130;
        setPos({
            right: Math.max(8, window.innerWidth - r.right),
            top: openUp ? undefined : r.bottom + 6,
            bottom: openUp ? window.innerHeight - r.top + 6 : undefined,
        });
    };

    useEffect(() => {
        if (!open) return undefined;
        const down = (e) => {
            if (!menuRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) close();
        };
        const key = (e) => e.key === 'Escape' && close();
        document.addEventListener('mousedown', down);
        document.addEventListener('keydown', key);
        window.addEventListener('scroll', close, true);
        window.addEventListener('resize', close);
        return () => {
            document.removeEventListener('mousedown', down);
            document.removeEventListener('keydown', key);
            window.removeEventListener('scroll', close, true);
            window.removeEventListener('resize', close);
        };
    }, [open, close]);

    const item = 'flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-medium transition';

    return (
        <>
            <button
                ref={btnRef}
                type="button"
                onClick={toggle}
                aria-label="Section actions"
                aria-expanded={open}
                className={`grid h-9 w-9 place-items-center rounded-lg transition active:scale-95 ${open ? 'bg-slate-200 text-slate-900' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                    }`}
            >
                <MoreVertical size={17} />
            </button>

            {open && (
                <div
                    ref={menuRef}
                    role="menu"
                    style={{ position: 'fixed', right: pos.right, top: pos.top, bottom: pos.bottom }}
                    className="anim-fade z-50 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-2xl ring-1 ring-black/5"
                >
                    <button type="button" role="menuitem" onClick={() => { close(); onEdit(); }} className={`${item} text-slate-700 hover:bg-blue-50 hover:text-blue-700`}>
                        <Pencil size={15} className="text-blue-600" /> Edit section
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button type="button" role="menuitem" onClick={() => { close(); onDelete(); }} className={`${item} text-rose-600 hover:bg-rose-50`}>
                        <Trash2 size={15} /> Delete
                    </button>
                </div>
            )}
        </>
    );
}

/* ---------------- Delete confirmation ---------------- */
function DeleteConfirmModal({ section, onClose, onConfirm, busy }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const raf = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    const handleClose = useCallback(() => {
        if (busy) return;
        setVisible(false);
        setTimeout(onClose, 180);
    }, [busy, onClose]);

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && handleClose();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [handleClose]);

    return (
        <div
            className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-5 ${visible ? 'opacity-100' : 'opacity-0'
                }`}
            onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
        >
            <div
                className={`w-full max-w-md overflow-hidden rounded-t-3xl bg-white p-6 shadow-2xl ring-1 ring-black/5 transition-all duration-200 ease-out sm:rounded-2xl ${visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-8 scale-[0.97] opacity-0 sm:translate-y-2'
                    }`}
            >
                <div className="flex justify-center sm:hidden">
                    <span className="-mt-2 mb-4 h-1.5 w-10 rounded-full bg-slate-300" />
                </div>
                <div className="flex items-start gap-4">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                        <AlertTriangle size={22} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h3 className="text-base font-extrabold text-slate-900">Delete this home section?</h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                            <span className="font-bold text-slate-800">&ldquo;{section.title}&rdquo;</span> home page se hat jayega.
                            Aapke products aur categories safe rahenge.
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        disabled={busy}
                        onClick={handleClose}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95 disabled:opacity-50 sm:w-auto"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={onConfirm}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:shadow-lg active:scale-95 disabled:opacity-60 sm:w-auto"
                    >
                        {busy && <Loader2 size={15} className="animate-spin" />}
                        {busy ? 'Deleting…' : 'Yes, delete'}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ---------------- Add / edit popup ---------------- */
function SectionModal({ initial, cats, onClose, onSaved }) {
    const [f, setF] = useState(() => ({
        title: initial?.title || '',
        source: initial?.source || 'category',
        category: initial?.category?._id || cats[0]?._id || '',
        ageGroup: initial?.ageGroup || '0-3',
        limit: initial?.limit ?? 4,
        isActive: initial ? initial.isActive : true,
    }));
    const [touched, setTouched] = useState({});
    const [saving, setSaving] = useState(false);
    const [visible, setVisible] = useState(false);

    const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
    const markTouched = (k) => setTouched((t) => ({ ...t, [k]: true }));

    useEffect(() => {
        const raf = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    const handleClose = useCallback(() => {
        if (saving) return;
        setVisible(false);
        setTimeout(onClose, 180);
    }, [saving, onClose]);

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && handleClose();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [handleClose]);

    const trimmedTitle = f.title.trim();
    const numLimit = Number(f.limit);

    const errors = useMemo(() => {
        const e = {};
        if (!trimmedTitle) e.title = 'Section title zaroori hai.';
        else if (trimmedTitle.length < 2) e.title = 'Title kam se kam 2 characters ka ho.';
        else if (trimmedTitle.length > 60) e.title = 'Title 60 characters se zyada nahi ho sakta.';

        if (f.source === 'category' && !f.category) e.category = 'Ek category chuno.';
        if (f.source === 'ageGroup' && !AGES.includes(f.ageGroup)) e.ageGroup = 'Ek valid age group chuno.';

        if (f.limit === '' || !Number.isInteger(numLimit)) e.limit = 'Ek whole number daalo (1 se 12).';
        else if (numLimit < 1 || numLimit > 12) e.limit = 'Product limit 1 se 12 ke beech honi chahiye.';
        return e;
    }, [f, trimmedTitle, numLimit]);

    const isValid = Object.keys(errors).length === 0;
    const src = sourceMeta(f.source);
    const SrcIcon = src.icon;

    const pickCategory = (id) => {
        const c = cats.find((x) => x._id === id);
        setF((s) => ({ ...s, category: id, title: s.title.trim() ? s.title : c?.name || '' }));
    };

    const submit = async (e) => {
        e.preventDefault();
        setTouched({ title: true, category: true, ageGroup: true, limit: true });
        if (!isValid) return toast.error('Highlighted fields theek karo.');

        setSaving(true);
        try {
            const body = {
                title: trimmedTitle,
                source: f.source,
                category: f.source === 'category' ? f.category : undefined,
                ageGroup: f.source === 'ageGroup' ? f.ageGroup : undefined,
                limit: numLimit,
                isActive: f.isActive,
            };
            if (initial) await api(`/admin/home-sections/${initial._id}`, { method: 'PUT', body });
            else await api('/admin/home-sections', { method: 'POST', body });
            toast.success(initial ? 'Section update ho gaya.' : 'Naya section add ho gaya.');
            onSaved();
            handleClose();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    };

    const fieldErr = (k) =>
        touched[k] && errors[k] ? (
            <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-rose-600">
                <AlertTriangle size={12} className="shrink-0" /> {errors[k]}
            </p>
        ) : null;

    const errCls = (k) => (touched[k] && errors[k] ? '!border-rose-400 bg-rose-50/40 focus:!ring-rose-200' : '');

    return (
        <div
            className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-5 ${visible ? 'opacity-100' : 'opacity-0'
                }`}
            onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
        >
            <form
                onSubmit={submit}
                noValidate
                className={`flex max-h-[94dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl ring-1 ring-black/5 transition-all duration-200 ease-out sm:max-h-[90vh] sm:rounded-2xl ${visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-8 scale-[0.97] opacity-0 sm:translate-y-2'
                    }`}
            >
                <div className="flex justify-center pt-2 sm:hidden">
                    <span className="h-1.5 w-10 rounded-full bg-slate-300" />
                </div>

                {/* Header */}
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50/40 px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2 className="text-lg font-extrabold tracking-tight text-[#0b2a5b]">
                            {initial ? 'Section edit karo' : 'New Home Section'}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">Configure how the product row should appear on the home page.</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={saving}
                        aria-label="Close"
                        className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 active:scale-95 disabled:opacity-50"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
                    {/* Title */}
                    <div>
                        <div className="mb-1.5 flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Section title *</span>
                            <span className={`text-[11px] font-semibold tabular-nums ${f.title.length > 55 ? 'text-amber-600' : 'text-slate-400'}`}>
                                {f.title.length}/60
                            </span>
                        </div>
                        <input
                            autoFocus
                            value={f.title}
                            onChange={(e) => set('title', e.target.value)}
                            onBlur={() => markTouched('title')}
                            maxLength={60}
                            placeholder="e.g. Educational Toys & Puzzles"
                            className={`${inputCls} ${errCls('title')}`}
                        />
                        {fieldErr('title')}
                    </div>

                    {/* Source selector as cards */}
                    <div>
                        <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Products kahan se aayenge</span>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {SOURCES.map((s) => {
                                const active = f.source === s.value;
                                const Icon = s.icon;
                                return (
                                    <button
                                        key={s.value}
                                        type="button"
                                        onClick={() => set('source', s.value)}
                                        className={`group flex items-start gap-3 rounded-xl border p-3 text-left transition-all duration-200 active:scale-[0.99] ${active
                                            ? 'border-[#0b2a5b] bg-blue-50/60 shadow-sm ring-1 ring-[#0b2a5b]/20'
                                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                                            }`}
                                    >
                                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${s.tone} transition group-hover:scale-105`}>
                                            <Icon size={16} />
                                        </span>
                                        <span className="min-w-0">
                                            <span className={`block text-sm font-bold ${active ? 'text-[#0b2a5b]' : 'text-slate-800'}`}>{s.label}</span>
                                            <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">{s.desc}</span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Conditional pickers */}
                    {f.source === 'category' && (
                        <div>
                            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Category *</span>
                            <select
                                value={f.category}
                                onChange={(e) => pickCategory(e.target.value)}
                                onBlur={() => markTouched('category')}
                                className={`${inputCls} ${errCls('category')}`}
                            >
                                {cats.length === 0 && <option value="">Koi category nahi hai</option>}
                                {cats.map((c) => (
                                    <option key={c._id} value={c._id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                            {fieldErr('category')}
                        </div>
                    )}

                    {f.source === 'ageGroup' && (
                        <div>
                            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Age group *</span>
                            <select
                                value={f.ageGroup}
                                onChange={(e) => set('ageGroup', e.target.value)}
                                onBlur={() => markTouched('ageGroup')}
                                className={inputCls}
                            >
                                {AGES.map((a) => (
                                    <option key={a} value={a}>
                                        {a} years
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Limit with live layout preview */}
                    <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <span className="block text-xs font-bold uppercase tracking-wide text-slate-500">Products ki limit (1–12) *</span>
                                <p className="mt-0.5 text-[11px] text-slate-400">4 se zyada ho to slider banega, warna grid.</p>
                            </div>
                            <input
                                type="number"
                                min="1"
                                max="12"
                                inputMode="numeric"
                                value={f.limit}
                                onChange={(e) => set('limit', e.target.value)}
                                onBlur={() => markTouched('limit')}
                                className={`${inputCls} text-center text-base font-extrabold sm:w-28 ${errCls('limit')}`}
                            />
                        </div>
                        {fieldErr('limit')}

                        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-3">
                            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Live preview</p>
                            {numLimit > 4 && Number.isInteger(numLimit) ? (
                                <div className="flex gap-2 overflow-hidden">
                                    {Array.from({ length: Math.min(numLimit, 5) }).map((_, i) => (
                                        <div key={i} className="h-12 w-16 shrink-0 rounded-lg bg-gradient-to-br from-slate-200 to-slate-100" />
                                    ))}
                                    <div className="grid h-12 w-16 shrink-0 place-items-center rounded-lg border border-dashed border-slate-300 text-[10px] font-bold text-slate-400">
                                        +{Math.max(0, numLimit - 5)}
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-4 gap-2">
                                    {Array.from({ length: 4 }).map((_, i) => (
                                        <div key={i} className="h-12 rounded-lg bg-gradient-to-br from-slate-200 to-slate-100" />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Visibility */}
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                        <div>
                            <p className="text-sm font-bold text-slate-800">Home page par turant dikhao</p>
                            <p className="text-[11px] text-slate-500">Band rakhne par section save hoga, lekin store par nahi dikhega.</p>
                        </div>
                        <Toggle checked={f.isActive} onChange={(v) => set('isActive', v)} label="" />
                    </div>

                    {/* Source summary */}
                    <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                        <SrcIcon size={14} className="shrink-0 text-slate-400" />
                        <span>{src.desc}</span>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:flex-row sm:justify-end sm:px-6">
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={saving}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95 disabled:opacity-50 sm:w-auto"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0b2a5b] to-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:shadow-lg active:scale-95 disabled:opacity-60 sm:w-auto"
                    >
                        {saving ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                        {saving ? 'Saving…' : initial ? 'Changes save karo' : 'Section add karo'}
                    </button>
                </div>
            </form>
        </div>
    );
}

/* ---------------- Main page ---------------- */
export default function AdminHomeSections() {
    const [list, setList] = useState(null);
    const [cats, setCats] = useState([]);
    const [modal, setModal] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [busyId, setBusyId] = useState('');
    const closeModal = useCallback(() => setModal(null), []);

    const load = useCallback(
        () =>
            api('/admin/home-sections')
                .then(setList)
                .catch((e) => {
                    toast.error(e.message);
                    setList((prev) => prev || []);
                }),
        []
    );

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        api('/categories', { auth: false })
            .then(setCats)
            .catch(() => { });
    }, []);

    // Refresh the matched-product counts when stock or product data changes elsewhere.
    useEffect(() => {
        const on = () => load();
        window.addEventListener('bt:admin-activity', on);
        return () => window.removeEventListener('bt:admin-activity', on);
    }, [load]);

    const stats = useMemo(() => {
        const items = list || [];
        return {
            total: items.length,
            visible: items.filter((s) => s.isActive).length,
            hidden: items.filter((s) => !s.isActive).length,
            attention: items.filter((s) => s.isActive && s.matched < s.limit).length,
        };
    }, [list]);

    const move = async (index, dir) => {
        if (!Array.isArray(list)) return;
        const target = index + dir;
        if (target < 0 || target >= list.length) return;

        const next = [...list];
        [next[index], next[target]] = [next[target], next[index]];
        setList(next); // optimistic update, so the row slides right away

        try {
            await api('/admin/home-sections/reorder', {
                method: 'PUT',
                body: { ids: next.map((s) => s._id) },
            });
        } catch (e) {
            toast.error(e.message);
            load();
        }
    };

    const toggleActive = async (s) => {
        setBusyId(s._id);
        try {
            await api(`/admin/home-sections/${s._id}`, {
                method: 'PUT',
                body: bodyOf(s, { isActive: !s.isActive }),
            });
            toast.success(s.isActive ? 'Section home page se hide ho gaya.' : 'Section ab visible hai.');
            load();
        } catch (e) {
            toast.error(e.message);
        } finally {
            setBusyId('');
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await api(`/admin/home-sections/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Section delete ho gaya.');
            setDeleteTarget(null);
            load();
        } catch (e) {
            toast.error(e.message);
        } finally {
            setDeleting(false);
        }
    };

    const createDefaults = async () => {
        try {
            await api('/admin/home-sections/defaults', { method: 'POST' });
            toast.success('Default sections bana diye.');
            load();
        } catch (e) {
            toast.error(e.message);
        }
    };

    const items = list || [];

    return (
        <div className="min-w-0 space-y-5">
            {/* Hero header */}
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b2a5b] via-blue-800 to-indigo-700 p-5 text-white shadow-lg sm:p-6">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-cyan-300/10 blur-2xl" />

                <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-blue-200">Storefront</p>
                        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Home Sections</h1>
                        <p className="mt-1 max-w-xl text-sm text-blue-100/90">
                            Set the order and content for the product.
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="grid grid-cols-3 gap-2.5 sm:min-w-[340px]">
                            {[
                                { label: 'Total', value: stats.total, icon: Layers, tone: 'text-blue-200' },
                                { label: 'Visible', value: stats.visible, icon: Eye, tone: 'text-emerald-200' },
                                { label: 'Attention', value: stats.attention, icon: AlertTriangle, tone: 'text-amber-200' },
                            ].map(({ label, value, icon: Icon, tone }) => (
                                <div key={label} className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur-sm">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold text-blue-100/90">{label}</span>
                                        <Icon size={14} className={tone} />
                                    </div>
                                    <p className="mt-1.5 text-xl font-extrabold tabular-nums">{list ? value : '—'}</p>
                                </div>
                            ))}
                        </div>

                        <div className="flex gap-3">
                            <Link
                                href="/"
                                target="_blank"
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/20 active:scale-95 sm:flex-initial"
                            >
                                <ExternalLink size={15} />
                                <span>Show Store</span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => setModal('new')}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0b2a5b] shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl active:scale-95 sm:flex-initial"
                            >
                                <Plus size={17} />
                                <span>New Section</span>
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Loading skeleton */}
            {!list && (
                <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
                    ))}
                </div>
            )}

            {/* Empty state */}
            {list && items.length === 0 && (
                <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
                    <div className="max-w-md">
                        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 text-[#0b2a5b] ring-1 ring-blue-100">
                            <LayoutGrid size={26} />
                        </span>
                        <p className="mt-4 text-lg font-extrabold text-slate-900">Abhi koi section nahi hai</p>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                            Sections ke bina home page par sirf ek Best Selling row dikhegi. Default sections bana lo, ya apna custom section banao.
                        </p>
                        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
                            <button
                                type="button"
                                onClick={createDefaults}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0b2a5b] to-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:shadow-lg active:scale-95"
                            >
                                <Sparkles size={15} /> Default sections banao
                            </button>
                            <button
                                type="button"
                                onClick={() => setModal('new')}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95"
                            >
                                <Plus size={15} /> Custom section
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Mobile and tablet cards (below lg) */}
            {items.length > 0 && (
                <div className="space-y-3.5 lg:hidden">
                    {items.map((s, i) => (
                        <article
                            key={s._id}
                            className={`group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:shadow-md ${s.isActive ? '' : 'bg-slate-50/70'
                                }`}
                        >
                            <div className="flex items-start gap-3">
                                {/* Order badge */}
                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#0b2a5b] to-blue-700 text-sm font-extrabold text-white shadow-md">
                                    {i + 1}
                                </span>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className={`truncate text-sm font-extrabold ${s.isActive ? 'text-slate-900' : 'text-slate-500'}`}>
                                                {s.title}
                                            </h3>
                                            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                                {(() => {
                                                    const Icon = sourceMeta(s.source).icon;
                                                    return <Icon size={12} className="shrink-0 text-slate-400" />;
                                                })()}
                                                <span className="truncate">{sourceLabel(s)}</span>
                                            </p>
                                        </div>
                                        <RowMenu onEdit={() => setModal(s)} onDelete={() => setDeleteTarget(s)} />
                                    </div>

                                    <div className="mt-3 flex flex-wrap items-center gap-2">
                                        <LayoutChip limit={s.limit} />
                                        <MatchBadge matched={s.matched} limit={s.limit} />
                                    </div>

                                    <div className="mt-3">
                                        <MatchMeter matched={s.matched} limit={s.limit} />
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                                <Toggle
                                    checked={s.isActive}
                                    disabled={busyId === s._id}
                                    onChange={() => toggleActive(s)}
                                    label={s.isActive ? 'Visible' : 'Hidden'}
                                />

                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => move(i, -1)}
                                        disabled={i === 0}
                                        aria-label="Upar le jao"
                                        className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition active:scale-95 hover:bg-slate-50 disabled:opacity-30"
                                    >
                                        <ArrowUp size={15} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => move(i, 1)}
                                        disabled={i === items.length - 1}
                                        aria-label="Neeche le jao"
                                        className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition active:scale-95 hover:bg-slate-50 disabled:opacity-30"
                                    >
                                        <ArrowDown size={15} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setModal(s)}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition active:scale-95 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                                    >
                                        <Pencil size={13} /> Edit
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {/* Desktop table (lg and up) */}
            {items.length > 0 && (
                <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm lg:block">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="w-28 px-5 py-4">Order</th>
                                <th className="px-5 py-4">Section</th>
                                <th className="px-5 py-4">Source</th>
                                <th className="px-5 py-4">Layout</th>
                                <th className="px-5 py-4">Products</th>
                                <th className="px-5 py-4">Visibility</th>
                                <th className="w-20 px-5 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {items.map((s, i) => {
                                const Icon = sourceMeta(s.source).icon;
                                return (
                                    <tr
                                        key={s._id}
                                        className={`group transition-colors duration-200 hover:bg-blue-50/30 ${s.isActive ? 'bg-white' : 'bg-slate-50/50 text-slate-500'
                                            }`}
                                    >
                                        <td className="px-5 py-4 align-middle">
                                            <div className="flex items-center gap-2">
                                                <GripVertical size={14} className="text-slate-300 transition group-hover:text-slate-500" />
                                                <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-[#0b2a5b] to-blue-700 text-xs font-extrabold text-white shadow-sm">
                                                    {i + 1}
                                                </span>
                                                <div className="flex flex-col">
                                                    <button
                                                        type="button"
                                                        onClick={() => move(i, -1)}
                                                        disabled={i === 0}
                                                        aria-label="Section upar karo"
                                                        className="rounded p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-25"
                                                    >
                                                        <ArrowUp size={13} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => move(i, 1)}
                                                        disabled={i === items.length - 1}
                                                        aria-label="Section neeche karo"
                                                        className="rounded p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-25"
                                                    >
                                                        <ArrowDown size={13} />
                                                    </button>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-5 py-4 align-middle">
                                            <p className={`font-extrabold ${s.isActive ? 'text-slate-900' : 'text-slate-500'}`}>{s.title}</p>
                                            <div className="mt-1">
                                                <MatchBadge matched={s.matched} limit={s.limit} />
                                            </div>
                                        </td>

                                        <td className="px-5 py-4 align-middle">
                                            <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
                                                <span className={`grid h-7 w-7 place-items-center rounded-lg ${sourceMeta(s.source).tone}`}>
                                                    <Icon size={13} />
                                                </span>
                                                {sourceLabel(s)}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4 align-middle">
                                            <LayoutChip limit={s.limit} />
                                        </td>

                                        <td className="px-5 py-4 align-middle">
                                            <MatchMeter matched={s.matched} limit={s.limit} />
                                        </td>

                                        <td className="px-5 py-4 align-middle">
                                            <Toggle
                                                checked={s.isActive}
                                                disabled={busyId === s._id}
                                                onChange={() => toggleActive(s)}
                                                label={s.isActive ? 'Visible' : 'Hidden'}
                                            />
                                        </td>

                                        <td className="px-5 py-4 text-right align-middle">
                                            <RowMenu onEdit={() => setModal(s)} onDelete={() => setDeleteTarget(s)} />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {modal && <SectionModal initial={modal === 'new' ? null : modal} cats={cats} onClose={closeModal} onSaved={load} />}

            {deleteTarget && (
                <DeleteConfirmModal
                    section={deleteTarget}
                    busy={deleting}
                    onClose={() => setDeleteTarget(null)}
                    onConfirm={confirmDelete}
                />
            )}
        </div>
    );
}