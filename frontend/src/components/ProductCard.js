


'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Heart, Star, Minus, Plus } from 'lucide-react';
import { inr } from '@/lib/api';
import { cld } from '@/lib/img';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

const AUTOPLAY_MS = 2200;
const PAUSE_AFTER_MANUAL_MS = 5000;
const DRAG_THRESHOLD_PX = 6;
const PLACEHOLDER = 'https://placehold.co/600x600?text=Toy';

export function Stars({ value = 0, count, size = 13, showValue = true }) {
    const v = Math.min(5, Math.max(0, Number(value) || 0));

    // A rating of 0 means the admin has not set a rating yet.
    if (v <= 0) return <span className="text-xs text-slate-400">No ratings yet</span>;

    return (
        <div className="flex items-center gap-1.5" aria-label={`Rated ${v.toFixed(1)} out of 5`}>
            <div className="relative inline-flex">
                {/* Grey stars underneath */}
                <div className="flex text-slate-300">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} size={size} className="shrink-0 fill-current" />
                    ))}
                </div>
                {/* Amber stars cut to the exact rating, for example 4.3 out of 5 */}
                <div className="absolute inset-y-0 left-0 flex overflow-hidden text-amber-400" style={{ width: `${(v / 5) * 100}%` }}>
                    {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} size={size} className="shrink-0 fill-current" />
                    ))}
                </div>
            </div>
            {showValue && <span className="text-xs font-semibold text-slate-700">{v.toFixed(1)}</span>}
            {count > 0 && <span className="text-xs text-slate-500">({count})</span>}
        </div>
    );
}

// True only on devices with a real mouse or trackpad.
function useCanHover() {
    const [canHover, setCanHover] = useState(false);

    useEffect(() => {
        const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
        const update = () => setCanHover(mq.matches);
        update();
        mq.addEventListener?.('change', update);
        return () => mq.removeEventListener?.('change', update);
    }, []);

    return canHover;
}

export default function ProductCard({ p }) {
    const router = useRouter();
    const { add, setQty, remove, qtyOf } = useCart();
    const { user, loading: authLoading, isWished, toggleWish } = useAuth();

    const wished = isWished(p._id);
    const out = p.stock < 1;
    const qty = qtyOf(p._id);
    const canHover = useCanHover();

    const productHref = `/products/${p._id}`;
    const loginHref = `/login?next=${encodeURIComponent(productHref)}`;

    // A guest is not logged in. While auth is still loading we do not treat anyone as a guest.
    const isGuest = !authLoading && !user;

    // Guest: go to the login page. After login the user comes back to this product.
    const goLogin = () => router.push(loginHref);

    // Logged-in users pass. Guests are sent to the login page. While auth is loading, nothing runs.
    const gate = () => {
        if (authLoading) return false;
        if (!user) {
            goLogin();
            return false;
        }
        return true;
    };

    const discountPct =
        p.discount > 0
            ? Math.round(p.discount)
            : p.mrp > p.price
                ? Math.round(((p.mrp - p.price) / p.mrp) * 100)
                : 0;

    const imgs = useMemo(() => {
        const list = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
        return list.length > 0 ? list : [null];
    }, [p.images]);

    const n = imgs.length;
    const multi = n > 1;

    const trackRef = useRef(null);
    const idxRef = useRef(0);
    const programmaticRef = useRef(null);
    const programmaticTimer = useRef(null);
    const pausedUntil = useRef(0);
    const preloaded = useRef(false);
    const drag = useRef({ down: false, moved: false, startX: 0, startLeft: 0 });

    const [activeIdx, setActiveIdx] = useState(0);
    const [hovered, setHovered] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [failed, setFailed] = useState({});

    useEffect(() => () => clearTimeout(programmaticTimer.current), []);

    const setIndex = useCallback((i) => {
        if (i !== idxRef.current) {
            idxRef.current = i;
            setActiveIdx(i);
        }
    }, []);

    // Width of one slide. It always equals the visible width of the track.
    const slideWidth = () => {
        const el = trackRef.current;
        return el ? el.clientWidth : 0;
    };

    const goTo = useCallback(
        (i, { pause = false } = {}) => {
            const el = trackRef.current;
            const w = slideWidth();
            if (!el || !w) return;

            const target = ((i % n) + n) % n;
            if (pause) pausedUntil.current = Date.now() + PAUSE_AFTER_MANUAL_MS;

            setIndex(target);
            programmaticRef.current = target;
            clearTimeout(programmaticTimer.current);
            programmaticTimer.current = setTimeout(() => {
                programmaticRef.current = null;
            }, 800);

            el.scrollTo({ left: target * w, behavior: 'smooth' });
        },
        [n, setIndex]
    );

    const handleScroll = useCallback(() => {
        const el = trackRef.current;
        const w = slideWidth();
        if (!el || !w) return;

        if (programmaticRef.current !== null) {
            if (Math.abs(el.scrollLeft - programmaticRef.current * w) > 2) return;
            programmaticRef.current = null;
            clearTimeout(programmaticTimer.current);
        }

        setIndex(Math.min(n - 1, Math.max(0, Math.round(el.scrollLeft / w))));
    }, [n, setIndex]);

    // When the card resizes, keep showing the same image at the new width.
    useEffect(() => {
        const el = trackRef.current;
        if (!el || typeof ResizeObserver === 'undefined') return undefined;
        const ro = new ResizeObserver(() => {
            el.scrollLeft = idxRef.current * el.clientWidth;
        });
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    useEffect(() => {
        idxRef.current = 0;
        setActiveIdx(0);
        if (trackRef.current) trackRef.current.scrollLeft = 0;
    }, [n]);

    useEffect(() => {
        if (!canHover || !hovered || !multi || dragging) return undefined;
        const timer = setInterval(() => {
            if (Date.now() < pausedUntil.current) return;
            goTo(idxRef.current + 1);
        }, AUTOPLAY_MS);
        return () => clearInterval(timer);
    }, [canHover, hovered, multi, dragging, goTo]);

    useEffect(() => {
        if (!hovered || preloaded.current) return;
        preloaded.current = true;
        imgs.forEach((src) => {
            if (!src) return;
            const img = new Image();
            img.src = cld(src, 450);
        });
    }, [hovered, imgs]);

    const handleMouseEnter = () => setHovered(true);

    const handleMouseLeave = () => {
        setHovered(false);
        if (canHover && !drag.current.down && idxRef.current !== 0) goTo(0);
    };

    // Desktop mouse drag. Touch input is ignored here, because the browser already scrolls it natively.
    const onPointerDown = (e) => {
        if (!multi || e.pointerType !== 'mouse' || e.button !== 0) return;
        const el = trackRef.current;
        if (!el) return;
        drag.current = { down: true, moved: false, startX: e.clientX, startLeft: el.scrollLeft };
    };

    const onPointerMove = (e) => {
        const d = drag.current;
        const el = trackRef.current;
        if (!d.down || !el) return;

        const dx = e.clientX - d.startX;
        if (!d.moved) {
            if (Math.abs(dx) < DRAG_THRESHOLD_PX) return;
            d.moved = true;
            setDragging(true);
            programmaticRef.current = null;
            el.style.scrollSnapType = 'none';
            el.style.scrollBehavior = 'auto';
            try {
                el.setPointerCapture(e.pointerId);
            } catch {
                // Pointer capture is not critical.
            }
        }
        el.scrollLeft = d.startLeft - dx;
    };

    const endDrag = () => {
        const d = drag.current;
        const el = trackRef.current;
        if (!d.down) return;
        d.down = false;
        if (!d.moved || !el) return;

        setDragging(false);
        el.style.scrollSnapType = '';
        el.style.scrollBehavior = '';

        const w = el.clientWidth || 1;
        const target = Math.min(n - 1, Math.max(0, Math.round(el.scrollLeft / w)));
        goTo(target, { pause: true });
    };

    // Card-level guard. It runs in the capture phase, so it sees every click inside the card.
    const onCardClickCapture = (e) => {
        // A finished drag must not open the product page.
        if (drag.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            drag.current.moved = false;
            return;
        }

        // Guest: any click on this card (image, title, ADD, wishlist, quantity, dots) goes to the login page.
        if (isGuest) {
            e.preventDefault();
            e.stopPropagation();
            goLogin();
        }
    };

    const preventNativeDrag = (e) => e.preventDefault();

    const handleDot = (e, i) => {
        e.preventDefault();
        e.stopPropagation();
        goTo(i, { pause: true });
    };

    const handleAdd = (e) => {
        e?.preventDefault?.();
        e?.stopPropagation?.();
        if (!gate()) return;
        add(p);
    };

    const inc = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!gate()) return;
        if (qty >= p.stock) {
            return toast.error(`Only ${p.stock} item${p.stock > 1 ? 's' : ''} available.`);
        }
        add(p, 1, true);
    };

    const dec = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!gate()) return;
        qty > 1 ? setQty(p._id, qty - 1) : remove(p._id);
    };

    const handleWish = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!gate()) return;
        toggleWish(p._id);
    };

    const badgeLabel = p.ageGroup || p.category?.name || 'Classic Toy';
    const metaLabel = p.unit || (p.ageGroup && p.category?.name ? p.category.name : '');
    const showLowStock = !out && p.stock > 0 && p.stock <= 5;

    return (
        <article
            onClickCapture={onCardClickCapture}
            className="group relative flex h-full min-w-0 flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_10px_24px_-6px_rgba(15,23,42,0.1)] sm:p-3"
        >
            <div>
                {/* Image frame: overflow-hidden stops neighbouring slides from showing */}
                <div
                    className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-50"
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                >
                    {/* Track: fills the frame exactly. Each slide is exactly the frame's width. */}
                    <div
                        ref={trackRef}
                        onScroll={handleScroll}
                        onPointerDown={onPointerDown}
                        onPointerMove={onPointerMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                        onPointerLeave={endDrag}
                        onDragStart={preventNativeDrag}
                        role="region"
                        aria-roledescription="carousel"
                        aria-label={`${p.name} images`}
                        className={`absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${multi && canHover ? 'cursor-grab select-none active:cursor-grabbing' : ''
                            }`}
                    >
                        {imgs.map((rawSrc, idx) => {
                            const isActive = idx === activeIdx;
                            return (
                                <Link
                                    key={`${idx}-${rawSrc || 'fallback'}`}
                                    href={productHref}
                                    aria-label={`${p.name}, image ${idx + 1} of ${n}`}
                                    draggable={false}
                                    style={{ width: '100%', minWidth: '100%', maxWidth: '100%', flex: '0 0 100%' }}
                                    className="relative block h-full snap-start overflow-hidden p-2"
                                >
                                    <div className="flex h-full w-full items-center justify-center overflow-hidden">
                                        <img
                                            src={failed[idx] ? PLACEHOLDER : cld(rawSrc, 450)}
                                            alt={`${p.name} image ${idx + 1}`}
                                            loading={idx === 0 ? 'eager' : 'lazy'}
                                            decoding="async"
                                            draggable={false}
                                            onError={() => setFailed((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }))}
                                            className={`pointer-events-none max-h-full max-w-full select-none object-contain transition-transform duration-500 ease-out ${hovered && canHover && isActive ? 'scale-[1.03]' : 'scale-100'
                                                } ${out ? 'opacity-55 grayscale' : ''}`}
                                        />
                                    </div>
                                </Link>
                            );
                        })}
                    </div>

                    {/* Discount badge */}
                    {!out && discountPct > 0 && (
                        <span className="pointer-events-none absolute left-2 top-0 z-20 rounded-b-md bg-blue-600 px-1.5 py-1 text-center text-[10px] font-extrabold leading-[1.1] tracking-tight text-white shadow-xs">
                            {discountPct}%
                            <span className="block text-[9px] font-bold">OFF</span>
                        </span>
                    )}

                    {/* Sold out badge */}
                    {out && (
                        <span className="pointer-events-none absolute left-2 top-2 z-20 rounded-md bg-slate-800/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                            Sold Out
                        </span>
                    )}

                    {/* Wishlist */}
                    <button
                        type="button"
                        onClick={handleWish}
                        aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
                        className="absolute right-2 top-2 z-30 grid h-7 w-7 place-items-center rounded-full bg-white/95 shadow-xs ring-1 ring-slate-200/80 transition-all duration-200 hover:scale-105 hover:bg-rose-50 active:scale-95"
                    >
                        <Heart
                            size={13}
                            className={`transition-colors duration-200 ${wished ? 'fill-rose-500 text-rose-500' : 'text-slate-400 hover:text-rose-500'}`}
                        />
                    </button>

                    {/* Dots only: the wrapper ignores pointer events, so the image stays draggable everywhere else */}
                    {multi && (
                        <div className="pointer-events-none absolute inset-x-0 bottom-1.5 z-20 flex justify-center">
                            <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-white/85 px-1.5 py-1 shadow-xs ring-1 ring-slate-200/70 backdrop-blur-sm">
                                {imgs.map((_, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        onClick={(e) => handleDot(e, i)}
                                        aria-label={`Show image ${i + 1}`}
                                        aria-current={i === activeIdx}
                                        className={`h-1.5 rounded-full transition-all duration-300 ease-out ${i === activeIdx ? 'w-4 bg-blue-600' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                                            }`}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Category pill and rating */}
                <div className="mt-2 flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700 ring-1 ring-blue-200/70">
                        {badgeLabel}
                    </span>
                    {p.rating > 0 && <Stars value={p.rating} count={p.numReviews} />}
                </div>

                {/* Title */}
                <Link
                    href={productHref}
                    className="mt-1 line-clamp-2 text-[13px] font-semibold leading-[1.35] text-slate-900 transition-colors duration-200 hover:text-blue-700 sm:text-sm"
                >
                    {p.name}
                </Link>

                {/* Unit or category, and low stock warning */}
                {(metaLabel || showLowStock) && (
                    <div className="mt-1 flex items-center justify-between gap-1 text-xs text-slate-500">
                        {metaLabel && <span className="truncate">{metaLabel}</span>}
                        {showLowStock && <span className="ml-auto shrink-0 text-[10px] font-semibold text-rose-600">Only {p.stock} left</span>}
                    </div>
                )}
            </div>

            {/* Price and cart controls */}
            <div className="mt-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0 leading-tight">
                    <div className="text-sm font-extrabold text-slate-900 sm:text-[15px]">{inr(p.price)}</div>
                    {p.mrp > p.price && <div className="text-[11px] font-medium text-slate-400 line-through">{inr(p.mrp)}</div>}
                </div>

                {out ? (
                    <button
                        type="button"
                        disabled
                        className="h-8 shrink-0 cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-400"
                    >
                        OUT
                    </button>
                ) : qty > 0 ? (
                    <div
                        role="group"
                        aria-label="Quantity controls"
                        className="flex h-8 shrink-0 items-center overflow-hidden rounded-lg bg-blue-600 text-white shadow-xs transition-all duration-200"
                    >
                        <button
                            type="button"
                            onClick={dec}
                            aria-label="Decrease quantity"
                            className="grid h-full w-7 place-items-center transition-colors duration-150 hover:bg-blue-700 active:scale-95"
                        >
                            <Minus size={13} strokeWidth={2.6} />
                        </button>

                        <span className="min-w-[1.5rem] px-1 text-center text-xs font-extrabold tabular-nums" aria-live="polite">
                            {qty}
                        </span>

                        <button
                            type="button"
                            onClick={inc}
                            disabled={qty >= p.stock}
                            aria-label="Increase quantity"
                            className="grid h-full w-7 place-items-center transition-colors duration-150 hover:bg-blue-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                            <Plus size={13} strokeWidth={2.6} />
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={handleAdd}
                        className="h-8 shrink-0 rounded-lg border border-blue-600 bg-white px-4 text-xs font-extrabold uppercase tracking-wide text-blue-600 transition-all duration-200 hover:bg-blue-600 hover:text-white active:scale-95"
                    >
                        ADD
                    </button>
                )}
            </div>
        </article>
    );
}










// 'use client';
// import { useEffect, useMemo, useRef, useState } from 'react';
// import Link from 'next/link';
// import toast from 'react-hot-toast';
// import { Heart, Star, Minus, Plus, Eye } from 'lucide-react';
// import { inr } from '@/lib/api';
// import { cld } from '@/lib/img';
// import { useCart } from '@/context/CartContext';
// import { useAuth } from '@/context/AuthContext';



// export function Stars({ value = 0, count, size = 13, showValue = true }) {
//     const v = Math.min(5, Math.max(0, Number(value) || 0));

//     // A rating of 0 means the admin has not set a rating yet.
//     if (v <= 0) return <span className="text-xs text-slate-400">No ratings yet</span>;

//     return (
//         <div className="flex items-center gap-1.5" aria-label={`Rated ${v.toFixed(1)} out of 5`}>
//             <div className="relative inline-flex">
//                 {/* Grey stars underneath */}
//                 <div className="flex text-slate-300">
//                     {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} className="shrink-0 fill-current" />)}
//                 </div>
//                 {/* Amber stars on top, cut to the exact rating (for example 4.3 out of 5) */}
//                 <div className="absolute inset-y-0 left-0 flex overflow-hidden text-amber-400" style={{ width: `${(v / 5) * 100}%` }}>
//                     {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} className="shrink-0 fill-current" />)}
//                 </div>
//             </div>
//             {showValue && <span className="text-xs font-semibold text-slate-700">{v.toFixed(1)}</span>}
//             {count > 0 && <span className="text-xs text-slate-500">({count})</span>}
//         </div>
//     );
// }

// export default function ProductCard({ p }) {
//     const { add, setQty, remove, qtyOf } = useCart();
//     const { isWished, toggleWish } = useAuth();

//     const wished = isWished(p._id);
//     const out = p.stock < 1;
//     const qty = qtyOf(p._id);

//     const discountPct =
//         p.discount > 0
//             ? Math.round(p.discount)
//             : p.mrp > p.price
//                 ? Math.round(((p.mrp - p.price) / p.mrp) * 100)
//                 : 0;

//     const imgs = useMemo(() => {
//         const list = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
//         return list.length > 0 ? list : [null];
//     }, [p.images]);

//     const [activeIdx, setActiveIdx] = useState(0);
//     const [hovered, setHovered] = useState(false);
//     const [failedMap, setFailedMap] = useState({});
//     const touchStartX = useRef(null);

//     useEffect(() => {
//         if (!hovered || imgs.length <= 1) {
//             setActiveIdx(0);
//             return;
//         }

//         setActiveIdx(1);

//         const timer = setInterval(() => {
//             setActiveIdx((prev) => (prev + 1) % imgs.length);
//         }, 1400);

//         return () => clearInterval(timer);
//     }, [hovered, imgs.length]);

//     const inc = (e) => {
//         e.preventDefault();
//         e.stopPropagation();
//         if (qty >= p.stock) {
//             return toast.error(`Only ${p.stock} item${p.stock > 1 ? 's' : ''} available.`);
//         }
//         add(p, 1, true);
//     };

//     const dec = (e) => {
//         e.preventDefault();
//         e.stopPropagation();
//         qty > 1 ? setQty(p._id, qty - 1) : remove(p._id);
//     };

//     const handleWish = (e) => {
//         e.preventDefault();
//         e.stopPropagation();
//         toggleWish(p._id);
//     };

//     const handleImgError = (idx) => {
//         setFailedMap((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
//     };

//     const handleTouchStart = (e) => {
//         if (e.touches?.length) {
//             touchStartX.current = e.touches[0].clientX;
//         }
//     };

//     const handleTouchEnd = (e) => {
//         if (touchStartX.current == null || imgs.length <= 1) return;
//         const endX = e.changedTouches?.[0]?.clientX;
//         if (typeof endX !== 'number') return;

//         const diff = endX - touchStartX.current;
//         touchStartX.current = null;

//         if (Math.abs(diff) > 30) {
//             setActiveIdx((prev) =>
//                 diff < 0 ? (prev + 1) % imgs.length : (prev - 1 + imgs.length) % imgs.length
//             );
//         }
//     };

//     // Show age group only once (in the top pill), and keep subtitle strictly for unit/category without repeating ageGroup
//     const badgeLabel = p.ageGroup || p.category?.name || 'Classic Toy';
//     const metaLabel =
//         p.unit || (p.ageGroup && p.category?.name ? p.category.name : '');
//     const showLowStock = !out && p.stock > 0 && p.stock <= 5;

//     return (
//         <article
//             onMouseEnter={() => setHovered(true)}
//             onMouseLeave={() => setHovered(false)}
//             className="group relative flex h-full min-w-0 flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_10px_24px_-6px_rgba(15,23,42,0.1)] sm:p-3"
//         >
//             <div>
//                 {/* Image container with top-left discount tag & top-right wishlist */}
//                 <div
//                     onTouchStart={handleTouchStart}
//                     onTouchEnd={handleTouchEnd}
//                     className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-50"
//                 >
//                     {!out && discountPct > 0 && (
//                         <span className="pointer-events-none absolute left-2 top-0 z-20 rounded-b-md bg-blue-600 px-1.5 py-1 text-center text-[10px] font-extrabold leading-[1.1] tracking-tight text-white shadow-xs">
//                             {discountPct}%
//                             <span className="block text-[9px] font-bold">OFF</span>
//                         </span>
//                     )}

//                     {out && (
//                         <span className="pointer-events-none absolute left-2 top-2 z-20 rounded-md bg-slate-800/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
//                             Sold Out
//                         </span>
//                     )}

//                     <button
//                         type="button"
//                         onClick={handleWish}
//                         aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
//                         className="absolute right-2 top-2 z-20 grid h-7 w-7 place-items-center rounded-full bg-white/95 shadow-xs ring-1 ring-slate-200/80 transition-all duration-200 hover:scale-105 hover:bg-rose-50 active:scale-95"
//                     >
//                         <Heart
//                             size={13}
//                             className={`transition-colors duration-200 ${wished ? 'fill-rose-500 text-rose-500' : 'text-slate-400 hover:text-rose-500'}`}
//                         />
//                     </button>

//                     <Link
//                         href={`/products/${p._id}`}
//                         className="relative block h-full w-full p-2"
//                     >
//                         {imgs.map((rawSrc, idx) => {
//                             const isCurrent = idx === activeIdx;
//                             const src = failedMap[idx]
//                                 ? 'https://placehold.co/600x600?text=Toy'
//                                 : cld(rawSrc, 450);

//                             return (
//                                 <img
//                                     key={`${rawSrc || 'fallback'}-${idx}`}
//                                     src={src}
//                                     alt={`${p.name} view ${idx + 1}`}
//                                     loading={idx === 0 ? 'lazy' : 'eager'}
//                                     onError={() => handleImgError(idx)}
//                                     className={`absolute inset-0 h-full w-full object-contain p-2 transition-all duration-700 ease-in-out will-change-[opacity,transform] ${isCurrent
//                                         ? hovered
//                                             ? 'scale-[1.04] opacity-100'
//                                             : 'scale-100 opacity-100'
//                                         : 'pointer-events-none scale-[0.98] opacity-0'
//                                         } ${out ? 'opacity-55 grayscale' : ''}`}
//                                 />
//                             );
//                         })}

//                         {imgs.length <= 1 && (
//                             <div className="pointer-events-none absolute inset-x-2 bottom-1.5 hidden translate-y-1 opacity-0 transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100 sm:flex sm:justify-center">
//                                 <span className="flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-slate-700 shadow-xs ring-1 ring-slate-200/70">
//                                     <Eye size={10} className="text-blue-600" /> Quick View
//                                 </span>
//                             </div>
//                         )}
//                     </Link>
//                 </div>

//                 {/* Single age/category pill + Rating */}
//                 <div className="mt-2 flex items-center justify-between gap-1.5">
//                     <span className="inline-flex items-center rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700 ring-1 ring-blue-200/70">
//                         {badgeLabel}
//                     </span>
//                     {p.rating > 0 && <Stars value={p.rating} count={p.numReviews} />}
//                 </div>

//                 {/* Product title without forced blank gap */}
//                 <Link
//                     href={`/products/${p._id}`}
//                     className="mt-1 line-clamp-2 text-[13px] font-semibold leading-[1.35] text-slate-900 transition-colors duration-200 hover:text-blue-700 sm:text-sm"
//                 >
//                     {p.name}
//                 </Link>

//                 {/* Optional unit/category & low-stock row (no duplicate ageGroup) */}
//                 {(metaLabel || showLowStock) && (
//                     <div className="mt-1 flex items-center justify-between gap-1 text-xs text-slate-500">
//                         {metaLabel && <span className="truncate">{metaLabel}</span>}
//                         {showLowStock && (
//                             <span className="ml-auto shrink-0 text-[10px] font-semibold text-rose-600">
//                                 Only {p.stock} left
//                             </span>
//                         )}
//                     </div>
//                 )}
//             </div>

//             {/* Bottom Price + Blue ADD / Active Stepper Row */}
//             <div className="mt-2.5 flex items-center justify-between gap-2">
//                 <div className="min-w-0 leading-tight">
//                     <div className="text-sm font-extrabold text-slate-900 sm:text-[15px]">
//                         {inr(p.price)}
//                     </div>
//                     {p.mrp > p.price && (
//                         <div className="text-[11px] font-medium text-slate-400 line-through">
//                             {inr(p.mrp)}
//                         </div>
//                     )}
//                 </div>

//                 {out ? (
//                     <button
//                         type="button"
//                         disabled
//                         className="h-8 shrink-0 cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-400"
//                     >
//                         OUT
//                     </button>
//                 ) : qty > 0 ? (
//                     /* Active Blue Quantity Stepper (- qty +) */
//                     <div
//                         role="group"
//                         aria-label="Quantity controls"
//                         className="flex h-8 shrink-0 items-center overflow-hidden rounded-lg bg-blue-600 text-white shadow-xs transition-all duration-200"
//                     >
//                         <button
//                             type="button"
//                             onClick={dec}
//                             aria-label="Decrease quantity"
//                             className="grid h-full w-7 place-items-center transition-colors duration-150 hover:bg-blue-700 active:scale-95"
//                         >
//                             <Minus size={13} strokeWidth={2.6} />
//                         </button>

//                         <span
//                             className="min-w-[1.5rem] px-1 text-center text-xs font-extrabold tabular-nums"
//                             aria-live="polite"
//                         >
//                             {qty}
//                         </span>

//                         <button
//                             type="button"
//                             onClick={inc}
//                             disabled={qty >= p.stock}
//                             aria-label="Increase quantity"
//                             className="grid h-full w-7 place-items-center transition-colors duration-150 hover:bg-blue-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
//                         >
//                             <Plus size={13} strokeWidth={2.6} />
//                         </button>
//                     </div>
//                 ) : (
//                     /* Default Blue ADD button */
//                     <button
//                         type="button"
//                         onClick={() => add(p)}
//                         className="h-8 shrink-0 rounded-lg border border-blue-600 bg-white px-4 text-xs font-extrabold uppercase tracking-wide text-blue-600 transition-all duration-200 hover:bg-blue-600 hover:text-white active:scale-95"
//                     >
//                         ADD
//                     </button>
//                 )}
//             </div>
//         </article>
//     );
// }

