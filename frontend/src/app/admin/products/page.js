'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Plus,
    Pencil,
    Trash2,
    X,
    ImagePlus,
    Loader2,
    Star,
    Search,
    MoreVertical,
    Copy,
    Eye,
    EyeOff,
    PackageCheck,
    ArrowDown,
    Info,
    ChevronLeft,
    ChevronRight,
    Boxes,
    CheckCircle2,
    AlertTriangle,
    PackageX,
    Sparkles,
    Tag,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, inr, uploadImages } from '@/lib/api';
import { cld } from '@/lib/img';

const AGES = ['0-3', '3-6', '6-9', '9-12', '12+'];
const MAX_IMAGES = 6;
const MAX_MB = 5;
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const EMPTY = {
    name: '',
    description: '',
    category: '',
    ageGroup: '6-9',
    price: '',
    mrp: '',
    stock: 0,
    rating: 0,
    numReviews: 0,
    images: [],
    tags: '',
    isFeatured: false,
    isBestSeller: false,
    isActive: true,
};

const SORTS = [
    ['newest', 'Newest first'],
    ['sold', 'Best selling'],
    ['stock-asc', 'Lowest stock'],
    ['price-asc', 'Price: low to high'],
    ['price-desc', 'Price: high to low'],
    ['rating', 'Top rated'],
    ['name', 'Name: A to Z'],
];

const inputCls =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#0b2a5b] focus:ring-2 focus:ring-[#0b2a5b]/15 disabled:bg-slate-50';

/* ---------------- Small reusable pieces ---------------- */

function Field({ label, hint, children, className = '' }) {
    return (
        <label className={`block ${className}`}>
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">{label}</span>
            {children}
            {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
        </label>
    );
}

function Toggle({ checked, onChange, label, tone = 'navy' }) {
    const on = tone === 'emerald' ? 'peer-checked:bg-emerald-600' : 'peer-checked:bg-[#0b2a5b]';
    return (
        <label className="flex cursor-pointer select-none items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300">
            <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
                <span className={`absolute inset-0 rounded-full bg-slate-300 transition-colors duration-200 ${on}`} />
                <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 peer-checked:translate-x-5" />
            </span>
            {label}
        </label>
    );
}

function Thumb({ src, size = 100, className = '', alt = '' }) {
    if (!src) {
        return (
            <div className={`${className} grid place-items-center bg-gradient-to-br from-slate-100 to-slate-50 text-[10px] font-semibold text-slate-400`}>
                No image
            </div>
        );
    }
    return (
        <img
            src={cld(src, size)}
            alt={alt}
            loading="lazy"
            className={className}
            onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = 'https://placehold.co/100?text=No+Image';
            }}
        />
    );
}

// Star display, used for the live preview and the mobile cards.
function Stars({ value = 0, count = 0, size = 13 }) {
    const v = Math.min(5, Math.max(0, Number(value) || 0));
    if (v <= 0) return <span className="text-xs font-medium text-slate-400">No ratings yet</span>;
    return (
        <div className="flex items-center gap-1.5">
            <div className="relative inline-flex">
                <div className="flex text-slate-200">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} size={size} className="shrink-0 fill-current" />
                    ))}
                </div>
                <div className="absolute inset-y-0 left-0 flex overflow-hidden text-amber-400" style={{ width: `${(v / 5) * 100}%` }}>
                    {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} size={size} className="shrink-0 fill-current" />
                    ))}
                </div>
            </div>
            <span className="text-xs font-bold text-slate-700">{v.toFixed(1)}</span>
            {count > 0 && <span className="text-xs text-slate-400">({count})</span>}
        </div>
    );
}

// Inline stock editor: Enter or Save to apply.
function StockCell({ p, onSaved }) {
    const [v, setV] = useState(p.stock);
    const [saving, setSaving] = useState(false);
    useEffect(() => setV(p.stock), [p.stock]);
    const dirty = Number(v) !== p.stock && v !== '';

    const save = async () => {
        if (!dirty || saving) return;
        if (Number(v) < 0) return toast.error('Stock 0 ya usse zyada hona chahiye');
        setSaving(true);
        try {
            await api(`/admin/products/${p._id}/stock`, { method: 'PATCH', body: { stock: Number(v) } });
            toast.success('Stock updated');
            onSaved();
        } catch (e) {
            toast.error(e.message);
        } finally {
            setSaving(false);
        }
    };

    const tone =
        p.stock === 0
            ? 'border-rose-300 bg-rose-50 text-rose-700'
            : p.stock <= 5
                ? 'border-amber-300 bg-amber-50 text-amber-700'
                : 'border-slate-200 bg-white text-slate-800';

    return (
        <div className="flex items-center gap-1.5">
            <input
                type="number"
                min="0"
                value={v}
                aria-label="Stock"
                onChange={(e) => setV(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && save()}
                className={`h-9 w-20 rounded-lg border px-2 text-center text-sm font-bold outline-none transition focus:ring-2 focus:ring-[#0b2a5b]/15 ${tone}`}
            />
            <div
                className={`overflow-hidden transition-all duration-200 ${dirty ? 'w-16 opacity-100' : 'w-0 opacity-0'}`}
            >
                <button
                    type="button"
                    onClick={save}
                    disabled={saving}
                    className="h-9 w-16 rounded-lg bg-[#0b2a5b] text-xs font-bold text-white transition hover:bg-blue-900 disabled:opacity-50"
                >
                    {saving ? <Loader2 size={14} className="mx-auto animate-spin" /> : 'Save'}
                </button>
            </div>
        </div>
    );
}

// Inline rating editor (admin controlled, 0 to 5).
function RatingCell({ p, onSaved }) {
    const [v, setV] = useState(String(p.rating ?? 0));
    const [saving, setSaving] = useState(false);
    useEffect(() => setV(String(p.rating ?? 0)), [p.rating]);

    const num = Number(v);
    const valid = v !== '' && Number.isFinite(num) && num >= 0 && num <= 5;
    const dirty = valid && Math.round(num * 10) / 10 !== (p.rating || 0);

    const save = async () => {
        if (!dirty || saving) return;
        setSaving(true);
        try {
            await api(`/products/${p._id}`, { method: 'PUT', body: { rating: Math.round(num * 10) / 10 } });
            toast.success(num > 0 ? `Rating ${num.toFixed(1)} set ki` : 'Rating hata di');
            onSaved();
        } catch (e) {
            toast.error(e.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="flex items-center gap-1.5">
            <input
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={v}
                aria-label="Rating (0 to 5)"
                onChange={(e) => setV(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && save()}
                title="0 matlab abhi koi rating nahi. Maximum 5."
                className={`h-9 w-20 rounded-lg border px-2 text-center text-sm font-bold outline-none transition focus:ring-2 focus:ring-[#0b2a5b]/15 ${v !== '' && !valid ? 'border-rose-400 bg-rose-50 text-rose-700' : 'border-slate-200 bg-white text-slate-800'
                    }`}
            />
            <div className={`overflow-hidden transition-all duration-200 ${dirty ? 'w-16 opacity-100' : 'w-0 opacity-0'}`}>
                <button
                    type="button"
                    onClick={save}
                    disabled={saving}
                    className="h-9 w-16 rounded-lg bg-[#0b2a5b] text-xs font-bold text-white transition hover:bg-blue-900 disabled:opacity-50"
                >
                    {saving ? <Loader2 size={14} className="mx-auto animate-spin" /> : 'Save'}
                </button>
            </div>
        </div>
    );
}

function StatusPill({ p, onToggle }) {
    return (
        <button
            type="button"
            onClick={() => onToggle(p)}
            title={p.isActive ? 'Store se hide karne ke liye click karo' : 'Store me dikhane ke liye click karo'}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 transition active:scale-95 ${p.isActive
                ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100'
                : 'bg-slate-100 text-slate-600 ring-slate-200 hover:bg-slate-200'
                }`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${p.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            {p.isActive ? 'Active' : 'Hidden'}
        </button>
    );
}

/* ---------------- Row menu (fixed position, never clipped) ---------------- */

function RowMenu({ p, onEdit, onDuplicate, onToggleActive, onDelete }) {
    const [pos, setPos] = useState(null);
    const btnRef = useRef(null);
    const menuRef = useRef(null);
    const open = !!pos;
    const close = useCallback(() => setPos(null), []);

    const toggle = () => {
        if (open) return close();
        const r = btnRef.current.getBoundingClientRect();
        const openUp = window.innerHeight - r.bottom < 240;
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
                aria-label="Product actions"
                aria-expanded={open}
                className={`rounded-lg p-2 transition active:scale-95 ${open ? 'bg-slate-200 text-slate-900' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                    }`}
            >
                <MoreVertical size={18} />
            </button>

            {open && (
                <div
                    ref={menuRef}
                    role="menu"
                    style={{ position: 'fixed', right: pos.right, top: pos.top, bottom: pos.bottom }}
                    className="anim-fade z-50 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-2xl ring-1 ring-black/5"
                >
                    <button type="button" role="menuitem" onClick={() => { close(); onEdit(p); }} className={`${item} text-slate-700 hover:bg-blue-50 hover:text-blue-700`}>
                        <Pencil size={15} className="text-blue-600" /> Edit product
                    </button>
                    <button type="button" role="menuitem" onClick={() => { close(); onDuplicate(p); }} className={`${item} text-slate-700 hover:bg-slate-50`}>
                        <Copy size={15} className="text-slate-500" /> Duplicate
                    </button>
                    <button type="button" role="menuitem" onClick={() => { close(); onToggleActive(p); }} className={`${item} text-slate-700 hover:bg-slate-50`}>
                        {p.isActive ? (
                            <><EyeOff size={15} className="text-amber-600" /> Store se hide karo</>
                        ) : (
                            <><Eye size={15} className="text-emerald-600" /> Store me dikhao</>
                        )}
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button type="button" role="menuitem" onClick={() => { close(); onDelete(p); }} className={`${item} text-rose-600 hover:bg-rose-50`}>
                        <Trash2 size={15} /> Delete product
                    </button>
                </div>
            )}
        </>
    );
}

/* ---------------- Image picker ---------------- */

function ImagePicker({ images, setImages, onBusy }) {
    const [uploading, setUploading] = useState(0);
    const [drag, setDrag] = useState(false);
    const [url, setUrl] = useState('');
    const inputRef = useRef(null);

    useEffect(() => {
        onBusy?.(uploading > 0);
    }, [uploading, onBusy]);

    const handleFiles = async (list) => {
        const files = [...list];
        if (!files.length) return;
        const room = MAX_IMAGES - images.length;
        if (room <= 0) return toast.error(`Maximum ${MAX_IMAGES} images add kar sakte ho`);
        if (files.length > room) toast(`Sirf ${room} aur image add ho sakti hai`);

        const valid = [];
        for (const f of files.slice(0, room)) {
            if (!OK_TYPES.includes(f.type)) {
                toast.error(`${f.name}: sirf JPG, PNG ya WEBP allowed hai`);
                continue;
            }
            if (f.size > MAX_MB * 1024 * 1024) {
                toast.error(`${f.name}: ${MAX_MB}MB se badi hai`);
                continue;
            }
            valid.push(f);
        }
        if (!valid.length) return;

        setUploading(valid.length);
        try {
            const { urls } = await uploadImages(valid);
            setImages((prev) => [...prev, ...urls].slice(0, MAX_IMAGES));
            toast.success(`${urls.length} image upload ho gayi`);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setUploading(0);
        }
    };

    const addUrl = () => {
        const u = url.trim();
        if (!/^https?:\/\/\S+$/i.test(u)) return toast.error('Valid URL daalo (http ya https se shuru)');
        if (images.length >= MAX_IMAGES) return toast.error(`Maximum ${MAX_IMAGES} images`);
        setImages((prev) => [...prev, u]);
        setUrl('');
    };

    const remove = (i) => setImages((prev) => prev.filter((_, k) => k !== i));
    const makeMain = (i) => setImages((prev) => [prev[i], ...prev.filter((_, k) => k !== i)]);
    const canAdd = images.length + uploading < MAX_IMAGES;

    return (
        <div>
            <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Product images</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                    {images.length}/{MAX_IMAGES}
                </span>
            </div>

            <div
                onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setDrag(false);
                    handleFiles(e.dataTransfer.files);
                }}
                className={`rounded-2xl border-2 border-dashed p-3 transition-all duration-200 sm:p-4 ${drag ? 'scale-[1.01] border-[#0b2a5b] bg-blue-50' : 'border-slate-200 bg-slate-50/60'
                    }`}
            >
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    {images.map((src, i) => (
                        <div
                            key={`${src}-${i}`}
                            className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:shadow-md"
                        >
                            <Thumb src={src} size={200} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                            {i === 0 && (
                                <span className="absolute left-1.5 top-1.5 rounded-md bg-[#0b2a5b] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white shadow">
                                    Main
                                </span>
                            )}
                            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent p-1.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                                {i !== 0 ? (
                                    <button
                                        type="button"
                                        onClick={() => makeMain(i)}
                                        title="Main image banao"
                                        aria-label="Make main image"
                                        className="grid h-7 w-7 place-items-center rounded-full bg-white/95 text-amber-500 shadow transition hover:scale-110"
                                    >
                                        <Star size={13} className="fill-current" />
                                    </button>
                                ) : (
                                    <span />
                                )}
                                <button
                                    type="button"
                                    onClick={() => remove(i)}
                                    title="Image hatao"
                                    aria-label="Remove image"
                                    className="grid h-7 w-7 place-items-center rounded-full bg-white/95 text-rose-600 shadow transition hover:scale-110"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        </div>
                    ))}

                    {Array.from({ length: uploading }).map((_, i) => (
                        <div key={`up-${i}`} className="grid aspect-square animate-pulse place-items-center rounded-xl bg-slate-200/70 text-slate-500">
                            <Loader2 className="animate-spin" size={20} />
                        </div>
                    ))}

                    {canAdd && (
                        <button
                            type="button"
                            onClick={() => inputRef.current?.click()}
                            className="group grid aspect-square place-items-center rounded-xl border-2 border-dashed border-slate-300 bg-white text-center text-xs font-semibold text-slate-500 transition hover:border-[#0b2a5b] hover:bg-blue-50/60 hover:text-[#0b2a5b]"
                        >
                            <span>
                                <ImagePlus className="mx-auto mb-1 transition group-hover:scale-110" size={22} />
                                Upload
                            </span>
                        </button>
                    )}
                </div>

                <input
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    hidden
                    onChange={(e) => {
                        handleFiles(e.target.files);
                        e.target.value = '';
                    }}
                />
                <p className="mt-3 text-center text-[11px] text-slate-400">
                    Drag and drop or click
                    · JPG, PNG, WEBP · har image {MAX_MB}MB tak
                </p>
            </div>

            <div className="mt-2.5 flex gap-2">
                <input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            addUrl();
                        }
                    }}
                    placeholder="Ya image ka URL paste karo"
                    className={`${inputCls} py-2 text-xs`}
                />
                <button
                    type="button"
                    onClick={addUrl}
                    className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95"
                >
                    Add URL
                </button>
            </div>
        </div>
    );
}

/* ---------------- Add / Edit popup ---------------- */

function ProductFormModal({ initial, duplicate, cats, onClose, onSaved }) {
    const isEdit = Boolean(initial?._id);
    const [f, setF] = useState(() =>
        initial
            ? {
                ...EMPTY,
                ...initial,
                category: initial.category?._id || initial.category || cats[0]?._id || '',
                images: initial.images || [],
                tags: Array.isArray(initial.tags) ? initial.tags.join(', ') : initial.tags || '',
                rating: initial.rating ?? 0,
                numReviews: initial.numReviews ?? 0,
            }
            : { ...EMPTY, category: cats[0]?._id || '' }
    );
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [visible, setVisible] = useState(false);

    const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
    const setImages = useCallback(
        (fn) => setF((s) => ({ ...s, images: typeof fn === 'function' ? fn(s.images) : fn })),
        []
    );

    // Opens with a smooth animation, closes the same way.
    useEffect(() => {
        const raf = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    const handleClose = useCallback(() => {
        setVisible(false);
        setTimeout(onClose, 180);
    }, [onClose]);

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && !saving && handleClose();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [handleClose, saving]);

    const price = Number(f.price) || 0;
    const mrp = Number(f.mrp) || 0;
    const discount = mrp > price && price > 0 ? Math.round((1 - price / mrp) * 100) : 0;
    const ratingNum = Number(f.rating) || 0;
    const countNum = Math.max(0, Math.floor(Number(f.numReviews) || 0));

    const submit = async (e) => {
        e.preventDefault();
        if (uploading) return toast('Images upload ho rahi hain, thoda ruko');
        if (!f.images.length) return toast.error('Kam se kam ek product image add karo');
        if (price <= 0) return toast.error('Selling price 0 se zyada honi chahiye');
        if (mrp && mrp < price) return toast.error('MRP selling price se kam nahi ho sakta');
        if (ratingNum < 0 || ratingNum > 5) return toast.error('Rating 0 se 5 ke beech honi chahiye');

        const body = {
            ...f,
            price,
            mrp: mrp || price,
            stock: Number(f.stock) || 0,
            rating: Math.round(ratingNum * 10) / 10,
            numReviews: countNum,
            tags: f.tags
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
        };
        delete body._id;

        setSaving(true);
        try {
            if (isEdit) await api(`/products/${initial._id}`, { method: 'PUT', body });
            else await api('/products', { method: 'POST', body });
            toast.success(isEdit ? 'Product update ho gaya' : 'Product add ho gaya');
            onSaved();
            handleClose();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    };

    const title = isEdit ? 'Edit product' : duplicate ? 'Duplicate product' : 'Add Product.';
    const subtitle = isEdit
        ? 'Details, pricing, stock aur rating updated'
        : duplicate
            ? 'This copy will be created as a hidden draft.'
            : 'Fill in the details and publish the product to the store.';

    return (
        <div
            className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-5 ${visible ? 'opacity-100' : 'opacity-0'
                }`}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !saving) handleClose();
            }}
        >
            <form
                onSubmit={submit}
                noValidate
                className={`flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl ring-1 ring-black/5 transition-all duration-200 ease-out sm:max-h-[90vh] sm:rounded-2xl ${visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-8 scale-[0.97] opacity-0 sm:translate-y-2'
                    }`}
            >
                {/* Mobile drag handle */}
                <div className="flex justify-center pt-2 sm:hidden">
                    <span className="h-1.5 w-10 rounded-full bg-slate-300" />
                </div>

                {/* Header */}
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50/40 px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2 className="truncate text-lg font-extrabold tracking-tight text-[#0b2a5b]">{title}</h2>
                        <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        aria-label="Close"
                        className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 active:scale-95"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
                    {duplicate && (
                        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                            <Sparkles size={15} className="mt-0.5 shrink-0" />
                            <span>
                                This is a copy. It will start in a hidden state, without any ratings or 'best-seller' tags. Once it is ready, enable the "Visible in store" option.
                            </span>
                        </div>
                    )}

                    <ImagePicker images={f.images} setImages={setImages} onBusy={setUploading} />

                    <Field label="Product name *">
                        <input
                            required
                            placeholder="For example: Remote Control Racing Car"
                            value={f.name}
                            onChange={(e) => set('name', e.target.value)}
                            className={`${inputCls} mt-0`}
                        />
                    </Field>

                    <Field label="Description">
                        <textarea
                            rows={3}
                            placeholder="Key features, material aur safety information likho"
                            value={f.description}
                            onChange={(e) => set('description', e.target.value)}
                            className={`${inputCls} resize-none`}
                        />
                    </Field>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Field label="Category *">
                            <select required value={f.category} onChange={(e) => set('category', e.target.value)} className={inputCls}>
                                {cats.map((c) => (
                                    <option key={c._id} value={c._id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Age group">
                            <select value={f.ageGroup} onChange={(e) => set('ageGroup', e.target.value)} className={inputCls}>
                                {AGES.map((a) => (
                                    <option key={a} value={a}>
                                        {a} years
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Selling price (₹) *">
                            <input
                                required
                                type="number"
                                min="1"
                                placeholder="499"
                                value={f.price}
                                onChange={(e) => set('price', e.target.value)}
                                className={inputCls}
                            />
                        </Field>
                        <Field label="MRP (₹)" hint={discount > 0 ? `${discount}% OFF badge dikhega` : 'Optional, original price'}>
                            <input
                                type="number"
                                min="0"
                                placeholder="799"
                                value={f.mrp}
                                onChange={(e) => set('mrp', e.target.value)}
                                className={inputCls}
                            />
                        </Field>
                        <Field label="Stock quantity *">
                            <input
                                required
                                type="number"
                                min="0"
                                value={f.stock}
                                onChange={(e) => set('stock', e.target.value)}
                                className={inputCls}
                            />
                        </Field>
                        <Field label="Search tags" hint="Comma se alag karo">
                            <input
                                placeholder="car, remote, gift, boys"
                                value={f.tags}
                                onChange={(e) => set('tags', e.target.value)}
                                className={inputCls}
                            />
                        </Field>
                    </div>

                    {/* Store rating (admin controlled) with live preview */}
                    <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4">
                        <div className="flex items-center gap-2">
                            <Star size={16} className="fill-current text-amber-400" />
                            <p className="text-sm font-extrabold text-slate-800">Store rating</p>
                        </div>
                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <Field label="Rating (0 se 5)">
                                <input
                                    type="number"
                                    min="0"
                                    max="5"
                                    step="0.1"
                                    value={f.rating}
                                    onChange={(e) => set('rating', e.target.value)}
                                    className={inputCls}
                                />
                            </Field>
                            <Field label="Ratings ki sankhya (optional)">
                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={f.numReviews}
                                    onChange={(e) => set('numReviews', e.target.value)}
                                    className={inputCls}
                                />
                            </Field>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-slate-200">
                            <span className="text-xs font-semibold text-slate-500">Customer ko aisa dikhega:</span>
                            <Stars value={ratingNum} count={countNum} />
                        </div>
                        <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                            0 daalo to &quot;No ratings yet&quot; dikhega. Ratings ki sankhya tabhi bharo jab sach me utni ratings ho.
                        </p>
                    </div>

                    {/* Flags */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        <Toggle checked={!!f.isBestSeller} onChange={(v) => set('isBestSeller', v)} label="Best seller" />
                        <Toggle checked={!!f.isFeatured} onChange={(v) => set('isFeatured', v)} label="Featured" />
                        <Toggle checked={!!f.isActive} onChange={(v) => set('isActive', v)} label="Store me visible" tone="emerald" />
                    </div>
                </div>

                {/* Footer */}
                <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:px-6">
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={saving}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95 disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving || uploading}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0b2a5b] to-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:shadow-lg active:scale-95 disabled:opacity-60"
                    >
                        {saving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                        {saving ? 'Saving…' : uploading ? 'Images upload ho rahi hain…' : isEdit ? 'Update product' : 'Save product'}
                    </button>
                </div>
            </form>
        </div>
    );
}

/* ---------------- Main page ---------------- */

export default function AdminProducts() {
    const [data, setData] = useState({ items: [], pages: 1, total: 0 });
    const [cats, setCats] = useState([]);
    const [filters, setFilters] = useState({ search: '', category: '', stock: '', status: '', sort: 'newest' });
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [ready, setReady] = useState(false);
    const [modal, setModal] = useState(null);
    const closeModal = useCallback(() => setModal(null), []);

    const setFilter = (key, value) => {
        setFilters((f) => ({ ...f, [key]: value }));
        setPage(1);
    };

    // Dashboard ke links (?category=&stock=low&search=) se filters pehle se lagu ho jaate hain.
    useEffect(() => {
        const q = new URLSearchParams(window.location.search);
        setFilters((f) => ({
            ...f,
            search: q.get('search') || '',
            category: q.get('category') || '',
            stock: q.get('stock') || '',
            status: q.get('status') || '',
        }));
        setReady(true);
    }, []);

    const load = useCallback(() => {
        const p = new URLSearchParams({ page, limit: 20, sort: filters.sort });
        if (filters.search.trim()) p.set('search', filters.search.trim());
        ['category', 'stock', 'status'].forEach((k) => filters[k] && p.set(k, filters[k]));
        return api(`/admin/products?${p}`)
            .then(setData)
            .catch((e) => toast.error(e.message))
            .finally(() => setLoading(false));
    }, [filters, page]);

    useEffect(() => {
        if (!ready) return undefined;
        const t = setTimeout(load, 250);
        return () => clearTimeout(t);
    }, [load, ready]);

    useEffect(() => {
        api('/categories', { auth: false })
            .then(setCats)
            .catch(() => { });
    }, []);

    // Live refresh when stock changes elsewhere (orders, dashboard).
    useEffect(() => {
        const on = () => load();
        window.addEventListener('bt:admin-activity', on);
        return () => window.removeEventListener('bt:admin-activity', on);
    }, [load]);

    const del = async (p) => {
        if (!window.confirm(`"${p.name}" delete karna hai?\nIski images Cloudinary se bhi hat jayengi, agar koi aur product unhe use nahi karta.`)) return;
        try {
            await api(`/products/${p._id}`, { method: 'DELETE' });
            toast.success('Product delete ho gaya');
            if (data.items.length === 1 && page > 1) setPage(page - 1);
            else load();
        } catch (e) {
            toast.error(e.message);
        }
    };

    const toggleActive = async (p) => {
        try {
            await api(`/products/${p._id}`, { method: 'PUT', body: { isActive: !p.isActive } });
            toast.success(p.isActive ? 'Product store se hide ho gaya' : 'Product ab store me visible hai');
            load();
        } catch (e) {
            toast.error(e.message);
        }
    };

    const duplicateProduct = (p) =>
        setModal({
            duplicate: true,
            initial: {
                ...p,
                _id: undefined,
                name: `${p.name} (Copy)`,
                isActive: false,
                isBestSeller: false,
                rating: 0,
                numReviews: 0,
            },
        });

    const items = data.items || [];
    const hasFilters = Boolean(filters.search || filters.category || filters.stock || filters.status || filters.sort !== 'newest');
    const resetFilters = () => {
        setFilters({ search: '', category: '', stock: '', status: '', sort: 'newest' });
        setPage(1);
    };
    const sortBySold = () => setFilter('sort', filters.sort === 'sold' ? 'newest' : 'sold');

    // Summary numbers come from the server total and the current page's data.
    const summary = useMemo(() => {
        const lowStock = items.filter((p) => p.stock > 0 && p.stock <= 5).length;
        const outOfStock = items.filter((p) => p.stock === 0).length;
        const active = items.filter((p) => p.isActive).length;
        return { lowStock, outOfStock, active };
    }, [items]);

    return (
        <div className="min-w-0 space-y-5">
            {/* Hero header */}
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b2a5b] via-blue-800 to-indigo-700 p-5 text-white shadow-lg sm:p-6">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-cyan-300/10 blur-2xl" />

                <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-blue-50">Catalogue</p>
                        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Products &amp; Inventory</h1>
                        <p className="mt-1 text-sm text-blue-100/90">Manage prints, stock, and ratings all from one place.</p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="grid grid-cols-3 gap-2.5 sm:min-w-[360px]">
                            {[
                                { label: 'Total', value: data.total ?? 0, icon: Boxes, tone: 'text-blue-200' },
                                { label: 'Low stock', value: summary.lowStock, icon: AlertTriangle, tone: 'text-amber-200' },
                                { label: 'Out', value: summary.outOfStock, icon: PackageX, tone: 'text-rose-200' },
                            ].map(({ label, value, icon: Icon, tone }) => (
                                <div key={label} className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur-sm">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold text-blue-100/90">{label}</span>
                                        <Icon size={14} className={tone} />
                                    </div>
                                    <p className="mt-1.5 text-xl font-extrabold tabular-nums">{value}</p>
                                </div>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={() => setModal({ initial: null })}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0b2a5b] shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
                        >
                            <Plus size={18} />
                            <span>Add New Products</span>
                        </button>
                    </div>
                </div>
            </section>

            {/* Toolbar: search and filters */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                    <div className="relative w-full flex-1 xl:max-w-md">
                        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            placeholder="Search by product name or tag…"
                            value={filters.search}
                            onChange={(e) => setFilter('search', e.target.value)}
                            className={`${inputCls} py-2.5 pl-10`}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:flex xl:flex-1 xl:justify-end">
                        {[
                            ['category', 'All categories', cats.map((c) => [c._id, c.name])],
                            [
                                'stock',
                                'All stock',
                                [
                                    ['low', 'Low stock (5 ya kam)'],
                                    ['out', 'Out of stock'],
                                ],
                            ],
                            [
                                'status',
                                'All status',
                                [
                                    ['active', 'Active only'],
                                    ['hidden', 'Hidden only'],
                                ],
                            ],
                            ['sort', 'Sort', SORTS],
                        ].map(([key, placeholder, options]) => (
                            <select
                                key={key}
                                aria-label={placeholder}
                                value={filters[key]}
                                onChange={(e) => setFilter(key, e.target.value)}
                                className={`${inputCls} py-2.5 text-xs font-semibold xl:w-auto`}
                            >
                                {key !== 'sort' && <option value="">{placeholder}</option>}
                                {options.map(([v, l]) => (
                                    <option key={v} value={v}>
                                        {l}
                                    </option>
                                ))}
                            </select>
                        ))}
                    </div>
                </div>

                {hasFilters && (
                    <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">Filters lagu hain</span>
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 active:scale-95"
                        >
                            Sab clear karo
                        </button>
                    </div>
                )}
            </div>

            {/* Desktop and tablet table */}
            <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm md:block">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1000px] text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50/90 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="p-4">Product</th>
                                <th className="p-4">Category</th>
                                <th className="p-4">Price</th>
                                <th className="p-4">Stock</th>
                                <th className="p-4">Rating (0–5)</th>
                                <th className="p-4">
                                    <button
                                        type="button"
                                        onClick={sortBySold}
                                        title="Kitne units bike. Order aane ya cancel hone par apne aap badalta hai. Click karke best selling ke hisaab se sort karo."
                                        className={`inline-flex items-center gap-1 uppercase tracking-wider transition hover:text-slate-900 ${filters.sort === 'sold' ? 'text-[#0b2a5b]' : ''}`}
                                    >
                                        Sold <Info size={12} className="opacity-60" />
                                        {filters.sort === 'sold' && <ArrowDown size={12} />}
                                    </button>
                                </th>
                                <th className="p-4">Status</th>
                                <th className="p-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading &&
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i}>
                                        <td colSpan={8} className="p-4">
                                            <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
                                        </td>
                                    </tr>
                                ))}

                            {!loading &&
                                items.map((p) => (
                                    <tr key={p._id} className="group transition-colors duration-200 hover:bg-blue-50/40">
                                        <td className="p-4">
                                            <div className="flex items-center gap-3.5">
                                                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm">
                                                    <Thumb
                                                        src={p.images?.[0]}
                                                        size={120}
                                                        alt={p.name}
                                                        className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="line-clamp-1 max-w-[240px] font-bold text-slate-900">{p.name}</p>
                                                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                        {p.isBestSeller && (
                                                            <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-700">
                                                                Best seller
                                                            </span>
                                                        )}
                                                        {p.isFeatured && (
                                                            <span className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-extrabold text-blue-700">
                                                                Featured
                                                            </span>
                                                        )}
                                                        {p.mrp > p.price && (
                                                            <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                                                                {Math.round((1 - p.price / p.mrp) * 100)}% off
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                                                <Tag size={11} className="text-slate-400" />
                                                {p.category?.name || '—'}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <p className="font-extrabold text-slate-900 tabular-nums">{inr(p.price)}</p>
                                            {p.mrp > p.price && <p className="text-xs text-slate-400 line-through tabular-nums">{inr(p.mrp)}</p>}
                                        </td>
                                        <td className="p-4">
                                            <StockCell p={p} onSaved={load} />
                                        </td>
                                        <td className="p-4">
                                            <RatingCell p={p} onSaved={load} />
                                        </td>
                                        <td className="p-4 font-extrabold text-slate-700 tabular-nums">{p.sold || 0}</td>
                                        <td className="p-4">
                                            <StatusPill p={p} onToggle={toggleActive} />
                                        </td>
                                        <td className="p-4 text-right">
                                            <RowMenu
                                                p={p}
                                                onEdit={(x) => setModal({ initial: x })}
                                                onDuplicate={duplicateProduct}
                                                onToggleActive={toggleActive}
                                                onDelete={del}
                                            />
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>

                {!loading && items.length === 0 && (
                    <div className="grid place-items-center py-16 text-center">
                        <div>
                            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100">
                                <PackageCheck className="h-7 w-7 text-slate-400" />
                            </div>
                            <p className="mt-3 text-sm font-bold text-slate-700">Koi product nahi mila</p>
                            <p className="mt-0.5 text-xs text-slate-400">Search ya filters badal kar dekho.</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 md:hidden">
                {loading &&
                    Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-200/70" />)}

                {!loading &&
                    items.map((p) => (
                        <article key={p._id} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:shadow-md">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex min-w-0 gap-3">
                                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                                        <Thumb src={p.images?.[0]} size={150} alt={p.name} className="h-full w-full object-cover" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="line-clamp-2 text-sm font-extrabold text-slate-900">{p.name}</p>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            {p.category?.name || '—'} · {p.sold || 0} sold
                                        </p>
                                        <p className="mt-1 font-extrabold text-slate-900 tabular-nums">
                                            {inr(p.price)}
                                            {p.mrp > p.price && (
                                                <span className="ml-1.5 text-xs font-normal text-slate-400 line-through">{inr(p.mrp)}</span>
                                            )}
                                        </p>
                                    </div>
                                </div>
                                <RowMenu
                                    p={p}
                                    onEdit={(x) => setModal({ initial: x })}
                                    onDuplicate={duplicateProduct}
                                    onToggleActive={toggleActive}
                                    onDelete={del}
                                />
                            </div>

                            <div className="mt-3.5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3.5">
                                <div>
                                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Stock</p>
                                    <StockCell p={p} onSaved={load} />
                                </div>
                                <div>
                                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Rating (0–5)</p>
                                    <RatingCell p={p} onSaved={load} />
                                </div>
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-2">
                                <Stars value={p.rating} count={p.numReviews} />
                                <StatusPill p={p} onToggle={toggleActive} />
                            </div>
                        </article>
                    ))}

                {!loading && items.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
                        <PackageCheck className="mx-auto h-9 w-9 text-slate-300" />
                        <p className="mt-2 text-sm font-bold text-slate-700">Koi product nahi mila</p>
                        <p className="mt-0.5 text-xs text-slate-400">Search ya filters badal kar dekho.</p>
                    </div>
                )}
            </div>

            {/* Pagination */}
            {data.pages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-1">
                    <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage(page - 1)}
                        aria-label="Previous page"
                        className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95 disabled:opacity-40"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <span className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm ring-1 ring-slate-200 tabular-nums">
                        Page {page} of {data.pages}
                    </span>
                    <button
                        type="button"
                        disabled={page >= data.pages}
                        onClick={() => setPage(page + 1)}
                        aria-label="Next page"
                        className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95 disabled:opacity-40"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            )}

            {modal && (
                <ProductFormModal
                    initial={modal.initial}
                    duplicate={modal.duplicate}
                    cats={cats}
                    onClose={closeModal}
                    onSaved={load}
                />
            )}
        </div>
    );
}