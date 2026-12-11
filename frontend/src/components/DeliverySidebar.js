'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
    Bike,
    CheckCircle2,
    Clock,
    Inbox,
    PanelLeftClose,
    PanelLeftOpen,
    Radio,
    User,
    Wallet,
    X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const COLLAPSE_KEY = 'bt_delivery_sidebar_collapsed';
const DESKTOP_QUERY = '(min-width: 1024px)';

const QUEUES = [
    { key: 'new', label: 'New', desc: 'Pending assignments', icon: Inbox },
    { key: 'active', label: 'Active', desc: 'In progress deliveries', icon: Clock },
    { key: 'completed', label: 'Completed', desc: 'Delivered and closed', icon: CheckCircle2 },
];

const PARTNER = [
    { href: '/delivery/earnings', label: 'Earnings', desc: 'Payouts and daily summary', icon: Wallet },
    { href: '/delivery/profile', label: 'Profile', desc: 'Rider and vehicle info', icon: User },
];

const isPathActive = (pathname, href) => pathname === href || pathname.startsWith(`${href}/`);

function useQueueCounts() {
    const [counts, setCounts] = useState({ new: 0, active: 0, completed: 0 });

    const load = useCallback(async () => {
        try {
            const res = await api('/delivery/orders');
            setCounts({
                new: res?.new?.length || 0,
                active: res?.active?.length || 0,
                completed: res?.completed?.length || 0,
            });
        } catch {
            // Keep last known counts if request fails
        }
    }, []);

    useEffect(() => {
        load();
        const timer = setInterval(load, 15000);
        window.addEventListener('bt:delivery-activity', load);
        return () => {
            clearInterval(timer);
            window.removeEventListener('bt:delivery-activity', load);
        };
    }, [load]);

    return counts;
}

function SectionLabel({ children }) {
    return (
        <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {children}
        </p>
    );
}

function SidebarContent({
    variant,
    compact = false,
    counts,
    liveNow,
    user,
    pathname,
    activeTab,
    onQueue,
    onNavigate,
    onToggleCollapse,
}) {
    const showLabels = variant === 'drawer' || !compact;
    const onOrders = pathname === '/delivery';
    const initial = (user?.name || 'D').trim().charAt(0).toUpperCase() || 'D';

    return (
        <div className="flex h-full min-h-0 flex-col justify-between">
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain">
                {variant === 'desktop' && (
                    <div className={`flex items-center ${showLabels ? 'justify-between' : 'flex-col gap-3'}`}>
                        <div className={`flex min-w-0 items-center ${showLabels ? 'gap-2.5' : 'justify-center'}`}>
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-xs">
                                <Bike size={18} />
                            </span>
                            {showLabels && (
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-black tracking-tight text-slate-900">
                                        BALOTHIA
                                    </p>
                                    <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                                        Delivery panel
                                    </p>
                                </div>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={onToggleCollapse}
                            aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
                            title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                            {compact ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
                        </button>
                    </div>
                )}

                <section>
                    {showLabels && <SectionLabel>Order queues</SectionLabel>}
                    <nav aria-label="Order queues" className="flex flex-col gap-1">
                        {QUEUES.map(({ key, label, desc, icon: Icon }) => {
                            const on = onOrders && activeTab === key;
                            const count = counts[key] || 0;

                            return (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => onQueue(key)}
                                    aria-current={on ? 'page' : undefined}
                                    title={showLabels ? undefined : `${label} (${count})`}
                                    className={`group relative flex w-full items-center rounded-xl transition-colors duration-150 ${showLabels ? 'justify-between px-3 py-2.5 text-left' : 'justify-center py-3'
                                        } ${on
                                            ? 'bg-[#0b2a5b] text-white'
                                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                        }`}
                                >
                                    <span className="flex min-w-0 items-center gap-3">
                                        <Icon
                                            size={18}
                                            className={`shrink-0 ${on ? 'text-blue-200' : 'text-slate-400 group-hover:text-slate-700'
                                                }`}
                                        />
                                        {showLabels && (
                                            <span className="min-w-0">
                                                <span className="block truncate text-sm font-semibold leading-tight">
                                                    {label}
                                                </span>
                                                <span
                                                    className={`block truncate text-[11px] ${on ? 'text-blue-200/90' : 'text-slate-400'
                                                        }`}
                                                >
                                                    {desc}
                                                </span>
                                            </span>
                                        )}
                                    </span>

                                    {showLabels ? (
                                        <span
                                            className={`ml-2 inline-flex min-w-[1.75rem] justify-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${on
                                                ? 'bg-white/15 text-white'
                                                : count > 0
                                                    ? 'bg-blue-50 text-blue-700'
                                                    : 'bg-slate-100 text-slate-500'
                                                }`}
                                        >
                                            {count}
                                        </span>
                                    ) : (
                                        count > 0 && (
                                            <span
                                                className={`absolute right-2 top-2 h-2 w-2 rounded-full ${on ? 'bg-amber-300' : 'bg-blue-600'
                                                    }`}
                                            />
                                        )
                                    )}
                                </button>
                            );
                        })}
                    </nav>
                </section>

                <section>
                    {showLabels && <SectionLabel>Partner menu</SectionLabel>}
                    <div className="flex flex-col gap-1">
                        {PARTNER.map(({ href, label, desc, icon: Icon }) => {
                            const on = isPathActive(pathname, href);
                            return (
                                <Link
                                    key={href}
                                    href={href}
                                    onClick={onNavigate}
                                    aria-current={on ? 'page' : undefined}
                                    title={showLabels ? undefined : label}
                                    className={`group flex items-center rounded-xl transition-colors duration-150 ${showLabels ? 'gap-3 px-3 py-2.5' : 'justify-center py-3'
                                        } ${on
                                            ? 'bg-[#0b2a5b] text-white'
                                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                        }`}
                                >
                                    <Icon
                                        size={18}
                                        className={`shrink-0 ${on ? 'text-blue-200' : 'text-slate-400 group-hover:text-slate-700'
                                            }`}
                                    />
                                    {showLabels && (
                                        <span className="min-w-0">
                                            <span className="block text-sm font-semibold leading-tight">
                                                {label}
                                            </span>
                                            <span
                                                className={`block truncate text-[11px] ${on ? 'text-blue-200/90' : 'text-slate-400'
                                                    }`}
                                            >
                                                {desc}
                                            </span>
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                </section>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3">
                <div
                    title={liveNow ? 'Live GPS broadcasting' : 'GPS standby'}
                    className={`flex items-center rounded-xl px-3 py-2 ${liveNow ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        } ${showLabels ? 'gap-2.5' : 'justify-center px-2'}`}
                >
                    <Radio size={15} className={`shrink-0 ${liveNow ? 'animate-pulse' : ''}`} />
                    {showLabels && (
                        <span className="truncate text-xs font-semibold">
                            {liveNow ? 'GPS broadcast live' : 'GPS standby'}
                        </span>
                    )}
                </div>

                <div
                    className={`flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 ${showLabels ? 'gap-2.5' : 'justify-center px-2'
                        }`}
                >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                        {initial}
                    </span>
                    {showLabels && (
                        <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-900">
                                {user?.name || 'Delivery partner'}
                            </p>
                            <p className="truncate text-[11px] font-medium text-emerald-600">
                                Active rider
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function DeliverySidebar({ drawerOpen = false, setDrawerOpen }) {
    const { user } = useAuth();
    const pathname = usePathname() || '';
    const router = useRouter();
    const searchParams = useSearchParams();
    const counts = useQueueCounts();

    const [collapsed, setCollapsed] = useState(false);

    const activeTab = searchParams?.get('tab') || 'new';
    const onOrders = pathname === '/delivery';
    const liveNow = counts.active > 0;

    useEffect(() => {
        setCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1');
    }, []);

    // Automatically close mobile drawer when resizing to desktop
    useEffect(() => {
        const mq = window.matchMedia(DESKTOP_QUERY);
        const onChange = () => {
            if (mq.matches) setDrawerOpen?.(false);
        };
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, [setDrawerOpen]);

    // Lock body scroll & listen for Escape when drawer is open
    useEffect(() => {
        if (!drawerOpen) return undefined;
        const prevOverflow = document.body.style.overflow;
        const onKey = (e) => {
            if (e.key === 'Escape') setDrawerOpen?.(false);
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [drawerOpen, setDrawerOpen]);

    const toggleCollapsed = () => {
        const next = !collapsed;
        setCollapsed(next);
        localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
    };

    const closeDrawer = () => setDrawerOpen?.(false);

    const goQueue = (key) => {
        closeDrawer();
        if (onOrders) {
            const params = new URLSearchParams(searchParams?.toString() || '');
            if (key === 'new') params.delete('tab');
            else params.set('tab', key);
            const qs = params.toString();
            router.replace(qs ? `/delivery?${qs}` : '/delivery', { scroll: false });
        } else {
            router.push(key === 'new' ? '/delivery' : `/delivery?tab=${key}`);
        }
    };

    const content = {
        counts,
        liveNow,
        user,
        pathname,
        activeTab,
        onQueue: goQueue,
    };

    return (
        <>
            {/* MOBILE / TABLET SLIDE-OUT DRAWER */}
            <div
                id="delivery-drawer"
                className={`fixed inset-0 z-50 transition-[visibility] duration-300 lg:hidden ${drawerOpen ? 'visible' : 'invisible'
                    }`}
            >
                <div
                    onClick={closeDrawer}
                    aria-hidden="true"
                    className={`absolute inset-0 bg-slate-900/40 backdrop-blur-[1px] transition-opacity duration-300 ${drawerOpen ? 'opacity-100' : 'opacity-0'
                        }`}
                />

                <aside
                    className={`absolute inset-y-0 left-0 flex w-[84vw] max-w-xs flex-col bg-white p-4 shadow-2xl transition-transform duration-300 ease-out ${drawerOpen ? 'translate-x-0' : '-translate-x-full'
                        }`}
                >
                    <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-600 text-white">
                                <Bike size={17} />
                            </span>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-black tracking-tight text-slate-900">
                                    BALOTHIA
                                </p>
                                <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                                    Delivery panel
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={closeDrawer}
                            aria-label="Close menu"
                            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100"
                        >
                            <X size={17} />
                        </button>
                    </div>

                    <div id="delivery-drawer-body" className="min-h-0 flex-1">
                        <SidebarContent variant="drawer" onNavigate={closeDrawer} {...content} />
                    </div>
                </aside>
            </div>

            {/* DESKTOP STICKY SIDEBAR */}
            <aside
                className={`hidden shrink-0 flex-col border-r border-slate-200 bg-white p-3.5 transition-[width] duration-300 ease-in-out lg:sticky lg:top-0 lg:flex lg:h-screen lg:self-start ${collapsed ? 'lg:w-[76px]' : 'lg:w-[260px]'
                    }`}
            >
                <SidebarContent
                    variant="desktop"
                    compact={collapsed}
                    onToggleCollapse={toggleCollapsed}
                    {...content}
                />
            </aside>
        </>
    );
}