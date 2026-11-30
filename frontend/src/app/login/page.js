'use client';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Mail, Lock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Field, SubmitBtn, ServerError, useSearchSuffix } from '@/components/AuthUI';
import { validateLogin } from '@/lib/validators';

function BalothiaPromoIllustration() {
    return (
        <svg
            viewBox="0 0 280 155"
            className="mx-auto w-full max-w-[185px] sm:max-w-[215px] lg:max-w-[245px] select-none drop-shadow-sm"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            {/* Background subtle circle */}
            <circle cx="145" cy="92" r="56" fill="#1C5ED6" opacity="0.65" />

            {/* Sun & Cloud */}
            <circle cx="176" cy="36" r="13" fill="#FFD600" />
            <path
                d="M174 49C168.5 49 164 44.8 164 39.5C164 34.7 167.7 30.7 172.5 30.1C174.5 24.8 179.7 21 185.8 21C193.6 21 200 27.1 200.2 34.8C204.6 35.6 208 39.4 208 44C208 49.2 203.8 53 198.5 53H174V49Z"
                fill="#154BA8"
            />

            {/* Black tag behind red box */}
            <rect x="64" y="65" width="24" height="32" rx="1.5" fill="#1E293B" />
            <path
                d="M72 80V88M72 80L68.5 83.5M72 80L75.5 83.5"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* Red Gift / Toy Box with Heart */}
            <rect x="52" y="92" width="44" height="44" rx="2" fill="#FF5252" />
            <path
                d="M66 123.5C66 123.5 60 119.3 60 115.2C60 113.2 61.6 111.6 63.6 111.6C64.8 111.6 65.8 112.2 66 113C66.2 112.2 67.2 111.6 68.4 111.6C70.4 111.6 72 113.2 72 115.2C72 119.3 66 123.5 66 123.5Z"
                fill="#FFFFFF"
            />

            {/* Yellow Box with Balothia 'B' Logo */}
            <rect x="184" y="96" width="44" height="40" rx="2" fill="#FFD600" />
            {/* Speed lines on left of B */}
            <rect x="187" y="113" width="11" height="2.2" rx="1.1" fill="#1D5BD6" />
            <rect x="190" y="118" width="9" height="2.2" rx="1.1" fill="#1D5BD6" />
            <rect x="186" y="123" width="12" height="2.2" rx="1.1" fill="#1D5BD6" />
            {/* Stylized Italic 'B' for Balothia */}
            <path
                d="M204 107H214.5C218.2 107 220.4 108.8 219.9 111.8C219.5 114 218 115.4 215.9 116C218.5 116.6 219.9 118.4 219.4 121.3C218.8 124.8 215.7 127 211.3 127H200.5L204 107ZM206.7 114.8H212.2C213.9 114.8 215 114 215.3 112.6C215.5 111.3 214.6 110.6 212.9 110.6H207.4L206.7 114.8ZM205.2 123.3H211C212.9 123.3 214.2 122.4 214.5 120.8C214.8 119.2 213.7 118.4 211.8 118.4H206.1L205.2 123.3Z"
                fill="#1D5BD6"
            />

            {/* Laptop Frame */}
            <rect x="92" y="54" width="96" height="76" rx="5" fill="#333333" />
            <rect x="97" y="59" width="86" height="65" rx="2" fill="#E5E7EB" />

            {/* User Avatar inside Laptop */}
            <circle cx="140" cy="83" r="8.5" fill="#B0B7C3" />
            <path
                d="M124 109C124 100.7 131.2 95 140 95C148.8 95 156 100.7 156 109H124Z"
                fill="#B0B7C3"
            />

            {/* Laptop Base */}
            <path
                d="M80 130H200V133C200 134.7 198.7 136 197 136H83C81.3 136 80 134.7 80 133V130Z"
                fill="#F8FAFC"
            />
            <rect x="128" y="130" width="24" height="2" rx="1" fill="#CBD5E1" />

            {/* Bottom Base Shelf Line */}
            <rect x="38" y="136" width="204" height="4" rx="2" fill="#1557C0" />
        </svg>
    );
}

export default function LoginPage() {
    const { login } = useAuth();
    const suffix = useSearchSuffix();
    const [f, setF] = useState({ email: '', password: '' });
    const [touched, setTouched] = useState({});
    const [busy, setBusy] = useState(false);
    const [serverError, setServerError] = useState('');

    const errors = validateLogin(f);

    const bind = (k) => ({
        value: f[k],
        error: touched[k] ? errors[k] : '',
        onChange: (e) => {
            setF((prev) => ({ ...prev, [k]: e.target.value }));
            if (serverError) setServerError('');
        },
        onBlur: () => setTouched((t) => ({ ...t, [k]: true })),
    });

    const submit = async (e) => {
        e.preventDefault();
        setTouched({ email: true, password: true });
        if (Object.keys(errors).length) return;

        setBusy(true);
        setServerError('');
        try {
            const u = await login(f.email.trim(), f.password);
            toast.success(`Welcome back, ${u.name.split(' ')[0]}! 👋`);
        } catch (err) {
            setServerError(err.message || 'Invalid email or password. Please try again.');
            setBusy(false);
        }
    };

    return (
        <div className="flex min-h-[calc(100dvh-116px)] w-full items-center justify-center bg-[#F1F3F6] px-3 py-3 sm:px-6 sm:py-4 lg:px-8">
            <div className="flex w-full max-w-[850px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_2px_16px_rgba(0,0,0,0.12)] md:min-h-[470px] md:flex-row">

                {/* Left Brand Panel (Flipkart-inspired Balothia Panel) */}
                <div className="flex w-full flex-col justify-between bg-[#2874F0] px-5 py-5 text-white sm:px-7 sm:py-6 md:w-[40%] md:px-8 md:py-7">
                    <div>
                        <h1 className="text-[22px] font-semibold leading-tight tracking-wide sm:text-[26px] md:text-[28px]">
                            Login
                        </h1>
                        <p className="mt-2 text-sm leading-snug text-[#DBDBDB] sm:mt-3 sm:text-[15px] md:leading-relaxed">
                            Login to access your orders, exclusive offers, rewards and recommendations
                        </p>
                    </div>

                    <div className="mt-3 pt-1 sm:mt-5 md:mt-6 md:pt-2">
                        <BalothiaPromoIllustration />
                    </div>
                </div>

                {/* Right Login Form Panel */}
                <div className="flex w-full flex-col justify-between px-5 py-5 sm:px-8 sm:py-6 md:w-[60%] md:px-10 md:py-7">
                    <div>
                        <div className="mb-3.5 sm:mb-4">
                            <h2 className="text-lg font-bold text-slate-800 sm:text-xl md:text-2xl">
                                Welcome to Balothia
                            </h2>
                            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                                Enter your credentials to continue shopping
                            </p>
                        </div>

                        {/* Server Error Alert */}
                        <ServerError msg={serverError} />

                        {/* Login Form */}
                        <form onSubmit={submit} noValidate className="mt-2.5 space-y-3.5 sm:mt-3 sm:space-y-4">
                            <Field
                                label="Email Address"
                                icon={Mail}
                                type="email"
                                placeholder="name@example.com"
                                autoComplete="email"
                                autoFocus
                                {...bind('email')}
                            />

                            <div>
                                <Field
                                    label="Password"
                                    icon={Lock}
                                    type="password"
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    {...bind('password')}
                                />
                                <div className="mt-1.5 flex items-center justify-between gap-2">
                                    <span className="text-[11px] text-slate-400 sm:text-xs">
                                        Protected by Balothia Security
                                    </span>
                                    <Link
                                        href="/forgot-password"
                                        className="text-xs font-semibold text-[#2874F0] transition-colors hover:text-blue-800 hover:underline sm:text-sm"
                                    >
                                        Forgot password?
                                    </Link>
                                </div>
                            </div>

                            <p className="text-[11px] leading-snug text-slate-500 sm:text-xs sm:leading-relaxed">
                                By continuing, you agree to Balothia&apos;s{' '}
                                <Link href="/terms" className="font-medium text-[#2874F0] hover:underline">
                                    Terms of Use
                                </Link>{' '}
                                and{' '}
                                <Link href="/privacy" className="font-medium text-[#2874F0] hover:underline">
                                    Privacy Policy
                                </Link>
                                .
                            </p>

                            {/* Submit Button */}
                            <div className="pt-0.5">
                                <SubmitBtn busy={busy}>
                                    {busy ? 'Logging in...' : 'Log In'}
                                </SubmitBtn>
                            </div>
                        </form>
                    </div>

                    {/* Footer Register Link */}
                    <div className="mt-4 border-t border-slate-100 pt-3 text-center sm:mt-5 sm:pt-4">
                        <Link
                            href={`/register${suffix}`}
                            className="text-xs font-semibold text-[#2874F0] transition-colors hover:text-blue-800 hover:underline sm:text-sm"
                        >
                            New to Balothia? Create an account
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
















// 'use client';
// import Link from 'next/link';
// import { useState } from 'react';
// import toast from 'react-hot-toast';
// import { Mail, Lock } from 'lucide-react';
// import { useAuth } from '@/context/AuthContext';
// import { Field, SubmitBtn, ServerError, useSearchSuffix } from '@/components/AuthUI';
// import { validateLogin } from '@/lib/validators';

// function BalothiaPromoIllustration() {
//     return (
//         <svg
//             viewBox="0 0 280 155"
//             className="mx-auto w-full max-w-[250px] select-none drop-shadow-sm"
//             fill="none"
//             xmlns="http://www.w3.org/2000/svg"
//             aria-hidden="true"
//         >
//             {/* Background subtle circle */}
//             <circle cx="145" cy="92" r="56" fill="#1C5ED6" opacity="0.65" />

//             {/* Sun & Cloud */}
//             <circle cx="176" cy="36" r="13" fill="#FFD600" />
//             <path
//                 d="M174 49C168.5 49 164 44.8 164 39.5C164 34.7 167.7 30.7 172.5 30.1C174.5 24.8 179.7 21 185.8 21C193.6 21 200 27.1 200.2 34.8C204.6 35.6 208 39.4 208 44C208 49.2 203.8 53 198.5 53H174V49Z"
//                 fill="#154BA8"
//             />

//             {/* Black tag behind red box */}
//             <rect x="64" y="65" width="24" height="32" rx="1.5" fill="#1E293B" />
//             <path
//                 d="M72 80V88M72 80L68.5 83.5M72 80L75.5 83.5"
//                 stroke="#FFFFFF"
//                 strokeWidth="2.2"
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//             />

//             {/* Red Gift / Toy Box with Heart */}
//             <rect x="52" y="92" width="44" height="44" rx="2" fill="#FF5252" />
//             <path
//                 d="M66 123.5C66 123.5 60 119.3 60 115.2C60 113.2 61.6 111.6 63.6 111.6C64.8 111.6 65.8 112.2 66 113C66.2 112.2 67.2 111.6 68.4 111.6C70.4 111.6 72 113.2 72 115.2C72 119.3 66 123.5 66 123.5Z"
//                 fill="#FFFFFF"
//             />

//             {/* Yellow Box with Balothia 'B' Logo */}
//             <rect x="184" y="96" width="44" height="40" rx="2" fill="#FFD600" />
//             {/* Speed lines on left of B */}
//             <rect x="187" y="113" width="11" height="2.2" rx="1.1" fill="#1D5BD6" />
//             <rect x="190" y="118" width="9" height="2.2" rx="1.1" fill="#1D5BD6" />
//             <rect x="186" y="123" width="12" height="2.2" rx="1.1" fill="#1D5BD6" />
//             {/* Stylized Italic 'B' for Balothia */}
//             <path
//                 d="M204 107H214.5C218.2 107 220.4 108.8 219.9 111.8C219.5 114 218 115.4 215.9 116C218.5 116.6 219.9 118.4 219.4 121.3C218.8 124.8 215.7 127 211.3 127H200.5L204 107ZM206.7 114.8H212.2C213.9 114.8 215 114 215.3 112.6C215.5 111.3 214.6 110.6 212.9 110.6H207.4L206.7 114.8ZM205.2 123.3H211C212.9 123.3 214.2 122.4 214.5 120.8C214.8 119.2 213.7 118.4 211.8 118.4H206.1L205.2 123.3Z"
//                 fill="#1D5BD6"
//             />

//             {/* Laptop Frame */}
//             <rect x="92" y="54" width="96" height="76" rx="5" fill="#333333" />
//             <rect x="97" y="59" width="86" height="65" rx="2" fill="#E5E7EB" />

//             {/* User Avatar inside Laptop */}
//             <circle cx="140" cy="83" r="8.5" fill="#B0B7C3" />
//             <path
//                 d="M124 109C124 100.7 131.2 95 140 95C148.8 95 156 100.7 156 109H124Z"
//                 fill="#B0B7C3"
//             />

//             {/* Laptop Base */}
//             <path
//                 d="M80 130H200V133C200 134.7 198.7 136 197 136H83C81.3 136 80 134.7 80 133V130Z"
//                 fill="#F8FAFC"
//             />
//             <rect x="128" y="130" width="24" height="2" rx="1" fill="#CBD5E1" />

//             {/* Bottom Base Shelf Line */}
//             <rect x="38" y="136" width="204" height="4" rx="2" fill="#1557C0" />
//         </svg>
//     );
// }

// export default function LoginPage() {
//     const { login } = useAuth();
//     const suffix = useSearchSuffix();
//     const [f, setF] = useState({ email: '', password: '' });
//     const [touched, setTouched] = useState({});
//     const [busy, setBusy] = useState(false);
//     const [serverError, setServerError] = useState('');

//     const errors = validateLogin(f);

//     const bind = (k) => ({
//         value: f[k],
//         error: touched[k] ? errors[k] : '',
//         onChange: (e) => {
//             setF((prev) => ({ ...prev, [k]: e.target.value }));
//             if (serverError) setServerError('');
//         },
//         onBlur: () => setTouched((t) => ({ ...t, [k]: true })),
//     });

//     const submit = async (e) => {
//         e.preventDefault();
//         setTouched({ email: true, password: true });
//         if (Object.keys(errors).length) return;

//         setBusy(true);
//         setServerError('');
//         try {
//             const u = await login(f.email.trim(), f.password);
//             toast.success(`Welcome back, ${u.name.split(' ')[0]}! 👋`);
//         } catch (err) {
//             setServerError(err.message || 'Invalid email or password. Please try again.');
//             setBusy(false);
//         }
//     };

//     return (
//         <div className="min-h-[calc(100dvh-var(--header-h,116px))] w-full items-center justify-center bg-[#F1F3F6] px-4 py-8 sm:px-6 lg:px-8">
//             <div className="flex w-full max-w-[850px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_2px_16px_rgba(0,0,0,0.12)] md:min-h-[528px] md:flex-row">

//                 {/* Left Brand Panel (Flipkart-inspired Balothia Panel) */}
//                 <div className="flex w-full flex-col justify-between bg-[#2874F0] px-8 py-9 text-white md:w-[40%]">
//                     <div>
//                         <h1 className="text-[28px] font-semibold leading-tight tracking-wide">
//                             Login
//                         </h1>
//                         <p className="mt-4 text-[16px] leading-relaxed text-[#DBDBDB]">
//                             Login to access your orders, exclusive offers, rewards and recommendations
//                         </p>
//                     </div>

//                     <div className="mt-8 pt-4">
//                         <BalothiaPromoIllustration />
//                     </div>
//                 </div>

//                 {/* Right Login Form Panel */}
//                 <div className="flex w-full flex-col justify-between px-6 py-9 sm:px-10 md:w-[60%]">
//                     <div>
//                         <div className="mb-6">
//                             <h2 className="text-xl font-bold text-slate-800 sm:text-2xl">
//                                 Welcome to Balothia
//                             </h2>
//                             <p className="mt-1 text-sm text-slate-500">
//                                 Enter your credentials to continue shopping
//                             </p>
//                         </div>

//                         {/* Server Error Alert */}
//                         <ServerError msg={serverError} />

//                         {/* Login Form */}
//                         <form onSubmit={submit} noValidate className="mt-4 space-y-5">
//                             <Field
//                                 label="Email Address"
//                                 icon={Mail}
//                                 type="email"
//                                 placeholder="name@example.com"
//                                 autoComplete="email"
//                                 autoFocus
//                                 {...bind('email')}
//                             />

//                             <div>
//                                 <Field
//                                     label="Password"
//                                     icon={Lock}
//                                     type="password"
//                                     placeholder="Enter your password"
//                                     autoComplete="current-password"
//                                     {...bind('password')}
//                                 />
//                                 <div className="mt-2 flex items-center justify-between">
//                                     <span className="text-xs text-slate-400">
//                                         Protected by Balothia Security
//                                     </span>
//                                     <Link
//                                         href="/forgot-password"
//                                         className="text-sm font-semibold text-[#2874F0] transition-colors hover:text-blue-800 hover:underline"
//                                     >
//                                         Forgot password?
//                                     </Link>
//                                 </div>
//                             </div>

//                             <p className="text-xs leading-relaxed text-slate-500">
//                                 By continuing, you agree to Balothia&apos;s{' '}
//                                 <Link href="/terms" className="font-medium text-[#2874F0] hover:underline">
//                                     Terms of Use
//                                 </Link>{' '}
//                                 and{' '}
//                                 <Link href="/privacy" className="font-medium text-[#2874F0] hover:underline">
//                                     Privacy Policy
//                                 </Link>
//                                 .
//                             </p>

//                             {/* Submit Button */}
//                             <div className="pt-1">
//                                 <SubmitBtn busy={busy}>
//                                     {busy ? 'Logging in...' : 'Log In'}
//                                 </SubmitBtn>
//                             </div>
//                         </form>
//                     </div>

//                     {/* Footer Register Link */}
//                     <div className="mt-8 border-t border-slate-100 pt-5 text-center">
//                         <Link
//                             href={`/register${suffix}`}
//                             className="text-sm font-semibold text-[#2874F0] transition-colors hover:text-blue-800 hover:underline"
//                         >
//                             New to Balothia? Create an account
//                         </Link>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// }












// 'use client';
// import Link from 'next/link';
// import { useState } from 'react';
// import toast from 'react-hot-toast';
// import { Mail, Lock } from 'lucide-react';
// import { useAuth } from '@/context/AuthContext';
// import { Field, SubmitBtn, ServerError, useSearchSuffix } from '@/components/AuthUI';
// import { validateLogin } from '@/lib/validators';

// export default function LoginPage() {
//     const { login } = useAuth();
//     const suffix = useSearchSuffix();
//     const [f, setF] = useState({ email: '', password: '' });
//     const [touched, setTouched] = useState({});
//     const [busy, setBusy] = useState(false);
//     const [serverError, setServerError] = useState('');

//     const errors = validateLogin(f);

//     const bind = (k) => ({
//         value: f[k],
//         error: touched[k] ? errors[k] : '',
//         onChange: (e) => {
//             setF((prev) => ({ ...prev, [k]: e.target.value }));
//             if (serverError) setServerError('');
//         },
//         onBlur: () => setTouched((t) => ({ ...t, [k]: true })),
//     });

//     const submit = async (e) => {
//         e.preventDefault();
//         setTouched({ email: true, password: true });
//         if (Object.keys(errors).length) return;

//         setBusy(true);
//         setServerError('');
//         try {
//             const u = await login(f.email.trim(), f.password);
//             toast.success(`Welcome back, ${u.name.split(' ')[0]}! 👋`);
//         } catch (err) {
//             setServerError(err.message || 'Invalid email or password. Please try again.');
//             setBusy(false);
//         }
//     };

//     return (
//         <div className="flex min-h-screen w-full items-center justify-center bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
//             <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50 transition-all duration-300 sm:p-8">
//                 {/* Header Section */}
//                 <div className="mb-6 text-center">
//                     <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
//                         Welcome back 👋
//                     </h1>
//                     <p className="mt-2 text-sm text-slate-600">
//                         Log in to your account and start shopping.
//                     </p>
//                 </div>

//                 {/* Server Error Alert */}
//                 <ServerError msg={serverError} />

//                 {/* Login Form */}
//                 <form onSubmit={submit} noValidate className="space-y-4">
//                     <Field
//                         label="Email Address"
//                         icon={Mail}
//                         type="email"
//                         placeholder="name@example.com"
//                         autoComplete="email"
//                         autoFocus
//                         {...bind('email')}
//                     />

//                     <div>
//                         <Field
//                             label="Password"
//                             icon={Lock}
//                             type="password"
//                             placeholder="Enter your password"
//                             autoComplete="current-password"
//                             {...bind('password')}
//                         />
//                         <div className="mt-2 text-right">
//                             <Link
//                                 href="/forgot-password"
//                                 className="text-sm font-semibold text-blue-700 transition-colors hover:text-blue-800 hover:underline"
//                             >
//                                 Forgot password?
//                             </Link>
//                         </div>
//                     </div>

//                     {/* Submit Button */}
//                     <div className="pt-2">
//                         <SubmitBtn busy={busy}>
//                             {busy ? 'Logging in...' : 'Log In'}
//                         </SubmitBtn>
//                     </div>
//                 </form>

//                 {/* Footer Link */}
//                 <p className="mt-6 text-center text-sm text-slate-600">
//                     New here?{' '}
//                     <Link
//                         href={`/register${suffix}`}
//                         className="font-semibold text-blue-700 transition-colors hover:text-blue-800 hover:underline"
//                     >
//                         Create an account
//                     </Link>
//                 </p>
//             </div>
//         </div>
//     );
// }