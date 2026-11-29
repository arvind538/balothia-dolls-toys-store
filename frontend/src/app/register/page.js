'use client';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { User, Mail, Lock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Field, SubmitBtn, ServerError, PasswordStrength, useSearchSuffix } from '@/components/AuthUI';
import { validateRegister } from '@/lib/validators';

function BalothiaPromoIllustration() {
    return (
        <svg
            viewBox="0 0 280 155"
            className="mx-auto w-full max-w-[200px] select-none drop-shadow-sm sm:max-w-[230px] md:max-w-[250px]"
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

export default function RegisterPage() {
    const { register } = useAuth();
    const suffix = useSearchSuffix();
    const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '', terms: false });
    const [touched, setTouched] = useState({});
    const [busy, setBusy] = useState(false);
    const [serverError, setServerError] = useState('');

    const errors = validateRegister(f);

    const bind = (k, tf = (v) => v) => ({
        value: f[k],
        error: touched[k] ? errors[k] : '',
        onChange: (e) => {
            setF((prev) => ({ ...prev, [k]: tf(e.target.value) }));
            if (serverError) setServerError('');
        },
        onBlur: () => setTouched((t) => ({ ...t, [k]: true })),
    });

    const submit = async (e) => {
        e.preventDefault();
        setTouched({ name: true, email: true, phone: true, password: true, confirm: true, terms: true });
        if (Object.keys(errors).length) return;

        setBusy(true);
        setServerError('');
        try {
            const u = await register({
                name: f.name.trim(),
                email: f.email.trim(),
                phone: f.phone,
                password: f.password,
            });
            toast.success(`Account created successfully! Welcome, ${u.name.split(' ')[0]} 🎉`);
        } catch (err) {
            setServerError(err.message || 'Something went wrong. Please try again.');
            setBusy(false);
        }
    };

    return (
        <div className="flex min-h-[calc(100vh-120px)] w-full items-center justify-center bg-[#F1F3F6] px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
            <div className="flex w-full max-w-[920px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_2px_16px_rgba(0,0,0,0.12)] md:min-h-[560px] md:flex-row">

                {/* Left Brand Panel (Responsive for Mobile, Tablet & Desktop) */}
                <div className="flex w-full flex-col justify-between bg-[#2874F0] px-6 py-7 text-white sm:px-8 sm:py-9 md:w-[38%]">
                    <div>
                        <h1 className="text-2xl font-semibold leading-tight tracking-wide sm:text-[28px]">
                            Looks like you&apos;re new here!
                        </h1>
                        <p className="mt-3 text-sm leading-relaxed text-[#DBDBDB] sm:mt-4 sm:text-[15px] md:text-[16px]">
                            Sign up with your details to explore smart learning toys, track orders and unlock exclusive rewards
                        </p>
                    </div>

                    <div className="mt-6 pt-2 sm:mt-8 sm:pt-4">
                        <BalothiaPromoIllustration />
                    </div>
                </div>

                {/* Right Registration Form Panel */}
                <div className="flex w-full flex-col justify-between px-6 py-7 sm:px-9 sm:py-8 md:w-[62%]">
                    <div>
                        <div className="mb-5 text-center sm:text-left">
                            <h2 className="text-xl font-bold text-slate-800 sm:text-2xl">
                                Create your Balothia account
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Sign up in seconds and start shopping
                            </p>
                        </div>

                        {/* Server Error Alert */}
                        <ServerError msg={serverError} />

                        {/* Registration Form */}
                        <form onSubmit={submit} noValidate className="mt-4 space-y-4">
                            <Field
                                label="Full Name"
                                icon={User}
                                placeholder="Enter your full name"
                                autoComplete="name"
                                autoFocus
                                {...bind('name')}
                            />

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field
                                    label="Email Address"
                                    icon={Mail}
                                    type="email"
                                    placeholder="name@example.com"
                                    autoComplete="email"
                                    {...bind('email')}
                                />

                                <Field
                                    label="Mobile Number"
                                    prefix="+91"
                                    type="tel"
                                    inputMode="numeric"
                                    placeholder="10-digit mobile number"
                                    autoComplete="tel-national"
                                    {...bind('phone', (v) => v.replace(/\D/g, '').slice(0, 10))}
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field
                                    label="Password"
                                    icon={Lock}
                                    type="password"
                                    placeholder="At least 8 characters"
                                    autoComplete="new-password"
                                    {...bind('password')}
                                />

                                <Field
                                    label="Confirm Password"
                                    icon={Lock}
                                    type="password"
                                    placeholder="Re-enter password"
                                    autoComplete="new-password"
                                    {...bind('confirm')}
                                />
                            </div>

                            {/* Password Strength Bar */}
                            {f.password && (
                                <div className="-mt-1">
                                    <PasswordStrength value={f.password} />
                                </div>
                            )}

                            {/* Terms & Conditions */}
                            <div className="pt-1">
                                <label className="flex cursor-pointer select-none items-start gap-2.5 text-xs text-slate-600 sm:text-sm">
                                    <input
                                        type="checkbox"
                                        checked={f.terms}
                                        onChange={(e) => {
                                            setF((prev) => ({ ...prev, terms: e.target.checked }));
                                            setTouched((t) => ({ ...t, terms: true }));
                                        }}
                                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-[#2874F0] transition focus:ring-[#2874F0]"
                                    />
                                    <span className="leading-snug">
                                        I agree to the{' '}
                                        <Link href="/terms" className="font-medium text-[#2874F0] hover:underline">
                                            Terms &amp; Conditions
                                        </Link>{' '}
                                        and{' '}
                                        <Link href="/privacy" className="font-medium text-[#2874F0] hover:underline">
                                            Privacy Policy
                                        </Link>
                                        .
                                    </span>
                                </label>
                                {touched.terms && errors.terms && (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">{errors.terms}</p>
                                )}
                            </div>

                            {/* Submit Button */}
                            <div className="pt-1">
                                <SubmitBtn busy={busy}>
                                    {busy ? 'Creating your account...' : 'Create Account'}
                                </SubmitBtn>
                            </div>
                        </form>
                    </div>

                    {/* Footer Link */}
                    <div className="mt-6 border-t border-slate-100 pt-4 text-center">
                        <Link
                            href={`/login${suffix}`}
                            className="text-sm font-semibold text-[#2874F0] transition-colors hover:text-blue-800 hover:underline"
                        >
                            Existing User? Log in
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
// import { User, Mail, Lock } from 'lucide-react';
// import { useAuth } from '@/context/AuthContext';
// import { Field, SubmitBtn, ServerError, PasswordStrength, useSearchSuffix } from '@/components/AuthUI';
// import { validateRegister } from '@/lib/validators';

// export default function RegisterPage() {
//     const { register } = useAuth();
//     const suffix = useSearchSuffix();
//     const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '', terms: false });
//     const [touched, setTouched] = useState({});
//     const [busy, setBusy] = useState(false);
//     const [serverError, setServerError] = useState('');

//     const errors = validateRegister(f);

//     const bind = (k, tf = (v) => v) => ({
//         value: f[k],
//         error: touched[k] ? errors[k] : '',
//         onChange: (e) => {
//             setF((prev) => ({ ...prev, [k]: tf(e.target.value) }));
//             if (serverError) setServerError('');
//         },
//         onBlur: () => setTouched((t) => ({ ...t, [k]: true })),
//     });

//     const submit = async (e) => {
//         e.preventDefault();
//         setTouched({ name: true, email: true, phone: true, password: true, confirm: true, terms: true });
//         if (Object.keys(errors).length) return;

//         setBusy(true);
//         setServerError('');
//         try {
//             const u = await register({
//                 name: f.name.trim(),
//                 email: f.email.trim(),
//                 phone: f.phone,
//                 password: f.password,
//             });
//             toast.success(`Account created successfully! Welcome, ${u.name.split(' ')[0]} 🎉`);
//         } catch (err) {
//             setServerError(err.message || 'Something went wrong. Please try again.');
//             setBusy(false);
//         }
//     };

//     return (
//         <div className="flex min-h-screen w-full items-center justify-center bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
//             <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50 transition-all duration-300 sm:p-8">
//                 {/* Header Section */}
//                 <div className="mb-6 text-center">
//                     <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
//                         Create your account
//                     </h1>
//                     <p className="mt-2 text-sm text-slate-600">
//                         Sign up in seconds and start exploring smart learning toys.
//                     </p>
//                 </div>

//                 {/* Server Error Alert */}
//                 <ServerError msg={serverError} />

//                 {/* Registration Form */}
//                 <form onSubmit={submit} noValidate className="space-y-4">
//                     <Field
//                         label="Full Name"
//                         icon={User}
//                         placeholder="Enter your full name"
//                         autoComplete="name"
//                         autoFocus
//                         {...bind('name')}
//                     />

//                     <Field
//                         label="Email Address"
//                         icon={Mail}
//                         type="email"
//                         placeholder="name@example.com"
//                         autoComplete="email"
//                         {...bind('email')}
//                     />

//                     <Field
//                         label="Mobile Number"
//                         prefix="+91"
//                         type="tel"
//                         inputMode="numeric"
//                         placeholder="Enter your 10-digit mobile number"
//                         autoComplete="tel-national"
//                         {...bind('phone', (v) => v.replace(/\D/g, '').slice(0, 10))}
//                     />

//                     <div className="space-y-1.5">
//                         <Field
//                             label="Password"
//                             icon={Lock}
//                             type="password"
//                             placeholder="At least 8 characters"
//                             autoComplete="new-password"
//                             {...bind('password')}
//                         />
//                         <PasswordStrength value={f.password} />
//                     </div>

//                     <Field
//                         label="Confirm Password"
//                         icon={Lock}
//                         type="password"
//                         placeholder="Re-enter your password"
//                         autoComplete="new-password"
//                         {...bind('confirm')}
//                     />

//                     {/* Terms & Conditions */}
//                     <div className="pt-1">
//                         <label className="flex cursor-pointer select-none items-start gap-2.5 text-sm text-slate-600">
//                             <input
//                                 type="checkbox"
//                                 checked={f.terms}
//                                 onChange={(e) => {
//                                     setF((prev) => ({ ...prev, terms: e.target.checked }));
//                                     setTouched((t) => ({ ...t, terms: true }));
//                                 }}
//                                 className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 transition focus:ring-blue-500"
//                             />
//                             <span className="leading-snug">
//                                 I agree to the{' '}
//                                 <Link href="/terms" className="font-medium text-blue-700 hover:underline">
//                                     Terms &amp; Conditions
//                                 </Link>{' '}
//                                 and{' '}
//                                 <Link href="/privacy" className="font-medium text-blue-700 hover:underline">
//                                     Privacy Policy
//                                 </Link>
//                                 .
//                             </span>

//                             {/* I agree to the{' '}
//                             <Link href="/policies/terms-and-conditions" target="_blank" className="font-semibold text-blue-700 hover:underline">Terms &amp; Conditions</Link>{' '}
//                             and the{' '}
//                             <Link href="/policies/privacy-policy" target="_blank" className="font-semibold text-blue-700 hover:underline">Privacy Policy</Link>. */}
//                         </label>
//                         {touched.terms && errors.terms && (
//                             <p className="mt-1.5 text-xs font-medium text-red-600">{errors.terms}</p>
//                         )}
//                     </div>

//                     {/* Submit Button */}
//                     <div className="pt-2">
//                         <SubmitBtn busy={busy}>
//                             {busy ? 'Creating your account...' : 'Create Account'}
//                         </SubmitBtn>
//                     </div>
//                 </form>

//                 {/* Footer Link */}
//                 <p className="mt-6 text-center text-sm text-slate-600">
//                     Already have an account?{' '}
//                     <Link
//                         href={`/login${suffix}`}
//                         className="font-semibold text-blue-700 transition-colors hover:text-blue-800 hover:underline"
//                     >
//                         Log in
//                     </Link>
//                 </p>
//             </div>
//         </div>
//     );
// }