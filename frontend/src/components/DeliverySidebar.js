'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
    Inbox,
    Clock,
    CheckCircle2,
    User,
    Wallet,
    PanelLeftClose,
    PanelLeftOpen,
    Radio,
    Bike,
    Menu,
    X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const QUEUES = [
    { key: 'new', label: 'New', desc: 'Pending assignments', icon: Inbox },
    { key: 'active', label: 'Active', desc: 'In progress deliveries', icon: Clock },
    { key: 'completed', label: 'Completed', desc: 'Delivered & closed', icon: CheckCircle2 },
];

const PARTNER = [
    { href: '/delivery/earnings', label: 'Earnings', desc: 'Payouts & daily summary', icon: Wallet },
    { href: '/delivery/profile', label: 'Profile', desc: 'Rider & vehicle info', icon: User },
];

export default function DeliverySidebar() {
    const { user } = useAuth();
    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();

    const [collapsed, setCollapsed] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [counts, setCounts] = useState({ new: 0, active: 0, completed: 0 });

    const activeTab = searchParams?.get('tab') || 'new';
    const onOrdersPage = pathname === '/delivery';

    const loadCounts = useCallback(async () => {
        try {
            const res = await api('/delivery/orders');
            setCounts({
                new: res?.new?.length || 0,
                active: res?.active?.length || 0,
                completed: res?.completed?.length || 0,
            });
        } catch {
            // Keep the last known counts
        }
    }, []);

    useEffect(() => {
        loadCounts();
        const t = setInterval(loadCounts, 15000);
        const onActivity = () => loadCounts();
        window.addEventListener('bt:delivery-activity', onActivity);
        return () => {
            clearInterval(t);
            window.removeEventListener('bt:delivery-activity', onActivity);
        };
    }, [loadCounts]);

    // Close the mobile drawer on navigation.
    useEffect(() => {
        setDrawerOpen(false);
    }, [pathname, activeTab]);

    // Lock the page scroll while the mobile drawer is open, and close it with Escape.
    useEffect(() => {
        if (!drawerOpen) return;
        const onKey = (e) => e.key === 'Escape' && setDrawerOpen(false);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prev;
            window.removeEventListener('keydown', onKey);
        };
    }, [drawerOpen]);

    const goQueue = (key) => {
        setDrawerOpen(false);
        if (onOrdersPage) {
            const p = new URLSearchParams(searchParams?.toString() || '');
            if (key === 'new') p.delete('tab');
            else p.set('tab', key);
            const qs = p.toString();
            router.replace(qs ? `/delivery?${qs}` : '/delivery', { scroll: false });
        } else {
            router.push(key === 'new' ? '/delivery' : `/delivery?tab=${key}`);
        }
    };

    const liveNow = counts.active > 0;
    const total = counts.new + counts.active + counts.completed;
    const initial = (user?.name || 'D')[0].toUpperCase();

    const isQueueActive = (key) => onOrdersPage && activeTab === key;
    const isPathActive = (href) => pathname === href || pathname?.startsWith(`${href}/`);

    return (
        <>
            {/* DESKTOP SIDEBAR */}
            <aside
                className={`hidden shrink-0 border-r border-slate-200/90 bg-white transition-[width] duration-300 ease-in-out md:sticky md:top-0 md:flex md:h-screen md:flex-col md:justify-between md:p-3.5 ${collapsed ? 'md:w-[76px]' : 'md:w-[260px]'
                    }`}
            >
                <div className="space-y-5">
                    <div className={`flex items-center ${collapsed ? 'flex-col gap-2' : 'justify-between px-1'}`}>
                        <div className={`flex min-w-0 items-center ${collapsed ? 'justify-center' : 'gap-2.5'}`}>
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-2xs">
                                <Bike size={18} />
                            </span>
                            {!collapsed && (
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-black tracking-tight text-slate-900">BALOTHIA</p>
                                    <p className="truncate text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Delivery Panel</p>
                                </div>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => setCollapsed((c) => !c)}
                            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50/70 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95"
                        >
                            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
                        </button>
                    </div>

                    <div>
                        {!collapsed && (
                            <p className="mb-2 px-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Order Queues</p>
                        )}
                        <nav aria-label="Order queues" className="flex flex-col gap-1.5">
                            {QUEUES.map(({ key, label, desc, icon: Icon }) => {
                                const on = isQueueActive(key);
                                const count = counts[key] || 0;
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => goQueue(key)}
                                        title={collapsed ? `${label} (${count})` : undefined}
                                        className={`group relative flex w-full items-center rounded-xl transition-all duration-150 active:scale-[0.99] ${collapsed ? 'justify-center px-2 py-3' : 'justify-between px-3.5 py-2.5 text-left'
                                            } ${on ? 'bg-[#0b2a5b] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'}`}
                                    >
                                        <span className="flex min-w-0 items-center gap-3">
                                            <Icon size={18} className={`shrink-0 ${on ? 'text-blue-200' : 'text-slate-400 group-hover:text-slate-700'}`} />
                                            {!collapsed && (
                                                <span className="truncate">
                                                    <span className="block text-sm font-bold leading-tight">{label}</span>
                                                    <span className={`block text-[11px] ${on ? 'text-blue-200/90' : 'text-slate-400'}`}>{desc}</span>
                                                </span>
                                            )}
                                        </span>
                                        {!collapsed ? (
                                            <span
                                                className={`ml-2 inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-xs font-extrabold tabular-nums ${on ? 'bg-white/15 text-white' : count > 0 ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-500'
                                                    }`}
                                            >
                                                {count}
                                            </span>
                                        ) : (
                                            count > 0 && <span className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ${on ? 'bg-amber-300' : 'bg-blue-600'}`} />
                                        )}
                                    </button>
                                );
                            })}
                        </nav>
                    </div>

                    <div>
                        {!collapsed && (
                            <p className="mb-2 px-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Partner Menu</p>
                        )}
                        <div className="space-y-1.5">
                            {PARTNER.map(({ href, label, icon: Icon }) => {
                                const on = isPathActive(href);
                                return (
                                    <Link
                                        key={href}
                                        href={href}
                                        title={collapsed ? label : undefined}
                                        className={`group flex items-center rounded-xl transition-all duration-150 active:scale-[0.99] ${collapsed ? 'justify-center px-2 py-3' : 'gap-3 px-3.5 py-2.5'
                                            } ${on ? 'bg-[#0b2a5b] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'}`}
                                    >
                                        <Icon size={18} className={on ? 'text-blue-200' : 'text-slate-400 group-hover:text-slate-700'} />
                                        {!collapsed && <span className="text-sm font-bold">{label}</span>}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="mt-6 space-y-2 border-t border-slate-100 pt-3">
                    <div
                        title={liveNow ? 'Live GPS broadcasting' : 'GPS standby'}
                        className={`flex items-center rounded-xl ${liveNow ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100/80 text-slate-500'} ${collapsed ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2'
                            }`}
                    >
                        <Radio size={15} className={`shrink-0 ${liveNow ? 'animate-pulse text-emerald-600' : 'text-slate-400'}`} />
                        {!collapsed && <span className="truncate text-xs font-bold">{liveNow ? 'GPS Broadcast Live' : 'GPS Standby'}</span>}
                    </div>

                    <div className={`flex items-center rounded-xl border border-slate-200/80 bg-slate-50/70 ${collapsed ? 'justify-center p-2' : 'gap-2.5 px-3 py-2'}`}>
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-600 text-xs font-extrabold text-white">{initial}</span>
                        {!collapsed && (
                            <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-slate-800">{user?.name || 'Delivery Partner'}</p>
                                <p className="truncate text-[11px] font-medium text-emerald-600">Active Rider</p>
                            </div>
                        )}
                    </div>
                </div>
            </aside>

            {/* MOBILE TOP BAR + DRAWER */}
            <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/90 bg-white px-3.5 py-2.5 md:hidden">
                <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-600 text-white">
                        <Bike size={17} />
                    </span>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-black tracking-tight text-slate-900">BALOTHIA</p>
                        <p className="truncate text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                            {liveNow ? 'GPS live' : 'Delivery Panel'}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setDrawerOpen((v) => !v)}
                    aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={drawerOpen}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 text-slate-700 transition hover:bg-slate-100 active:scale-95"
                >
                    {drawerOpen ? <X size={18} /> : <Menu size={18} />}
                </button>
            </div>

            <div
                className={`fixed inset-0 z-50 md:hidden transition-opacity duration-200 ${drawerOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}
                aria-hidden={!drawerOpen}
            >
                <button
                    type="button"
                    aria-label="Close menu backdrop"
                    onClick={() => setDrawerOpen(false)}
                    className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
                />
                <div
                    className={`relative z-10 flex h-full w-[84vw] max-w-xs flex-col justify-between bg-white p-4 shadow-2xl transition-transform duration-300 ease-out ${drawerOpen ? 'translate-x-0' : '-translate-x-full'}`}
                >
                    <div className="space-y-4 overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-600 text-xs font-extrabold text-white">{initial}</span>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-black text-slate-900">{user?.name || 'Delivery Partner'}</p>
                                    <p className="truncate text-[11px] font-semibold text-emerald-600">Active Rider</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDrawerOpen(false)}
                                aria-label="Close"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-2.5">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total orders</p>
                                <p className="mt-0.5 text-lg font-black tabular-nums text-slate-900">{total}</p>
                            </div>
                            <div className={`rounded-xl border p-2.5 ${liveNow ? 'border-emerald-200/80 bg-emerald-50/80 text-emerald-800' : 'border-slate-200/80 bg-slate-50 text-slate-600'}`}>
                                <p className="text-[10px] font-bold uppercase tracking-wider opacity-75">Live GPS</p>
                                <p className="mt-1 flex items-center gap-1.5 text-xs font-extrabold">
                                    <Radio size={13} className={liveNow ? 'animate-pulse text-emerald-600' : 'text-slate-400'} />
                                    {liveNow ? 'Broadcast live' : 'Standby'}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Order Queues</p>
                            {QUEUES.map(({ key, label, desc, icon: Icon }) => {
                                const on = isQueueActive(key);
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => goQueue(key)}
                                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${on ? 'bg-[#0b2a5b] text-white' : 'bg-slate-50/80 text-slate-800 hover:bg-slate-100'}`}
                                    >
                                        <span className="flex min-w-0 items-center gap-2.5">
                                            <Icon size={16} className={on ? 'text-blue-200' : 'text-blue-600'} />
                                            <span className="truncate">
                                                <span className="block text-xs font-bold">{label}</span>
                                                <span className={`block text-[10px] ${on ? 'text-blue-200/85' : 'text-slate-500'}`}>{desc}</span>
                                            </span>
                                        </span>
                                        <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-extrabold tabular-nums ${on ? 'bg-white/15 text-white' : 'bg-white text-slate-800'}`}>
                                            {counts[key] || 0}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="space-y-1.5">
                            <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Partner Menu</p>
                            {PARTNER.map(({ href, label, desc, icon: Icon }) => {
                                const on = isPathActive(href);
                                return (
                                    <Link
                                        key={href}
                                        href={href}
                                        onClick={() => setDrawerOpen(false)}
                                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 transition ${on ? 'bg-[#0b2a5b] text-white' : 'bg-slate-50/80 text-slate-800 hover:bg-slate-100'}`}
                                    >
                                        <Icon size={16} className={on ? 'text-blue-200' : 'text-slate-600'} />
                                        <span className="min-w-0">
                                            <span className="block text-xs font-bold">{label}</span>
                                            <span className={`block text-[10px] ${on ? 'text-blue-200/85' : 'text-slate-500'}`}>{desc}</span>
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                    <p className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-[11px] text-slate-600">
                        Auto-refreshes every <span className="font-bold text-slate-900">15s</span>.
                    </p>
                </div>
            </div>
        </>
    );
}







// 'use client';

// import { useCallback, useEffect, useState } from 'react';
// import Link from 'next/link';
// import { usePathname, useRouter, useSearchParams } from 'next/navigation';
// import {
//     Inbox,
//     Clock,
//     CheckCircle2,
//     User,
//     Wallet,
//     PanelLeftClose,
//     PanelLeftOpen,
//     Radio,
//     Bike,
//     Menu,
//     X,
// } from 'lucide-react';
// import { api } from '@/lib/api';
// import { useAuth } from '@/context/AuthContext';

// const QUEUE_ITEMS = [
//     { key: 'new', label: 'New', desc: 'Pending assignments', icon: Inbox },
//     { key: 'active', label: 'Active', desc: 'In progress deliveries', icon: Clock },
//     { key: 'completed', label: 'Completed', desc: 'Delivered & closed', icon: CheckCircle2 },
// ];

// const PARTNER_LINKS = [
//     { href: '/delivery/earnings', label: 'Earnings', desc: 'Payouts & daily summary', icon: Wallet },
//     { href: '/delivery/profile', label: 'Profile', desc: 'Rider & vehicle info', icon: User },
// ];

// export default function DeliverySidebar() {
//     const { user } = useAuth();
//     const pathname = usePathname();
//     const router = useRouter();
//     const searchParams = useSearchParams();

//     const [collapsed, setCollapsed] = useState(false);
//     const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
//     const [counts, setCounts] = useState({ new: 0, active: 0, completed: 0 });

//     const activeTab = searchParams?.get('tab') || 'new';
//     const isOrdersPage = pathname === '/delivery';

//     const loadCounts = useCallback(async () => {
//         try {
//             const res = await api('/delivery/orders');
//             setCounts({
//                 new: Array.isArray(res?.new) ? res.new.length : 0,
//                 active: Array.isArray(res?.active) ? res.active.length : 0,
//                 completed: Array.isArray(res?.completed) ? res.completed.length : 0,
//             });
//         } catch {
//             // Keep existing counts if background request fails
//         }
//     }, []);

//     useEffect(() => {
//         loadCounts();
//         const t = setInterval(loadCounts, 15000);
//         const onActivity = () => loadCounts();
//         window.addEventListener('bt:delivery-activity', onActivity);
//         return () => {
//             clearInterval(t);
//             window.removeEventListener('bt:delivery-activity', onActivity);
//         };
//     }, [loadCounts]);

//     useEffect(() => {
//         setMobileDrawerOpen(false);
//     }, [pathname, activeTab]);

//     useEffect(() => {
//         if (!mobileDrawerOpen) return;
//         const onKeyDown = (e) => {
//             if (e.key === 'Escape') setMobileDrawerOpen(false);
//         };
//         const prevOverflow = document.body.style.overflow;
//         document.body.style.overflow = 'hidden';
//         window.addEventListener('keydown', onKeyDown);
//         return () => {
//             document.body.style.overflow = prevOverflow;
//             window.removeEventListener('keydown', onKeyDown);
//         };
//     }, [mobileDrawerOpen]);

//     const handleQueueClick = (key) => {
//         setMobileDrawerOpen(false);
//         if (pathname === '/delivery') {
//             const p = new URLSearchParams(searchParams?.toString() || '');
//             if (key === 'new') p.delete('tab');
//             else p.set('tab', key);
//             const qs = p.toString();
//             router.replace(qs ? `/delivery?${qs}` : '/delivery', { scroll: false });
//         } else {
//             router.push(key === 'new' ? '/delivery' : `/delivery?tab=${key}`);
//         }
//     };

//     const hasActiveOrder = counts.active > 0;
//     const totalQueueOrders = counts.new + counts.active + counts.completed;

//     const linkClass = (href) => {
//         const active = pathname === href || pathname?.startsWith(`${href}/`);
//         return `group relative flex items-center rounded-xl transition-all duration-150 active:scale-[0.99] ${collapsed ? 'justify-center px-2 py-3' : 'justify-between px-3.5 py-2.5 text-left'
//             } ${active
//                 ? 'bg-[#0b2a5b] text-white shadow-xs'
//                 : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
//             }`;
//     };

//     return (
//         <>
//             <aside
//                 className={`z-20 shrink-0 border-b border-slate-200/90 bg-white transition-all duration-300 ease-in-out md:sticky md:top-0 md:h-screen md:border-r md:border-b-0 ${collapsed ? 'md:w-[76px]' : 'md:w-[260px]'
//                     }`}
//             >
//                 <div className="flex h-full flex-col justify-between p-2.5 sm:p-3.5">
//                     <div className="md:space-y-5">
//                         {/* Top Brand + Mobile Three-Line Menu Button + Desktop Collapse Button */}
//                         <div
//                             className={`flex items-center ${collapsed ? 'flex-col gap-2' : 'justify-between px-1'
//                                 }`}
//                         >
//                             <div className={`flex min-w-0 items-center ${collapsed ? 'justify-center' : 'gap-2.5'}`}>
//                                 <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-2xs sm:h-10 sm:w-10">
//                                     <Bike size={18} />
//                                 </span>
//                                 {!collapsed && (
//                                     <div className="min-w-0">
//                                         <p className="truncate text-sm font-black tracking-tight text-slate-900">
//                                             BALOTHIA
//                                         </p>
//                                         <p className="truncate text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
//                                             Delivery Panel
//                                         </p>
//                                     </div>
//                                 )}
//                             </div>

//                             {/* Mobile Three-Line Menu Button (Mobile only) */}
//                             <button
//                                 type="button"
//                                 onClick={() => setMobileDrawerOpen((prev) => !prev)}
//                                 aria-label={mobileDrawerOpen ? 'Close menu' : 'Open menu'}
//                                 aria-expanded={mobileDrawerOpen}
//                                 className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95 md:hidden"
//                             >
//                                 {mobileDrawerOpen ? <X size={18} /> : <Menu size={18} />}
//                             </button>

//                             {/* Desktop Collapse Button (Desktop only) */}
//                             <button
//                                 type="button"
//                                 onClick={() => setCollapsed((prev) => !prev)}
//                                 aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
//                                 title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
//                                 className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50/70 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95 md:inline-flex"
//                             >
//                                 {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
//                             </button>
//                         </div>

//                         {/* Desktop Order Queues */}
//                         <div className="hidden md:block">
//                             {!collapsed && (
//                                 <p className="mb-2 px-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
//                                     Order Queues
//                                 </p>
//                             )}
//                             <nav aria-label="Order queues" className="flex flex-col gap-1.5">
//                                 {QUEUE_ITEMS.map(({ key, label, desc, icon: Icon }) => {
//                                     const isActive = isOrdersPage && activeTab === key;
//                                     const count = counts[key] || 0;

//                                     return (
//                                         <button
//                                             key={key}
//                                             type="button"
//                                             onClick={() => handleQueueClick(key)}
//                                             title={collapsed ? `${label} (${count})` : undefined}
//                                             className={`group relative flex w-full items-center rounded-xl transition-all duration-150 active:scale-[0.99] ${collapsed
//                                                 ? 'justify-center px-2 py-3'
//                                                 : 'justify-between px-3.5 py-2.5 text-left'
//                                                 } ${isActive
//                                                     ? 'bg-[#0b2a5b] text-white shadow-xs'
//                                                     : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
//                                                 }`}
//                                         >
//                                             <span className="flex min-w-0 items-center gap-3">
//                                                 <Icon
//                                                     size={18}
//                                                     className={`shrink-0 ${isActive
//                                                         ? 'text-blue-200'
//                                                         : 'text-slate-400 group-hover:text-slate-700'
//                                                         }`}
//                                                 />
//                                                 {!collapsed && (
//                                                     <span className="truncate">
//                                                         <span className="block text-sm font-bold leading-tight">
//                                                             {label}
//                                                         </span>
//                                                         <span
//                                                             className={`block text-[11px] ${isActive ? 'text-blue-200/90' : 'text-slate-400'
//                                                                 }`}
//                                                         >
//                                                             {desc}
//                                                         </span>
//                                                     </span>
//                                                 )}
//                                             </span>

//                                             {!collapsed ? (
//                                                 <span
//                                                     className={`ml-2 inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-xs font-extrabold tabular-nums ${isActive
//                                                         ? 'bg-white/15 text-white'
//                                                         : count > 0
//                                                             ? 'bg-blue-50 text-blue-700'
//                                                             : 'bg-slate-100 text-slate-500'
//                                                         }`}
//                                                 >
//                                                     {count}
//                                                 </span>
//                                             ) : (
//                                                 count > 0 && (
//                                                     <span
//                                                         className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ${isActive ? 'bg-amber-300' : 'bg-blue-600'
//                                                             }`}
//                                                     />
//                                                 )
//                                             )}
//                                         </button>
//                                     );
//                                 })}
//                             </nav>
//                         </div>

//                         {/* Desktop Earnings & Profile */}
//                         <div className="hidden md:block">
//                             {!collapsed && (
//                                 <p className="mb-2 px-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
//                                     Partner Menu
//                                 </p>
//                             )}
//                             <div className="space-y-1.5">
//                                 <Link
//                                     href="/delivery/earnings"
//                                     title={collapsed ? 'Earnings' : undefined}
//                                     className={linkClass('/delivery/earnings')}
//                                 >
//                                     <span className="flex items-center gap-3">
//                                         <Wallet
//                                             size={18}
//                                             className={
//                                                 pathname?.startsWith('/delivery/earnings')
//                                                     ? 'text-blue-200'
//                                                     : 'text-slate-400 group-hover:text-slate-700'
//                                             }
//                                         />
//                                         {!collapsed && <span className="text-sm font-bold">Earnings</span>}
//                                     </span>
//                                 </Link>

//                                 <Link
//                                     href="/delivery/profile"
//                                     title={collapsed ? 'Profile' : undefined}
//                                     className={linkClass('/delivery/profile')}
//                                 >
//                                     <span className="flex items-center gap-3">
//                                         <User
//                                             size={18}
//                                             className={
//                                                 pathname?.startsWith('/delivery/profile')
//                                                     ? 'text-blue-200'
//                                                     : 'text-slate-400 group-hover:text-slate-700'
//                                             }
//                                         />
//                                         {!collapsed && <span className="text-sm font-bold">Profile</span>}
//                                     </span>
//                                 </Link>
//                             </div>
//                         </div>
//                     </div>

//                     {/* Desktop Bottom GPS + Partner Status */}
//                     <div className="mt-6 hidden space-y-2 border-t border-slate-100 pt-3 md:block">
//                         <div
//                             title={hasActiveOrder ? 'Live GPS broadcasting active' : 'GPS standby'}
//                             className={`flex items-center rounded-xl ${hasActiveOrder
//                                 ? 'bg-emerald-50 text-emerald-700'
//                                 : 'bg-slate-100/80 text-slate-500'
//                                 } ${collapsed ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2'}`}
//                         >
//                             <Radio
//                                 size={15}
//                                 className={`shrink-0 ${hasActiveOrder ? 'animate-pulse text-emerald-600' : 'text-slate-400'
//                                     }`}
//                             />
//                             {!collapsed && (
//                                 <span className="truncate text-xs font-bold">
//                                     {hasActiveOrder ? 'GPS Broadcast Live' : 'GPS Standby'}
//                                 </span>
//                             )}
//                         </div>

//                         <div
//                             className={`flex items-center rounded-xl border border-slate-200/80 bg-slate-50/70 ${collapsed ? 'justify-center p-2' : 'gap-2.5 px-3 py-2'
//                                 }`}
//                         >
//                             <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-600 text-xs font-extrabold text-white">
//                                 {(user?.name || 'D')[0].toUpperCase()}
//                             </span>
//                             {!collapsed && (
//                                 <div className="min-w-0">
//                                     <p className="truncate text-xs font-bold text-slate-800">
//                                         {user?.name || 'Delivery Partner'}
//                                     </p>
//                                     <p className="truncate text-[11px] font-medium text-emerald-600">
//                                         Active Rider
//                                     </p>
//                                 </div>
//                             )}
//                         </div>
//                     </div>
//                 </div>
//             </aside>

//             {/* Mobile Three-Line Drawer (Mobile only) */}
//             <div
//                 className={`fixed inset-0 z-50 md:hidden transition-opacity duration-200 ${mobileDrawerOpen
//                     ? 'pointer-events-auto opacity-100'
//                     : 'pointer-events-none opacity-0'
//                     }`}
//                 aria-hidden={!mobileDrawerOpen}
//             >
//                 <button
//                     type="button"
//                     aria-label="Close drawer backdrop"
//                     onClick={() => setMobileDrawerOpen(false)}
//                     className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
//                 />

//                 <div
//                     className={`relative z-10 flex h-full w-[84vw] max-w-xs flex-col justify-between bg-white p-4 shadow-2xl transition-transform duration-300 ease-out ${mobileDrawerOpen ? 'translate-x-0' : '-translate-x-full'
//                         }`}
//                 >
//                     <div className="space-y-4 overflow-y-auto pr-0.5">
//                         {/* Drawer Header */}
//                         <div className="flex items-center justify-between border-b border-slate-100 pb-3">
//                             <div className="flex min-w-0 items-center gap-2.5">
//                                 <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-600 text-xs font-extrabold text-white">
//                                     {(user?.name || 'D')[0].toUpperCase()}
//                                 </span>
//                                 <div className="min-w-0">
//                                     <p className="truncate text-sm font-black text-slate-900">
//                                         {user?.name || 'Delivery Partner'}
//                                     </p>
//                                     <p className="truncate text-[11px] font-semibold text-emerald-600">
//                                         Active Rider
//                                     </p>
//                                 </div>
//                             </div>
//                             <button
//                                 type="button"
//                                 onClick={() => setMobileDrawerOpen(false)}
//                                 aria-label="Close menu drawer"
//                                 className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
//                             >
//                                 <X size={16} />
//                             </button>
//                         </div>

//                         {/* GPS & Total Summary */}
//                         <div className="grid grid-cols-2 gap-2">
//                             <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-2.5">
//                                 <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
//                                     Total Orders
//                                 </p>
//                                 <p className="mt-0.5 text-lg font-black tabular-nums text-slate-900">
//                                     {totalQueueOrders}
//                                 </p>
//                             </div>
//                             <div
//                                 className={`rounded-xl border p-2.5 ${hasActiveOrder
//                                     ? 'border-emerald-200/80 bg-emerald-50/80 text-emerald-800'
//                                     : 'border-slate-200/80 bg-slate-50 text-slate-600'
//                                     }`}
//                             >
//                                 <p className="text-[10px] font-bold uppercase tracking-wider opacity-75">
//                                     Live GPS
//                                 </p>
//                                 <p className="mt-1 flex items-center gap-1.5 text-xs font-extrabold">
//                                     <Radio
//                                         size={13}
//                                         className={hasActiveOrder ? 'animate-pulse text-emerald-600' : 'text-slate-400'}
//                                     />
//                                     <span>{hasActiveOrder ? 'Broadcast Live' : 'Standby'}</span>
//                                 </p>
//                             </div>
//                         </div>

//                         {/* Order Queues */}
//                         <div className="space-y-1.5">
//                             <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
//                                 Order Queues
//                             </p>
//                             {QUEUE_ITEMS.map(({ key, label, desc, icon: Icon }) => {
//                                 const isActive = isOrdersPage && activeTab === key;
//                                 return (
//                                     <button
//                                         key={key}
//                                         type="button"
//                                         onClick={() => handleQueueClick(key)}
//                                         className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${isActive
//                                             ? 'bg-[#0b2a5b] text-white'
//                                             : 'bg-slate-50/80 text-slate-800 hover:bg-slate-100'
//                                             }`}
//                                     >
//                                         <span className="flex min-w-0 items-center gap-2.5">
//                                             <Icon
//                                                 size={16}
//                                                 className={isActive ? 'text-blue-200' : 'text-blue-600'}
//                                             />
//                                             <span className="truncate">
//                                                 <span className="block text-xs font-bold">{label}</span>
//                                                 <span
//                                                     className={`block text-[10px] ${isActive ? 'text-blue-200/85' : 'text-slate-500'
//                                                         }`}
//                                                 >
//                                                     {desc}
//                                                 </span>
//                                             </span>
//                                         </span>
//                                         <span
//                                             className={`ml-2 rounded-full px-2 py-0.5 text-xs font-extrabold tabular-nums ${isActive ? 'bg-white/15 text-white' : 'bg-white text-slate-800'
//                                                 }`}
//                                         >
//                                             {counts[key] || 0}
//                                         </span>
//                                     </button>
//                                 );
//                             })}
//                         </div>

//                         {/* Partner Links */}
//                         <div className="space-y-1.5">
//                             <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
//                                 Partner Menu
//                             </p>
//                             {PARTNER_LINKS.map(({ href, label, desc, icon: Icon }) => {
//                                 const active = pathname === href || pathname?.startsWith(`${href}/`);
//                                 return (
//                                     <Link
//                                         key={href}
//                                         href={href}
//                                         onClick={() => setMobileDrawerOpen(false)}
//                                         className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 transition ${active
//                                             ? 'bg-[#0b2a5b] text-white'
//                                             : 'bg-slate-50/80 text-slate-800 hover:bg-slate-100'
//                                             }`}
//                                     >
//                                         <Icon
//                                             size={16}
//                                             className={active ? 'text-blue-200' : 'text-slate-600'}
//                                         />
//                                         <span className="min-w-0">
//                                             <span className="block text-xs font-bold">{label}</span>
//                                             <span
//                                                 className={`block text-[10px] ${active ? 'text-blue-200/85' : 'text-slate-500'
//                                                     }`}
//                                             >
//                                                 {desc}
//                                             </span>
//                                         </span>
//                                     </Link>
//                                 );
//                             })}
//                         </div>
//                     </div>

//                     <div className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-[11px] text-slate-600">
//                         Auto-refreshes every <span className="font-bold text-slate-900">15s</span>.
//                     </div>
//                 </div>
//             </div>
//         </>
//     );
// }