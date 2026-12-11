'use client';

import { Suspense, useState } from 'react';
import DeliverySidebar from '@/components/DeliverySidebar';
import DeliveryTopbar from '@/components/DeliveryTopbar';

export default function DeliveryLayout({ children }) {
    const [drawerOpen, setDrawerOpen] = useState(false);

    return (
        <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
            {/* Suspense is required because DeliverySidebar reads searchParams (?tab=) */}
            <Suspense fallback={null}>
                <DeliverySidebar
                    drawerOpen={drawerOpen}
                    setDrawerOpen={setDrawerOpen}
                />
            </Suspense>

            <div className="flex min-w-0 flex-1 flex-col">
                <DeliveryTopbar onOpenMenu={() => setDrawerOpen(true)} />
                <main className="min-w-0 flex-1">{children}</main>
            </div>
        </div>
    );
}