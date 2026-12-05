'use client';
import DeliverySidebar from '@/components/DeliverySidebar';
import DeliveryTopbar from '@/components/DeliveryTopbar';

export default function DeliveryLayout({ children }) {
    return (
        <div className="flex min-h-screen flex-col bg-slate-50 md:flex-row">
            <DeliverySidebar />

            <div className="flex min-w-0 flex-1 flex-col">
                <DeliveryTopbar />
                <div className="min-w-0 flex-1">{children}</div>
            </div>
        </div>
    );
}



// import { Suspense } from 'react';
// import DeliveryTopbar from '@/components/DeliveryTopbar';
// import DeliverySidebar from '@/components/DeliverySidebar';

// export default function DeliveryLayout({ children }) {
//     return (
//         <div className="flex min-h-screen w-full flex-col bg-[#f5f7fb] md:flex-row">
//             <Suspense fallback={<div className="w-full bg-white md:w-[260px]" />}>
//                 <DeliverySidebar />
//             </Suspense>

//             <div className="flex min-w-0 flex-1 flex-col">
//                 <DeliveryTopbar />
//                 <div className="min-w-0 flex-1">{children}</div>
//             </div>
//         </div>
//     );
// }









// 'use client';
// import { useEffect } from 'react';
// import { useRouter } from 'next/navigation';
// import { Loader2 } from 'lucide-react';
// import { useAuth } from '@/context/AuthContext';
// import DeliveryTopbar from '@/components/DeliveryTopbar';


// export default function DeliveryLayout({ children }) {
//     const { user, loading } = useAuth();
//     const router = useRouter();

//     useEffect(() => {
//         if (loading) return;
//         if (!user) return router.replace('/login?next=/delivery');
//         if (user.role !== 'delivery') return router.replace('/');
//     }, [user, loading, router]);

//     if (loading || !user || user.role !== 'delivery') {
//         return (
//             <div className="grid min-h-screen place-items-center bg-slate-50">
//                 <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
//             </div>
//         );
//     }

//     return (
//         <div className="min-h-screen bg-slate-50">
//             <DeliveryTopbar />
//             <main className="mx-auto max-w-3xl px-3 py-4 sm:px-4">
//                 {children}
//             </main>
//             {/* <Footer /> */}
//         </div>
//     );
// }