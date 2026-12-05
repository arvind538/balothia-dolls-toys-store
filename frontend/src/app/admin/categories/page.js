'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Plus,
    Pencil,
    Trash2,
    X,
    Search,
    MoreVertical,
    FolderOpen,
    ArrowUpDown,
    Loader2,
    UploadCloud,
    Link2,
    ExternalLink,
    ImageOff,
    Layers,
    ImageIcon,
    Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, uploadImages } from '@/lib/api';
import { cld } from '@/lib/img';
import CategoryIcon from '@/components/CategoryIcon';

const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 5;

const slugify = (s) =>
    s
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

const inputCls =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#0b2a5b] focus:ring-2 focus:ring-[#0b2a5b]/15 disabled:bg-slate-50';

/* ---------------- Row menu (fixed position, never clipped) ---------------- */

function RowMenu({ c, onEdit, onDelete }) {
    const [pos, setPos] = useState(null);
    const btnRef = useRef(null);
    const menuRef = useRef(null);
    const open = !!pos;
    const close = useCallback(() => setPos(null), []);

    const toggle = () => {
        if (open) return close();
        const r = btnRef.current.getBoundingClientRect();
        const up = window.innerHeight - r.bottom < 180;
        setPos({
            right: Math.max(8, window.innerWidth - r.right),
            top: up ? undefined : r.bottom + 6,
            bottom: up ? window.innerHeight - r.top + 6 : undefined,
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
                aria-label="Category actions"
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
                    className="anim-fade z-50 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-2xl ring-1 ring-black/5"
                >
                    <button type="button" role="menuitem" onClick={() => { close(); onEdit(c); }} className={`${item} text-slate-700 hover:bg-blue-50 hover:text-blue-700`}>
                        <Pencil size={15} className="text-blue-600" /> Edit category
                    </button>
                    <Link href={`/admin/products?category=${c._id}`} onClick={close} role="menuitem" className={`${item} text-slate-700 hover:bg-blue-50 hover:text-blue-700`}>
                        <ExternalLink size={15} className="text-blue-600" /> Iske products dekho
                    </Link>
                    <div className="my-1 border-t border-slate-100" />
                    <button type="button" role="menuitem" onClick={() => { close(); onDelete(c); }} className={`${item} text-rose-600 hover:bg-rose-50`}>
                        <Trash2 size={15} /> Delete category
                    </button>
                </div>
            )}
        </>
    );
}

/* ---------------- Add / Edit popup ---------------- */

function CategoryModal({ initial, onClose, onSaved }) {
    const isEdit = Boolean(initial?._id);
    const [name, setName] = useState(initial?.name || '');
    const [image, setImage] = useState(initial?.image || '');
    const [mode, setMode] = useState('upload');
    const [urlInput, setUrlInput] = useState('');
    const [uploading, setUploading] = useState(false);
    const [drag, setDrag] = useState(false);
    const [broken, setBroken] = useState(false);
    const [saving, setSaving] = useState(false);
    const [visible, setVisible] = useState(false);
    const fileRef = useRef(null);

    useEffect(() => setBroken(false), [image]);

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

    const handleFile = async (file) => {
        if (!file) return;
        if (!OK_TYPES.includes(file.type)) return toast.error('Sirf JPG, PNG ya WEBP image allowed hai');
        if (file.size > MAX_MB * 1024 * 1024) return toast.error(`Image ${MAX_MB}MB se badi hai`);
        setUploading(true);
        try {
            const { urls } = await uploadImages([file]);
            setImage(urls[0]);
            toast.success('Image upload ho gayi');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setUploading(false);
        }
    };

    const applyUrl = () => {
        const u = urlInput.trim();
        if (!/^https?:\/\/\S+$/i.test(u)) return toast.error('Valid image URL daalo (http ya https se shuru)');
        setImage(u);
        setUrlInput('');
    };

    const submit = async (e) => {
        e.preventDefault();
        if (name.trim().length < 2) return toast.error('Category ka naam kam se kam 2 letters ka ho');
        if (uploading) return toast('Image upload ho rahi hai, thoda ruko');
        if (image && broken) return toast.error('Ye image load nahi ho rahi. Dusri image ya URL daalo.');

        setSaving(true);
        try {
            const body = { name: name.trim(), image };
            if (isEdit) await api(`/categories/${initial._id}`, { method: 'PUT', body });
            else await api('/categories', { method: 'POST', body });
            toast.success(isEdit ? 'Category update ho gayi' : 'Category add ho gayi');
            onSaved();
            handleClose();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    };

    const tabBtn = (v, label, Icon) => (
        <button
            type="button"
            onClick={() => setMode(v)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all duration-200 ${mode === v ? 'bg-white text-[#0b2a5b] shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
        >
            <Icon size={14} />
            {label}
        </button>
    );

    return (
        <div
            className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-5 ${visible ? 'opacity-100' : 'opacity-0'
                }`}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !saving) handleClose();
            }}
        >
            <form
                onSubmit={submit}
                noValidate
                className={`flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl ring-1 ring-black/5 transition-all duration-200 ease-out sm:rounded-2xl ${visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-8 scale-[0.97] opacity-0 sm:translate-y-2'
                    }`}
            >
                <div className="flex justify-center pt-2 sm:hidden">
                    <span className="h-1.5 w-10 rounded-full bg-slate-300" />
                </div>

                {/* Header */}
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50/40 px-5 py-4">
                    <div className="flex min-w-0 items-start gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0b2a5b] text-white shadow-md">
                            <Layers size={18} />
                        </span>
                        <div className="min-w-0">
                            <h2 className="text-base font-extrabold tracking-tight text-[#0b2a5b]">
                                {isEdit ? 'Category edit karo' : 'Add New category'}
                            </h2>
                            <p className="mt-0.5 text-xs text-slate-500">Add a name and an image; these will be visible in the store..</p>
                        </div>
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
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
                    <label className="block">
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Category naam *</span>
                        <input
                            autoFocus
                            placeholder="For example: Action Figures, Board Games"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className={inputCls}
                        />
                        {name.trim() && (
                            <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-500">
                                URL: /{slugify(name)}
                            </span>
                        )}
                    </label>

                    <div>
                        <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Category image</span>
                            {!image && (
                                <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                                    {tabBtn('upload', 'Upload', UploadCloud)}
                                    {tabBtn('url', 'Image URL', Link2)}
                                </div>
                            )}
                        </div>

                        {image ? (
                            <div className="group relative mx-auto h-48 w-48 overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 to-blue-50/40 shadow-md">
                                {broken ? (
                                    <div className="grid h-full place-items-center p-4 text-center text-xs font-semibold text-rose-600">
                                        <div>
                                            <ImageOff className="mx-auto mb-1.5" size={26} />
                                            Image load nahi ho rahi. URL check karo.
                                        </div>
                                    </div>
                                ) : (
                                    <img
                                        src={cld(image, 400)}
                                        alt="Preview"
                                        onError={() => setBroken(true)}
                                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                    />
                                )}
                                <button
                                    type="button"
                                    onClick={() => setImage('')}
                                    className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-black/70 py-2.5 text-xs font-bold text-white transition hover:bg-rose-600 sm:translate-y-full sm:group-hover:translate-y-0"
                                >
                                    <Trash2 size={13} /> Image hatao / badlo
                                </button>
                            </div>
                        ) : mode === 'upload' ? (
                            <>
                                <div
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => !uploading && fileRef.current?.click()}
                                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !uploading && fileRef.current?.click()}
                                    onDragOver={(e) => {
                                        e.preventDefault();
                                        setDrag(true);
                                    }}
                                    onDragLeave={() => setDrag(false)}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        setDrag(false);
                                        handleFile(e.dataTransfer.files?.[0]);
                                    }}
                                    className={`grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed px-4 py-10 text-center outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-blue-500 ${drag ? 'scale-[1.01] border-[#0b2a5b] bg-blue-50' : 'border-slate-300 bg-slate-50/50 hover:border-blue-500 hover:bg-blue-50/50'
                                        }`}
                                >
                                    {uploading ? (
                                        <div className="flex flex-col items-center gap-2 text-slate-500">
                                            <Loader2 className="animate-spin text-[#0b2a5b]" />
                                            <span className="text-sm font-semibold">Upload ho rahi hai…</span>
                                        </div>
                                    ) : (
                                        <div>
                                            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#0b2a5b] shadow-sm ring-1 ring-slate-200">
                                                <UploadCloud size={22} />
                                            </span>
                                            <p className="mt-3 text-sm font-bold text-slate-700">Image yahan drag karo ya click karo</p>
                                            <p className="mt-0.5 text-xs text-slate-400">JPG, PNG, WEBP · max {MAX_MB}MB</p>
                                        </div>
                                    )}
                                </div>
                                <input
                                    ref={fileRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    hidden
                                    onChange={(e) => {
                                        handleFile(e.target.files?.[0]);
                                        e.target.value = '';
                                    }}
                                />
                            </>
                        ) : (
                            <div className="space-y-2">
                                <div className="flex gap-2">
                                    <input
                                        value={urlInput}
                                        onChange={(e) => setUrlInput(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                applyUrl();
                                            }
                                        }}
                                        placeholder="https://.../image.jpg"
                                        className={inputCls}
                                    />
                                    <button
                                        type="button"
                                        onClick={applyUrl}
                                        className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95"
                                    >
                                        Use
                                    </button>
                                </div>
                                <p className="text-xs text-slate-400">Kisi bhi image ka direct link paste karo.</p>
                            </div>
                        )}

                        {!image && (
                            <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                                <ImageIcon size={12} /> Image nahi doge to default 🧸 icon dikhega.
                            </p>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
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
                        {saving && <Loader2 size={15} className="animate-spin" />}
                        {saving ? 'Saving…' : uploading ? 'Upload ho rahi hai…' : isEdit ? 'Update category' : 'Add category'}
                    </button>
                </div>
            </form>
        </div>
    );
}

/* ---------------- Main page ---------------- */

export default function AdminCategories() {
    const [cats, setCats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState('default');
    const [modalData, setModalData] = useState(null);
    const closeModal = useCallback(() => setModalData(null), []);

    const load = useCallback(() => {
        return api('/categories', { auth: false })
            .then(setCats)
            .catch((err) => toast.error(err.message))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const del = async (c) => {
        if (c.productCount > 0) {
            return toast.error(`"${c.name}" me ${c.productCount} products hain. Pehle unhe dusri category me move ya delete karo.`);
        }
        if (!window.confirm(`"${c.name}" delete karni hai? Iski image bhi hat jayegi.`)) return;
        try {
            await api(`/categories/${c._id}`, { method: 'DELETE' });
            toast.success('Category delete ho gayi');
            load();
        } catch (err) {
            toast.error(err.message);
        }
    };

    const q = search.toLowerCase().trim();
    const list = cats
        .filter((c) => !q || c.name?.toLowerCase().includes(q) || c.slug?.toLowerCase().includes(q))
        .sort((a, b) => {
            if (sortBy === 'az') return a.name.localeCompare(b.name);
            if (sortBy === 'za') return b.name.localeCompare(a.name);
            if (sortBy === 'products') return (b.productCount || 0) - (a.productCount || 0);
            return 0;
        });

    const withoutImage = cats.filter((c) => !c.image).length;
    const totalProducts = cats.reduce((s, c) => s + (c.productCount || 0), 0);

    return (
        <div className="min-w-0 space-y-5">
            {/* Hero header */}
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b2a5b] via-blue-800 to-indigo-700 p-5 text-white shadow-lg sm:p-6">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-cyan-300/10 blur-2xl" />

                <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-blue-200">Catalogue</p>
                        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Categories</h1>
                        <p className="mt-1 text-sm text-blue-100/90">Store categories, their images, and the product count..</p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="grid grid-cols-3 gap-2.5 sm:min-w-[360px]">
                            {[
                                { label: 'Categories', value: cats.length, icon: Layers, tone: 'text-blue-200' },
                                { label: 'Products', value: totalProducts, icon: Package, tone: 'text-emerald-200' },
                                { label: 'No image', value: withoutImage, icon: ImageIcon, tone: 'text-amber-200' },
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
                            onClick={() => setModalData('new')}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0b2a5b] shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
                        >
                            <Plus size={18} />
                            <span>New Category</span>
                        </button>
                    </div>
                </div>
            </section>

            {/* Toolbar */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative w-full max-w-md flex-1">
                        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            placeholder="Category ka naam ya slug search karo…"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className={`${inputCls} py-2.5 pl-10`}
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                            <ArrowUpDown size={14} /> Sort
                        </span>
                        <select
                            aria-label="Sort"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className={`${inputCls} w-auto py-2.5 text-xs font-semibold`}
                        >
                            <option value="default">Default order</option>
                            <option value="az">Naam (A → Z)</option>
                            <option value="za">Naam (Z → A)</option>
                            <option value="products">Sabse zyada products</option>
                        </select>
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                className="rounded-lg px-2.5 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 active:scale-95"
                            >
                                Clear
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm md:block">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50/90 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="w-14 p-4 text-center">#</th>
                                <th className="w-28 p-4">Image</th>
                                <th className="p-4">Category</th>
                                <th className="p-4">Products</th>
                                <th className="p-4">URL slug</th>
                                <th className="p-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading &&
                                Array.from({ length: 4 }).map((_, i) => (
                                    <tr key={i}>
                                        <td colSpan={6} className="p-4">
                                            <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
                                        </td>
                                    </tr>
                                ))}

                            {!loading &&
                                list.map((c, i) => (
                                    <tr key={c._id} className="group transition-colors duration-200 hover:bg-blue-50/40">
                                        <td className="p-4 text-center text-xs font-bold text-slate-400">{i + 1}</td>
                                        <td className="p-4">
                                            <button
                                                type="button"
                                                onClick={() => setModalData(c)}
                                                aria-label={`${c.name} edit karo`}
                                                className="block overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95"
                                            >
                                                <CategoryIcon c={c} size={60} />
                                            </button>
                                        </td>
                                        <td className="p-4">
                                            <p className="font-extrabold text-slate-900">{c.name}</p>
                                            {!c.image && (
                                                <button
                                                    type="button"
                                                    onClick={() => setModalData(c)}
                                                    className="mt-0.5 text-[11px] font-bold text-amber-600 transition hover:text-amber-700 hover:underline"
                                                >
                                                    Image add karo
                                                </button>
                                            )}
                                        </td>
                                        <td className="p-4">
                                            <Link
                                                href={`/admin/products?category=${c._id}`}
                                                className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 ring-1 ring-blue-100 transition hover:bg-[#0b2a5b] hover:text-white hover:ring-[#0b2a5b]"
                                            >
                                                <Package size={12} />
                                                {c.productCount || 0} products
                                            </Link>
                                        </td>
                                        <td className="p-4">
                                            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-600">/{c.slug}</span>
                                        </td>
                                        <td className="p-4 text-right">
                                            <RowMenu c={c} onEdit={setModalData} onDelete={del} />
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>

                {!loading && list.length === 0 && (
                    <div className="grid place-items-center py-16 text-center">
                        <div>
                            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100">
                                <FolderOpen className="h-7 w-7 text-slate-400" />
                            </div>
                            <p className="mt-3 text-sm font-bold text-slate-700">Koi category nahi mili</p>
                            <button
                                type="button"
                                onClick={() => setModalData('new')}
                                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#0b2a5b] px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-900 active:scale-95"
                            >
                                <Plus size={14} /> Category add karo
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 md:hidden">
                {loading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />)}

                {!loading &&
                    list.map((c) => (
                        <div
                            key={c._id}
                            className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition hover:border-blue-200 hover:shadow-md"
                        >
                            <button type="button" onClick={() => setModalData(c)} className="flex min-w-0 items-center gap-3 text-left">
                                <CategoryIcon c={c} size={56} />
                                <span className="min-w-0">
                                    <span className="block truncate text-sm font-extrabold text-slate-900">{c.name}</span>
                                    <span className="mt-0.5 block text-xs text-slate-500">{c.productCount || 0} products</span>
                                    {!c.image && <span className="text-[11px] font-bold text-amber-600">Image add karo</span>}
                                </span>
                            </button>
                            <RowMenu c={c} onEdit={setModalData} onDelete={del} />
                        </div>
                    ))}

                {!loading && list.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center">
                        <FolderOpen className="mx-auto h-9 w-9 text-slate-300" />
                        <p className="mt-2 text-sm font-bold text-slate-700">Koi category nahi mili</p>
                    </div>
                )}
            </div>

            {modalData && <CategoryModal initial={modalData === 'new' ? null : modalData} onClose={closeModal} onSaved={load} />}
        </div>
    );
}