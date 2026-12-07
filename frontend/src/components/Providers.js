'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Toaster } from 'react-hot-toast';
import { Snowflake } from 'lucide-react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { LocationProvider } from '@/context/LocationContext';
import { CartProvider } from '@/context/CartContext';
import { safeNext } from '@/lib/validators';
import Header from './Header';
import Footer from './Footer';
// import LoginPrompt from '@/components/LoginPrompt';

// Sign-in pages: open inside the site layout (same header and footer), but a signed-in visitor is redirected away.
const AUTH_PAGES = ['/login', '/register', '/forgot-password'];

// Protected pages: browsing the store needs no account, but these pages do.
const PROTECTED_PAGES = ['/cart', '/checkout', '/orders', '/wishlist', '/profile', '/support', '/order-success'];

const matches = (path, list) => list.some((p) => path === p || path.startsWith(`${p}/`));

function Splash() {
    return (
        <div className="grid min-h-screen place-items-center bg-white">
            <div className="flex flex-col items-center gap-3">
                <Snowflake className="h-12 w-12 animate-spin text-blue-600" style={{ animationDuration: '2.5s' }} />
                <p className="text-sm font-semibold text-[#0b2a5b]">Balothia Refrigeration</p>
            </div>
        </div>
    );
}

function Shell({ children }) {
    const path = usePathname() || '/';
    const router = useRouter();
    const { user, loading } = useAuth();

    const isAuthPage = matches(path, AUTH_PAGES);
    const isProtected = matches(path, PROTECTED_PAGES);
    const isAdmin = path.startsWith('/admin');
    const isDelivery = path.startsWith('/delivery');

    useEffect(() => {
        if (loading) return;

        if (!user && (isProtected || isAdmin || isDelivery)) {
            const next = path !== '/' ? `?next=${encodeURIComponent(path + window.location.search)}` : '';
            router.replace(`/login${next}`);
        } else if (user && isAuthPage) {
            // After login, each role lands on its own home: admin on the admin panel, a delivery partner on their dashboard, a customer on the store.
            const next = safeNext(new URLSearchParams(window.location.search).get('next'));
            router.replace(next || (user.role === 'admin' ? '/admin' : user.role === 'delivery' ? '/delivery' : '/'));
        } else if (user && isAdmin && user.role !== 'admin') {
            // A non-admin can never open the admin panel; send them to their own area instead.
            router.replace(user.role === 'delivery' ? '/delivery' : '/');
        } else if (user && isDelivery && user.role !== 'delivery') {
            // Only a delivery partner can open the delivery dashboard.
            router.replace(user.role === 'admin' ? '/admin' : '/');
        }
    }, [loading, user, isProtected, isAuthPage, isAdmin, isDelivery, path, router]);

    // Wait for the check above before rendering a protected page, the admin panel, the delivery dashboard, or the sign-in pages to a signed-in visitor.
    if (loading) return <Splash />;
    if (!user && (isProtected || isAdmin || isDelivery)) return <Splash />;
    if (user && isAuthPage) return <Splash />;
    if (user && isAdmin && user.role !== 'admin') return <Splash />;
    if (user && isDelivery && user.role !== 'delivery') return <Splash />;

    // The login popup is for the storefront only. Admin, delivery and sign-in pages do not need it.
    // const showLoginPrompt = !isAdmin && !isDelivery && !isAuthPage;

    return (
        <>
            {!isAdmin && !isDelivery && <Header />}
            <main className="min-h-[60vh]">{children}</main>
            {!isAdmin && !isDelivery && <Footer />}
            {/* {showLoginPrompt && <LoginPrompt />} */}
        </>
    );
}

export default function Providers({ children }) {
    return (
        <AuthProvider>
            <LocationProvider>
                <CartProvider>
                    <Toaster position="top-center" />
                    <Shell>{children}</Shell>
                </CartProvider>
            </LocationProvider>
        </AuthProvider>
    );
}





// 'use client';
// import { useEffect } from 'react';
// import { usePathname, useRouter } from 'next/navigation';
// import { Toaster } from 'react-hot-toast';
// import { Snowflake } from 'lucide-react';
// import { AuthProvider, useAuth } from '@/context/AuthContext';
// import { LocationProvider } from '@/context/LocationContext';
// import { CartProvider } from '@/context/CartContext';
// import { safeNext } from '@/lib/validators';
// import Header from './Header';
// import Footer from './Footer';

// // Sign-in pages: open inside the site layout (same header and footer), but a signed-in visitor is redirected away.
// const AUTH_PAGES = ['/login', '/register', '/forgot-password'];

// // Protected pages: browsing the store needs no account, but these pages do.
// const PROTECTED_PAGES = ['/cart', '/checkout', '/orders', '/wishlist', '/profile', '/support', '/order-success'];

// const matches = (path, list) => list.some((p) => path === p || path.startsWith(`${p}/`));

// function Splash() {
//     return (
//         <div className="grid min-h-screen place-items-center bg-white">
//             <div className="flex flex-col items-center gap-3">
//                 <Snowflake className="h-12 w-12 animate-spin text-blue-600" style={{ animationDuration: '2.5s' }} />
//                 <p className="text-sm font-semibold text-[#0b2a5b]">Balothia Refrigeration</p>
//             </div>
//         </div>
//     );
// }

// function Shell({ children }) {
//     const path = usePathname();
//     const router = useRouter();
//     const { user, loading } = useAuth();

//     const isAuthPage = matches(path, AUTH_PAGES);
//     const isProtected = matches(path, PROTECTED_PAGES);
//     const isAdmin = path.startsWith('/admin');
//     const isDelivery = path.startsWith('/delivery');

//     useEffect(() => {
//         if (loading) return;

//         if (!user && (isProtected || isAdmin || isDelivery)) {
//             const next = path !== '/' ? `?next=${encodeURIComponent(path + window.location.search)}` : '';
//             router.replace(`/login${next}`);
//         } else if (user && isAuthPage) {
//             // After login, each role lands on its own home: admin on the admin panel, a delivery partner on their dashboard, a customer on the store.
//             const next = safeNext(new URLSearchParams(window.location.search).get('next'));
//             router.replace(next || (user.role === 'admin' ? '/admin' : user.role === 'delivery' ? '/delivery' : '/'));
//         } else if (user && isAdmin && user.role !== 'admin') {
//             // A non-admin can never open the admin panel; send them to their own area instead.
//             router.replace(user.role === 'delivery' ? '/delivery' : '/');
//         } else if (user && isDelivery && user.role !== 'delivery') {
//             // Only a delivery partner can open the delivery dashboard.
//             router.replace(user.role === 'admin' ? '/admin' : '/');
//         }
//     }, [loading, user, isProtected, isAuthPage, isAdmin, isDelivery, path, router]);

//     // Wait for the check above before rendering a protected page, the admin panel, the delivery dashboard, or the sign-in pages to a signed-in visitor.
//     if (loading) return <Splash />;
//     if (!user && (isProtected || isAdmin || isDelivery)) return <Splash />;
//     if (user && isAuthPage) return <Splash />;
//     if (user && isAdmin && user.role !== 'admin') return <Splash />;
//     if (user && isDelivery && user.role !== 'delivery') return <Splash />;

//     return (
//         <>
//             {!isAdmin && !isDelivery && <Header />}
//             <main className="min-h-[60vh]">{children}</main>
//             {!isAdmin && !isDelivery && <Footer />}
//         </>
//     );
// }

// export default function Providers({ children }) {
//     return (
//         <AuthProvider>
//             <LocationProvider>
//                 <CartProvider>
//                     <Toaster position="top-center" />
//                     <Shell>{children}</Shell>
//                 </CartProvider>
//             </LocationProvider>
//         </AuthProvider>
//     );
// }









// 'use client';
// import { useEffect } from 'react';
// import { usePathname, useRouter } from 'next/navigation';
// import { Toaster } from 'react-hot-toast';
// import { Snowflake } from 'lucide-react';
// import { AuthProvider, useAuth } from '@/context/AuthContext';
// import { LocationProvider } from '@/context/LocationContext';
// import { CartProvider } from '@/context/CartContext';
// import { safeNext } from '@/lib/validators';
// import Header from './Header';
// import Footer from './Footer';

// // Sign-in pages: open inside the site layout (same header and footer), but a signed-in visitor is redirected away.
// const AUTH_PAGES = ['/login', '/register', '/forgot-password'];

// // Protected pages: browsing the store needs no account, but these pages do.
// const PROTECTED_PAGES = ['/cart', '/checkout', '/orders', '/wishlist', '/profile', '/support', '/order-success'];

// const matches = (path, list) => list.some((p) => path === p || path.startsWith(`${p}/`));

// function Splash() {
//     return (
//         <div className="grid min-h-screen place-items-center bg-white">
//             <div className="flex flex-col items-center gap-3">
//                 <Snowflake className="h-12 w-12 animate-spin text-blue-600" style={{ animationDuration: '2.5s' }} />
//                 <p className="text-sm font-semibold text-[#0b2a5b]">Balothia Toys & Dolls</p>
//             </div>
//         </div>
//     );
// }

// function Shell({ children }) {
//     const path = usePathname();
//     const router = useRouter();
//     const { user, loading } = useAuth();

//     const isAuthPage = matches(path, AUTH_PAGES);
//     const isProtected = matches(path, PROTECTED_PAGES);
//     const isAdmin = path.startsWith('/admin');

//     useEffect(() => {
//         if (loading) return;
//         if (!user && (isProtected || isAdmin)) {
//             const next = path !== '/' ? `?next=${encodeURIComponent(path + window.location.search)}` : '';
//             router.replace(`/login${next}`);
//         } else if (user && isAuthPage) {
//             const next = safeNext(new URLSearchParams(window.location.search).get('next'));
//             router.replace(next || (user.role === 'admin' ? '/admin' : user.role === 'delivery' ? '/delivery' : '/'));
//         } else if (user && isAdmin && user.role !== 'admin') {
//             router.replace('/');
//         }
//     }, [loading, user, isProtected, isAuthPage, isAdmin, path, router]);

//     // Wait for the check above before rendering a protected page, the admin panel, or the sign-in pages to a signed-in visitor.
//     if (loading) return <Splash />;
//     if (!user && (isProtected || isAdmin)) return <Splash />;
//     if (user && isAuthPage) return <Splash />;
//     if (user && isAdmin && user.role !== 'admin') return <Splash />;

//     return (
//         <>
//             {!isAdmin && <Header />}
//             <main className="min-h-[60vh]">{children}</main>
//             {!isAdmin && <Footer />}
//         </>
//     );
// }

// export default function Providers({ children }) {
//     return (
//         <AuthProvider>
//             <LocationProvider>
//                 <CartProvider>
//                     <Toaster position="top-center" />
//                     <Shell>{children}</Shell>
//                 </CartProvider>
//             </LocationProvider>
//         </AuthProvider>
//     );
// }











// 'use client';
// import { useEffect } from 'react';
// import { usePathname, useRouter } from 'next/navigation';
// import { Toaster } from 'react-hot-toast';
// import { Snowflake } from 'lucide-react';
// import { AuthProvider, useAuth } from '@/context/AuthContext';
// import { CartProvider } from '@/context/CartContext';
// import { LocationProvider } from '@/context/LocationContext';
// import { safeNext } from '@/lib/validators';
// import Header from './Header';
// import Footer from './Footer';

// // Sign-in pages: shown on their own, without the header and footer.
// const AUTH_PAGES = ['/login', '/register', '/forgot-password'];

// // Open pages: anyone can read them, even before signing in.
// // Payment providers such as Razorpay require these pages to be publicly visible.
// const OPEN_PAGES = ['/policies', '/contact', '/blogs'];

// const matches = (path, list) => list.some((p) => path === p || path.startsWith(`${p}/`));

// function Splash() {
//     return (
//         <div className="grid min-h-screen place-items-center bg-white">
//             <div className="flex flex-col items-center gap-3">
//                 <Snowflake className="h-12 w-12 animate-spin text-blue-600" style={{ animationDuration: '2.5s' }} />
//                 <p className="text-sm font-semibold text-[#0b2a5b]">Balothia Toys & Dolls</p>
//             </div>
//         </div>
//     );
// }

// function Shell({ children }) {
//     const path = usePathname();
//     const router = useRouter();
//     const { user, loading } = useAuth();

//     const isAuthPage = matches(path, AUTH_PAGES);
//     const isOpen = matches(path, OPEN_PAGES);
//     const isAdmin = path.startsWith('/admin');

//     useEffect(() => {
//         if (loading) return;
//         if (!user && !isAuthPage && !isOpen) {
//             const back = path !== '/' ? `?next=${encodeURIComponent(path + window.location.search)}` : '';
//             router.replace(`/login${back}`);
//         } else if (user && isAuthPage) {
//             const next = safeNext(new URLSearchParams(window.location.search).get('next'));
//             router.replace(next || (user.role === 'admin' ? '/admin' : '/'));
//         }
//     }, [loading, user, isAuthPage, isOpen, path, router]);

//     // Nothing is shown until the visitor is signed in, except the sign-in pages and the open pages.
//     if (loading || (!user && !isAuthPage && !isOpen) || (user && isAuthPage)) return <Splash />;
//     if (isAuthPage) return <>{children}</>;

//     return (
//         <>
//             {!isAdmin && <Header />}
//             <main className="min-h-[60vh]">{children}</main>
//             {!isAdmin && <Footer />}
//         </>
//     );
// }

// export default function Providers({ children }) {
//     return (
//         <AuthProvider>
//             <CartProvider>
//                 <LocationProvider>
//                     <Toaster position="top-center" />
//                     <Shell>{children}</Shell>
//                 </LocationProvider>
//             </CartProvider>
//         </AuthProvider>
//     );
// }
