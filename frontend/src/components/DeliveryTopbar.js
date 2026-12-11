'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
    Bike,
    LogOut,
    Bell,
    PackageCheck,
    CheckCheck,
    Menu,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function DeliveryTopbar({ onOpenMenu }) {
    const { user, logout } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    const [pending, setPending] = useState(0);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifOpen, setNotifOpen] = useState(false);

    const load = useCallback(async () => {
        try {
            const d = await api('/delivery/summary');
            const nextPending = Number(d?.pending || 0);
            setPending(nextPending);

            if (Array.isArray(d?.notifications) && d.notifications.length > 0) {
                setNotifications(d.notifications);
                setUnreadCount(Number(d?.unreadCount ?? d.notifications.length));
            } else if (nextPending > 0) {
                setNotifications([
                    {
                        id: 'new-assignments',
                        title: `${nextPending} new ${nextPending === 1 ? 'order' : 'orders'} assigned`,
                        message: 'Tap to open orders and accept your delivery assignment.',
                        time: 'Just now',
                    },
                ]);
                setUnreadCount(nextPending);
            } else {
                setNotifications([]);
                setUnreadCount(0);
            }
        } catch {
            // Keep existing count if background poll fails
        }
    }, []);

    useEffect(() => {
        load();
        const t = setInterval(load, 15000);
        const onActivity = () => load();
        window.addEventListener('bt:delivery-activity', onActivity);
        return () => {
            clearInterval(t);
            window.removeEventListener('bt:delivery-activity', onActivity);
        };
    }, [load]);

    const handleBrandClick = (e) => {
        e.preventDefault();
        window.dispatchEvent(new Event('bt:delivery-activity'));

        if (pathname === '/delivery') {
            load();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        router.push('/delivery');
    };

    const handleToggleNotifications = () => {
        setNotifOpen((prev) => {
            const next = !prev;
            if (next) {
                load();
                setUnreadCount(0);
            }
            return next;
        });
    };

    const handleLogout = async () => {
        try {
            await logout?.();
        } finally {
            router.replace('/login');
        }
    };

    return (
        <header className="sticky top-0 z-30 w-full border-b border-slate-200/90 bg-white/95 backdrop-blur-xs">
            <div className="flex h-16 w-full items-center justify-between gap-2 px-3 sm:px-6">
                {/* LEFT SECTION */}
                <div className="flex min-w-0 items-center gap-2.5">
                    {/* Mobile/Tablet Hamburger Button */}
                    <button
                        type="button"
                        onClick={onOpenMenu}
                        aria-label="Open menu"
                        aria-controls="delivery-drawer"
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 active:scale-95 lg:hidden"
                    >
                        <Menu size={18} />
                    </button>

                    {/* Mobile/Tablet Brand Logo (Hidden on desktop since sidebar already shows it) */}
                    <a
                        href="/delivery"
                        onClick={handleBrandClick}
                        title="Go to Balothia Delivery Home"
                        className="group flex min-w-0 items-center gap-2.5 rounded-xl py-1 pr-2 text-left transition hover:opacity-95 lg:hidden"
                    >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-2xs transition-transform duration-150 group-hover:scale-105">
                            <Bike size={18} />
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-black tracking-tight text-slate-900 group-hover:text-blue-700">
                                BALOTHIA
                            </p>
                            <p className="truncate text-[11px] font-medium text-slate-500">
                                {user?.name || 'Delivery Partner'}
                            </p>
                        </div>
                    </a>

                    {/* Desktop Greeting / Context Header */}
                    <div className="hidden min-w-0 lg:block">
                        <p className="truncate text-sm font-bold text-slate-900">
                            Welcome back, {user?.name || 'Delivery Partner'}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                            Manage your deliveries, routes, and payouts
                        </p>
                    </div>
                </div>

                {/* RIGHT SECTION: Pending Badge, Notifications & Logout */}
                <nav
                    aria-label="Delivery actions"
                    className="flex shrink-0 items-center gap-1.5 sm:gap-2"
                >
                    {pending > 0 && (
                        <a
                            href="/delivery"
                            onClick={handleBrandClick}
                            title={`${pending} pending deliveries`}
                            className="inline-flex items-center rounded-full bg-orange-500 px-2.5 py-1 text-xs font-bold text-white shadow-2xs transition hover:bg-orange-600 active:scale-95"
                        >
                            {pending} new
                        </a>
                    )}

                    {/* Notification Bell + Dropdown */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={handleToggleNotifications}
                            aria-label="Notifications"
                            aria-expanded={notifOpen}
                            title="Notifications"
                            className={`relative inline-flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-95 ${notifOpen
                                ? 'border-blue-200 bg-blue-50 text-blue-700'
                                : 'border-slate-200/80 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                        >
                            <Bell size={17} />
                            {unreadCount > 0 && (
                                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold text-white">
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </button>

                        {notifOpen && (
                            <>
                                <div
                                    className="fixed inset-0 z-40"
                                    onClick={() => setNotifOpen(false)}
                                />
                                <div className="fixed inset-x-3 top-16 z-50 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-80">
                                    <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
                                        <span className="text-xs font-extrabold text-slate-900">
                                            Notifications
                                        </span>
                                        {notifications.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => setUnreadCount(0)}
                                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                                            >
                                                <CheckCheck size={13} />
                                                <span>Mark read</span>
                                            </button>
                                        )}
                                    </div>

                                    {notifications.length === 0 ? (
                                        <div className="py-6 text-center text-xs text-slate-400">
                                            <PackageCheck
                                                size={24}
                                                className="mx-auto mb-1.5 text-slate-300"
                                            />
                                            <p className="font-semibold text-slate-600">
                                                No new notifications
                                            </p>
                                            <p className="mt-0.5 text-[11px]">
                                                New delivery updates will show up here.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="max-h-64 space-y-1.5 overflow-y-auto">
                                            {notifications.map((item, idx) => (
                                                <button
                                                    key={item.id || item._id || idx}
                                                    type="button"
                                                    onClick={() => {
                                                        setNotifOpen(false);
                                                        router.push('/delivery');
                                                    }}
                                                    className="w-full rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-left transition hover:border-blue-200 hover:bg-blue-50/50"
                                                >
                                                    <p className="text-xs font-bold text-slate-900">
                                                        {item.title || 'Delivery Notification'}
                                                    </p>
                                                    {(item.message || item.desc) && (
                                                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                                                            {item.message || item.desc}
                                                        </p>
                                                    )}
                                                    {item.time && (
                                                        <p className="mt-1 text-[10px] font-semibold text-blue-600">
                                                            {item.time}
                                                        </p>
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Logout Button */}
                    <button
                        type="button"
                        onClick={handleLogout}
                        aria-label="Logout"
                        title="Logout"
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-100 bg-red-50/50 px-2.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100/70 hover:text-red-700 active:scale-95 sm:px-3"
                    >
                        <LogOut size={16} />
                        <span className="hidden sm:inline">Logout</span>
                    </button>
                </nav>
            </div>
        </header>
    );
}