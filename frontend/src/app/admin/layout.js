'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
    LayoutDashboard,
    Package,
    ClipboardList,
    Tags,
    Users,
    Store,
    X,
    Snowflake,
    LayoutGrid,
    MessageSquare,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    ShieldCheck,
    UserCircle,
    CreditCard,
    Bike,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import AdminTopbar from '@/components/AdminTopbar';

const COLLAPSE_KEY = 'bt_admin_sidebar_collapsed';
const DESKTOP_QUERY = '(min-width: 1280px)';

const NAV_GROUPS = [
    {
        title: 'Overview',
        items: [
            { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
            { href: '/admin/orders', label: 'Orders', icon: ClipboardList },
            { href: '/admin/messages', label: 'Messages', icon: MessageSquare },
            { href: '/admin/delivery-boys', label: 'Delivery Partners', icon: Bike },
            { href: '/admin/payments', label: 'Payments', icon: CreditCard },
        ],
    },
    {
        title: 'Catalog & Storefront',
        items: [
            { href: '/admin/products', label: 'Products & Stock', icon: Package },
            { href: '/admin/categories', label: 'Categories', icon: Tags },
            { href: '/admin/home-sections', label: 'Home Sections', icon: LayoutGrid },
        ],
    },
    {
        title: 'People & Account',
        items: [
            { href: '/admin/users', label: 'Customers & Admins', icon: Users },
            { href: '/admin/profile', label: 'My Profile', icon: UserCircle },
        ],
    },
];

const trailFor = (p = '') => {
    if (p === '/admin') return ['Admin', 'Dashboard'];
    if (p.startsWith('/admin/orders/')) return ['Admin', 'Orders', 'Details'];
    if (p.startsWith('/admin/orders')) return ['Admin', 'Orders'];
    if (p.startsWith('/admin/messages')) return ['Admin', 'Messages'];
    if (p.startsWith('/admin/delivery-boys')) return ['Admin', 'Delivery Partners'];
    if (p.startsWith('/admin/payments')) return ['Admin', 'Payments'];
    if (p.startsWith('/admin/products')) return ['Admin', 'Products & Stock'];
    if (p.startsWith('/admin/categories')) return ['Admin', 'Categories'];
    if (p.startsWith('/admin/home-sections')) return ['Admin', 'Home Sections'];
    if (p.startsWith('/admin/users/')) return ['Admin', 'Customers', 'Details'];
    if (p.startsWith('/admin/users')) return ['Admin', 'Customers & Admins'];
    if (p.startsWith('/admin/profile')) return ['Admin', 'My Profile'];
    return ['Admin'];
};

export default function AdminLayout({ children }) {
    const { user, loading } = useAuth();
    const router = useRouter();
    const path = usePathname() || '';

    const [mobileOpen, setMobileOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [unread, setUnread] = useState(0);
    const isAdmin = !!user && user.role === 'admin';

    // Restore persisted collapse state after mount to prevent hydration mismatch
    useEffect(() => {
        setCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1');
    }, []);

    // Redirect unauthorized users
    useEffect(() => {
        if (!loading && (!user || user.role !== 'admin')) {
            router.replace('/');
        }
    }, [user, loading, router]);

    // Close mobile drawer on route change
    useEffect(() => {
        setMobileOpen(false);
    }, [path]);

    // Automatically close mobile drawer when resizing up to desktop width
    useEffect(() => {
        const mq = window.matchMedia(DESKTOP_QUERY);
        const onChange = () => {
            if (mq.matches) setMobileOpen(false);
        };
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);

    // Lock body scroll & handle Escape when mobile drawer is open
    useEffect(() => {
        if (!mobileOpen) return undefined;
        const prevOverflow = document.body.style.overflow;
        const onKey = (e) => {
            if (e.key === 'Escape') setMobileOpen(false);
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [mobileOpen]);

    // Refresh unread message badge every 30s and on activity events
    const loadUnread = useCallback(
        () =>
            api('/admin/messages/summary')
                .then((d) => setUnread(d?.unread || 0))
                .catch(() => { }),
        []
    );

    useEffect(() => {
        if (!isAdmin) return undefined;
        loadUnread();
        const t = setInterval(loadUnread, 30000);
        window.addEventListener('bt:admin-activity', loadUnread);
        window.addEventListener('bt:messages-changed', loadUnread);
        return () => {
            clearInterval(t);
            window.removeEventListener('bt:admin-activity', loadUnread);
            window.removeEventListener('bt:messages-changed', loadUnread);
        };
    }, [isAdmin, loadUnread]);

    const toggleCollapsed = () => {
        setCollapsed((prev) => {
            const next = !prev;
            localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
            return next;
        });
    };

    if (loading || !isAdmin) {
        return (
            <div className="grid min-h-screen place-items-center bg-slate-50">
                <div className="flex flex-col items-center gap-3 text-slate-500">
                    <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-slate-200 border-t-[#0b2a5b]" />
                    <p className="text-sm font-semibold">Loading admin workspace...</p>
                </div>
            </div>
        );
    }

    const isActive = (href) =>
        href === '/admin' ? path === '/admin' : path === href || path.startsWith(`${href}/`);

    const initials = (user.name || 'Admin')
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    const renderSidebarContent = (isMobile = false) => {
        const isCompact = !isMobile && collapsed;

        return (
            <div className="flex h-full min-h-0 select-none flex-col bg-white text-slate-700">
                {/* Pinned Brand Header (Never scrolls away) */}
                <div
                    className={`flex h-16 shrink-0 items-center border-b border-slate-200/80 ${isCompact ? 'justify-center px-2' : 'justify-between px-3.5'
                        }`}
                >
                    <Link
                        href="/admin"
                        className="flex min-w-0 items-center gap-2.5 rounded-xl py-1 transition-opacity hover:opacity-90"
                    >
                        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#0b2a5b]/8 text-[#0b2a5b] ring-1 ring-[#0b2a5b]/15">
                            <Snowflake size={17} />
                        </div>
                        {!isCompact && (
                            <div className="min-w-0 leading-tight">
                                <span className="block truncate text-sm font-extrabold tracking-wide text-[#0b2a5b]">
                                    BALOTHIA
                                </span>
                                <span className="block text-[9px] font-bold tracking-[0.18em] text-orange-600">
                                    ADMIN PANEL
                                </span>
                            </div>
                        )}
                    </Link>

                    {isMobile && (
                        <button
                            type="button"
                            onClick={() => setMobileOpen(false)}
                            aria-label="Close navigation menu"
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95"
                        >
                            <X size={17} />
                        </button>
                    )}
                </div>

                {/* Scrollable Middle Navigation */}
                <nav
                    aria-label="Admin navigation"
                    className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-2.5"
                >
                    {NAV_GROUPS.map((group) => (
                        <div key={group.title}>
                            {!isCompact && (
                                <p className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    {group.title}
                                </p>
                            )}
                            <div className="space-y-0.5">
                                {group.items.map(({ href, label, icon: Icon }) => {
                                    const active = isActive(href);
                                    const badge = href === '/admin/messages' ? unread : 0;

                                    return (
                                        <Link
                                            key={href}
                                            href={href}
                                            title={isCompact ? label : undefined}
                                            aria-current={active ? 'page' : undefined}
                                            className={`group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-[13px] font-semibold transition-all duration-150 ${isCompact ? 'justify-center px-2' : ''
                                                } ${active
                                                    ? 'bg-[#0b2a5b] text-white shadow-xs'
                                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                                }`}
                                        >
                                            <Icon
                                                size={17}
                                                strokeWidth={active ? 2.3 : 1.9}
                                                className={`shrink-0 transition-transform duration-150 group-hover:scale-105 ${active
                                                    ? 'text-white'
                                                    : 'text-slate-500 group-hover:text-[#0b2a5b]'
                                                    }`}
                                            />

                                            {!isCompact && <span className="truncate">{label}</span>}

                                            {badge > 0 &&
                                                (isCompact ? (
                                                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-orange-500 ring-2 ring-white" />
                                                ) : (
                                                    <span className="ml-auto grid h-5 min-w-[20px] place-items-center rounded-full bg-orange-500 px-1.5 text-[10px] font-bold text-white">
                                                        {badge > 99 ? '99+' : badge}
                                                    </span>
                                                ))}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                {/* Pinned Bottom Footer: Store Link + Profile */}
                <div className="shrink-0 space-y-2 border-t border-slate-200/80 bg-slate-50/80 p-2.5">
                    <Link
                        href="/"
                        title={isCompact ? 'View Live Store' : undefined}
                        className={`flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 transition-all duration-150 hover:border-slate-300 hover:bg-slate-100/70 hover:text-[#0b2a5b] ${isCompact ? 'justify-center px-2' : 'justify-between'
                            }`}
                    >
                        <span className="flex items-center gap-2 truncate">
                            <Store size={15} className="shrink-0 text-orange-600" />
                            {!isCompact && <span>View Live Store</span>}
                        </span>
                        {!isCompact && <ExternalLink size={12} className="shrink-0 text-slate-400" />}
                    </Link>

                    <Link
                        href="/admin/profile"
                        title={isCompact ? `${user.name} (Admin)` : undefined}
                        className={`flex items-center gap-2.5 rounded-xl p-1.5 transition hover:bg-slate-200/60 ${isCompact ? 'justify-center' : ''
                            }`}
                    >
                        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0b2a5b] text-xs font-extrabold text-white">
                            {initials}
                        </div>
                        {!isCompact && (
                            <div className="min-w-0 flex-1 leading-tight">
                                <p className="truncate text-xs font-bold text-slate-800">{user.name}</p>
                                <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
                                    <ShieldCheck size={11} />
                                    <span>Administrator</span>
                                </p>
                            </div>
                        )}
                    </Link>
                </div>
            </div>
        );
    };

    const sidebarWidth = collapsed ? '68px' : '236px';

    return (
        <div
            style={{ '--admin-sidebar-w': sidebarWidth }}
            className="admin-shell min-h-screen bg-slate-100/90"
        >
            {/* Synchronizes fixed AdminTopbar left offset with sidebar width on desktop (xl+) */}
            <style>{`
                @media (min-width: 1280px) {
                    .admin-shell header {
                        left: var(--admin-sidebar-w) !important;
                        right: 0 !important;
                        width: auto !important;
                        transition: left 300ms cubic-bezier(0.4, 0, 0.2, 1) !important;
                    }
                }
            `}</style>

            {/* Desktop Fixed Sidebar (xl: 1280px+) */}
            <aside
                style={{ width: sidebarWidth }}
                className="fixed inset-y-0 left-0 z-40 hidden h-[100dvh] border-r border-slate-200/90 bg-white text-slate-700 shadow-xs transition-[width] duration-300 ease-out xl:block"
            >
                {renderSidebarContent(false)}

                <button
                    type="button"
                    onClick={toggleCollapsed}
                    aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    className="absolute -right-3 top-20 z-50 grid h-6 w-6 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition-all duration-150 hover:scale-105 hover:border-[#0b2a5b] hover:text-[#0b2a5b] active:scale-95"
                >
                    {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
                </button>
            </aside>

            {/* Mobile & Tablet Slide-Over Drawer (< 1280px) */}
            <div
                aria-hidden={!mobileOpen}
                className={`fixed inset-0 z-50 xl:hidden ${mobileOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
                    }`}
            >
                <div
                    onClick={() => setMobileOpen(false)}
                    className={`absolute inset-0 bg-slate-900/45 backdrop-blur-[1px] transition-opacity duration-300 ${mobileOpen ? 'opacity-100' : 'opacity-0'
                        }`}
                />

                <aside
                    className={`absolute inset-y-0 left-0 h-[100dvh] w-68 max-w-[82vw] border-r border-slate-200 bg-white text-slate-700 shadow-2xl transition-transform duration-300 ease-out ${mobileOpen ? 'translate-x-0' : '-translate-x-full'
                        }`}
                >
                    {renderSidebarContent(true)}
                </aside>
            </div>

            {/* Main Content Area */}
            <div className="min-h-screen transition-[padding-left] duration-300 ease-out xl:pl-[var(--admin-sidebar-w)]">
                <AdminTopbar
                    trail={trailFor(path)}
                    onMenu={() => setMobileOpen(true)}
                    collapsed={collapsed}
                />
                <div className="h-16" />
                <main className="mx-auto max-w-[1440px] p-3.5 sm:p-6">{children}</main>
            </div>
        </div>
    );
}