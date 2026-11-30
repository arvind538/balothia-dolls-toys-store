'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Mail, Lock, ArrowLeft, CheckCircle2, Info } from 'lucide-react';
import { api } from '@/lib/api';
import { Field, SubmitBtn, ServerError, PasswordStrength, OtpInput } from '@/components/AuthUI';
import { isEmail, pwError } from '@/lib/validators';

const maskEmail = (e) => e.replace(/(.{2}).*(@.*)/, '$1***$2');
const EMPTY_OTP = () => Array(6).fill('');

function BalothiaPromoIllustration() {
    return (
        <svg
            viewBox="0 0 280 155"
            className="mx-auto w-full max-w-[180px] select-none drop-shadow-sm sm:max-w-[210px] md:max-w-[240px]"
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

function Steps({ step }) {
    return (
        <div className="mb-4 flex items-center justify-center gap-2 sm:justify-start">
            {[1, 2, 3].map((n) => (
                <div key={n} className="flex items-center gap-2">
                    <span
                        className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold transition-colors duration-300 ${step >= n ? 'bg-[#2874F0] text-white' : 'bg-slate-200 text-slate-500'
                            }`}
                    >
                        {n}
                    </span>
                    {n < 3 && (
                        <span
                            className={`h-0.5 w-7 rounded transition-colors duration-300 sm:w-9 ${step > n ? 'bg-[#2874F0]' : 'bg-slate-200'
                                }`}
                        />
                    )}
                </div>
            ))}
        </div>
    );
}

export default function ForgotPasswordPage() {
    const router = useRouter();
    const [step, setStep] = useState(1); // 1: email, 2: otp, 3: new password, 4: done
    const [email, setEmail] = useState('');
    const [emailTouched, setEmailTouched] = useState(false);
    const [otp, setOtp] = useState(EMPTY_OTP());
    const [resetToken, setResetToken] = useState('');
    const [pw, setPw] = useState({ password: '', confirm: '' });
    const [touched, setTouched] = useState({});
    const [busy, setBusy] = useState(false);
    const [serverError, setServerError] = useState('');
    const [devOtp, setDevOtp] = useState('');
    const [cool, setCool] = useState(0);

    useEffect(() => {
        if (cool <= 0) return;
        const t = setTimeout(() => setCool((c) => c - 1), 1000);
        return () => clearTimeout(t);
    }, [cool]);

    const emailErr = !email.trim()
        ? 'Please enter your registered email address.'
        : !isEmail(email)
            ? 'Please enter a valid email address (for example, name@example.com).'
            : '';

    const pwErrors = {
        password: pwError(pw.password),
        confirm: !pw.confirm
            ? 'Please confirm your new password.'
            : pw.confirm !== pw.password
                ? 'The passwords you entered do not match.'
                : '',
    };

    const sendOtp = async (e) => {
        e?.preventDefault();
        setEmailTouched(true);
        if (emailErr) return;

        setBusy(true);
        setServerError('');
        try {
            const d = await api('/auth/forgot-password', {
                method: 'POST',
                body: { email: email.trim() },
                auth: false,
            });
            setDevOtp(d.devOtp || '');
            setOtp(EMPTY_OTP());
            setStep(2);
            setCool(30);
            toast.success('A 6-digit verification OTP has been sent to your email.');
        } catch (err) {
            setServerError(err.message || 'Unable to send OTP right now. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    const verify = async (e) => {
        e.preventDefault();
        const code = otp.join('');
        if (code.length < 6) {
            return setServerError('Please enter all 6 digits of your verification OTP.');
        }

        setBusy(true);
        setServerError('');
        try {
            const d = await api('/auth/verify-otp', {
                method: 'POST',
                body: { email: email.trim(), otp: code },
                auth: false,
            });
            setResetToken(d.resetToken);
            setStep(3);
        } catch (err) {
            setServerError(err.message || 'The OTP entered is invalid or expired. Please try again.');
            setOtp(EMPTY_OTP());
        } finally {
            setBusy(false);
        }
    };

    const reset = async (e) => {
        e.preventDefault();
        setTouched({ password: true, confirm: true });
        if (pwErrors.password || pwErrors.confirm) return;

        setBusy(true);
        setServerError('');
        try {
            await api('/auth/reset-password', {
                method: 'POST',
                body: { email: email.trim(), resetToken, password: pw.password },
                auth: false,
            });
            setStep(4);
            toast.success('Your password has been reset successfully.');
        } catch (err) {
            setServerError(err.message || 'Unable to reset your password. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    const titles = {
        1: [
            'Recover Your Account',
            'Enter your registered email address and we will send you a 6-digit verification code.',
        ],
        2: [
            'Verify Your OTP',
            `We have sent a 6-digit one-time password to ${maskEmail(email)}. It remains valid for 10 minutes.`,
        ],
        3: [
            'Create a New Password',
            'Choose a strong password that you have not used recently to keep your account safe.',
        ],
        4: [
            'Password Reset Complete',
            'Your password has been updated. You can now sign in with your new credentials.',
        ],
    };

    return (
        <div className="flex min-h-[calc(100dvh-116px)] w-full items-center justify-center bg-[#F1F3F6] px-3 py-3 sm:px-6 sm:py-4 lg:px-8">
            <div className="flex w-full max-w-[850px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_2px_16px_rgba(0,0,0,0.12)] md:min-h-[465px] md:flex-row">

                {/* Left Brand Panel (Responsive for Mobile, Tablet & Desktop) */}
                <div className="flex w-full flex-col justify-between bg-[#2874F0] px-5 py-5 text-white sm:px-7 sm:py-6 md:w-[40%] md:px-8 md:py-7">
                    <div>
                        <h1 className="text-[22px] font-semibold leading-tight tracking-wide sm:text-[26px] md:text-[28px]">
                            Forgot Password
                        </h1>
                        <p className="mt-2 text-sm leading-snug text-[#DBDBDB] sm:mt-3 sm:text-[15px] md:leading-relaxed">
                            Reset your password securely to regain access to your orders, wishlist, and member offers.
                        </p>
                    </div>

                    <div className="mt-3 pt-1 sm:mt-5 md:mt-6 md:pt-2">
                        <BalothiaPromoIllustration />
                    </div>
                </div>

                {/* Right Form Panel */}
                <div className="flex w-full flex-col justify-between px-5 py-5 sm:px-8 sm:py-6 md:w-[60%] md:px-10 md:py-7">
                    <div>
                        {/* Step Header */}
                        <div className="mb-3.5 text-center sm:mb-4 sm:text-left">
                            <h2 className="text-lg font-bold text-slate-800 sm:text-xl md:text-2xl">
                                {titles[step][0]}
                            </h2>
                            <p className="mt-1 text-xs leading-snug text-slate-500 sm:text-sm">
                                {titles[step][1]}
                            </p>
                        </div>

                        {/* Progress Indicator */}
                        {step < 4 && <Steps step={step} />}

                        {/* Server Error Alert */}
                        <ServerError msg={serverError} />

                        {/* Step 1: Email Input */}
                        {step === 1 && (
                            <form onSubmit={sendOtp} noValidate className="mt-2 space-y-4">
                                <Field
                                    label="Email Address"
                                    icon={Mail}
                                    type="email"
                                    placeholder="name@example.com"
                                    autoComplete="email"
                                    autoFocus
                                    value={email}
                                    error={emailTouched ? emailErr : ''}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        if (serverError) setServerError('');
                                    }}
                                    onBlur={() => setEmailTouched(true)}
                                />
                                <div className="pt-0.5">
                                    <SubmitBtn busy={busy}>
                                        {busy ? 'Sending OTP...' : 'Send Verification OTP'}
                                    </SubmitBtn>
                                </div>
                            </form>
                        )}

                        {/* Step 2: OTP Verification */}
                        {step === 2 && (
                            <form onSubmit={verify} className="mt-2 space-y-4">
                                {devOtp && (
                                    <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">
                                        <Info size={15} className="mt-0.5 shrink-0" />
                                        <span>
                                            Development mode active: Your verification OTP is{' '}
                                            <b className="text-sm tracking-widest">{devOtp}</b>.
                                        </span>
                                    </div>
                                )}

                                <OtpInput
                                    value={otp}
                                    onChange={(v) => {
                                        setOtp(v);
                                        if (serverError) setServerError('');
                                    }}
                                    hasError={!!serverError}
                                />

                                <div className="pt-0.5">
                                    <SubmitBtn busy={busy}>
                                        {busy ? 'Verifying OTP...' : 'Verify and Continue'}
                                    </SubmitBtn>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs sm:text-sm">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setStep(1);
                                            setServerError('');
                                        }}
                                        className="text-slate-500 transition-colors hover:text-slate-800"
                                    >
                                        Change email address
                                    </button>
                                    {cool > 0 ? (
                                        <span className="text-slate-500">Resend available in {cool}s</span>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={sendOtp}
                                            className="font-semibold text-[#2874F0] transition-colors hover:text-blue-800 hover:underline disabled:opacity-50"
                                        >
                                            Resend OTP
                                        </button>
                                    )}
                                </div>
                            </form>
                        )}

                        {/* Step 3: Reset Password */}
                        {step === 3 && (
                            <form onSubmit={reset} noValidate className="mt-2 space-y-3.5">
                                <div className="space-y-1">
                                    <Field
                                        label="New Password"
                                        icon={Lock}
                                        type="password"
                                        placeholder="Create a strong password"
                                        autoComplete="new-password"
                                        autoFocus
                                        value={pw.password}
                                        error={touched.password ? pwErrors.password : ''}
                                        onChange={(e) => {
                                            setPw((prev) => ({ ...prev, password: e.target.value }));
                                            if (serverError) setServerError('');
                                        }}
                                        onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                                    />
                                    <PasswordStrength value={pw.password} />
                                </div>

                                <Field
                                    label="Confirm Password"
                                    icon={Lock}
                                    type="password"
                                    placeholder="Re-enter your new password"
                                    autoComplete="new-password"
                                    value={pw.confirm}
                                    error={touched.confirm ? pwErrors.confirm : ''}
                                    onChange={(e) => setPw((prev) => ({ ...prev, confirm: e.target.value }))}
                                    onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
                                />

                                <div className="pt-1">
                                    <SubmitBtn busy={busy}>
                                        {busy ? 'Updating Password...' : 'Reset Password'}
                                    </SubmitBtn>
                                </div>
                            </form>
                        )}

                        {/* Step 4: Success */}
                        {step === 4 && (
                            <div className="space-y-4 py-3 text-center">
                                <CheckCircle2 className="mx-auto h-14 w-14 text-green-600" />
                                <p className="text-xs text-slate-600 sm:text-sm">
                                    Your account security is updated. Please sign in with your new password to continue.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => router.push('/login')}
                                    className="w-full rounded-xl bg-[#2874F0] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                                >
                                    Proceed to Log In
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Footer Link */}
                    {step < 4 && (
                        <div className="mt-4 border-t border-slate-100 pt-3 text-center sm:mt-5 sm:pt-4">
                            <Link
                                href="/login"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2874F0] transition-colors hover:text-blue-800 hover:underline sm:text-sm"
                            >
                                <ArrowLeft size={14} /> Back to Log In
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}




// 'use client';
// import Link from 'next/link';
// import { useRouter } from 'next/navigation';
// import { useEffect, useState } from 'react';
// import toast from 'react-hot-toast';
// import { Mail, Lock, ArrowLeft, CheckCircle2, Info } from 'lucide-react';
// import { api } from '@/lib/api';
// import { Field, SubmitBtn, ServerError, PasswordStrength, OtpInput } from '@/components/AuthUI';
// import { isEmail, pwError } from '@/lib/validators';

// const maskEmail = (e) => e.replace(/(.{2}).*(@.*)/, '$1***$2');
// const EMPTY_OTP = () => Array(6).fill('');

// function BalothiaPromoIllustration() {
//     return (
//         <svg
//             viewBox="0 0 280 155"
//             className="mx-auto w-full max-w-[210px] select-none drop-shadow-sm sm:max-w-[235px] md:max-w-[250px]"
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

// function Steps({ step }) {
//     return (
//         <div className="mb-6 flex items-center justify-center gap-2 sm:justify-start">
//             {[1, 2, 3].map((n) => (
//                 <div key={n} className="flex items-center gap-2">
//                     <span
//                         className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold transition-colors duration-300 ${step >= n ? 'bg-[#2874F0] text-white' : 'bg-slate-200 text-slate-500'
//                             }`}
//                     >
//                         {n}
//                     </span>
//                     {n < 3 && (
//                         <span
//                             className={`h-0.5 w-8 rounded transition-colors duration-300 sm:w-10 ${step > n ? 'bg-[#2874F0]' : 'bg-slate-200'
//                                 }`}
//                         />
//                     )}
//                 </div>
//             ))}
//         </div>
//     );
// }

// export default function ForgotPasswordPage() {
//     const router = useRouter();
//     const [step, setStep] = useState(1); // 1: email, 2: otp, 3: new password, 4: done
//     const [email, setEmail] = useState('');
//     const [emailTouched, setEmailTouched] = useState(false);
//     const [otp, setOtp] = useState(EMPTY_OTP());
//     const [resetToken, setResetToken] = useState('');
//     const [pw, setPw] = useState({ password: '', confirm: '' });
//     const [touched, setTouched] = useState({});
//     const [busy, setBusy] = useState(false);
//     const [serverError, setServerError] = useState('');
//     const [devOtp, setDevOtp] = useState('');
//     const [cool, setCool] = useState(0);

//     useEffect(() => {
//         if (cool <= 0) return;
//         const t = setTimeout(() => setCool((c) => c - 1), 1000);
//         return () => clearTimeout(t);
//     }, [cool]);

//     const emailErr = !email.trim()
//         ? 'Please enter your email address'
//         : !isEmail(email)
//             ? 'Please enter a valid email address (e.g., name@example.com)'
//             : '';

//     const pwErrors = {
//         password: pwError(pw.password),
//         confirm: !pw.confirm
//             ? 'Please re-enter your password'
//             : pw.confirm !== pw.password
//                 ? 'Passwords do not match'
//                 : '',
//     };

//     const sendOtp = async (e) => {
//         e?.preventDefault();
//         setEmailTouched(true);
//         if (emailErr) return;

//         setBusy(true);
//         setServerError('');
//         try {
//             const d = await api('/auth/forgot-password', {
//                 method: 'POST',
//                 body: { email: email.trim() },
//                 auth: false,
//             });
//             setDevOtp(d.devOtp || '');
//             setOtp(EMPTY_OTP());
//             setStep(2);
//             setCool(30);
//             toast.success('OTP has been sent to your email.');
//         } catch (err) {
//             setServerError(err.message || 'Failed to send OTP. Please try again.');
//         } finally {
//             setBusy(false);
//         }
//     };

//     const verify = async (e) => {
//         e.preventDefault();
//         const code = otp.join('');
//         if (code.length < 6) {
//             return setServerError('Please enter the complete 6-digit OTP.');
//         }

//         setBusy(true);
//         setServerError('');
//         try {
//             const d = await api('/auth/verify-otp', {
//                 method: 'POST',
//                 body: { email: email.trim(), otp: code },
//                 auth: false,
//             });
//             setResetToken(d.resetToken);
//             setStep(3);
//         } catch (err) {
//             setServerError(err.message || 'Invalid OTP. Please try again.');
//             setOtp(EMPTY_OTP());
//         } finally {
//             setBusy(false);
//         }
//     };

//     const reset = async (e) => {
//         e.preventDefault();
//         setTouched({ password: true, confirm: true });
//         if (pwErrors.password || pwErrors.confirm) return;

//         setBusy(true);
//         setServerError('');
//         try {
//             await api('/auth/reset-password', {
//                 method: 'POST',
//                 body: { email: email.trim(), resetToken, password: pw.password },
//                 auth: false,
//             });
//             setStep(4);
//             toast.success('Your password has been updated successfully!');
//         } catch (err) {
//             setServerError(err.message || 'Failed to reset password. Please try again.');
//         } finally {
//             setBusy(false);
//         }
//     };

//     const titles = {
//         1: ['Recover Account', 'Enter your registered email address and we will send you an OTP.'],
//         2: ['Verify OTP', `A 6-digit OTP has been sent to ${maskEmail(email)} (valid for 10 minutes).`],
//         3: ['Set New Password', 'Choose a strong password that you can easily remember.'],
//         4: ['All Done!', 'Your password has been reset successfully.'],
//     };

//     return (
//         <div className="flex min-h-[calc(100vh-120px)] w-full items-center justify-center bg-[#F1F3F6] px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
//             <div className="flex w-full max-w-[850px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_2px_16px_rgba(0,0,0,0.12)] md:min-h-[528px] md:flex-row">

//                 {/* Left Brand Panel (Responsive for Mobile, Tablet & Desktop) */}
//                 <div className="flex w-full flex-col justify-between bg-[#2874F0] px-6 py-7 text-white sm:px-8 sm:py-9 md:w-[40%]">
//                     <div>
//                         <h1 className="text-2xl font-semibold leading-tight tracking-wide sm:text-[28px]">
//                             Forgot Password
//                         </h1>
//                         <p className="mt-3 text-sm leading-relaxed text-[#DBDBDB] sm:mt-4 sm:text-[15px] md:text-[16px]">
//                             Reset your password securely to get back to your orders, wishlist and exclusive offers
//                         </p>
//                     </div>

//                     <div className="mt-6 pt-2 sm:mt-8 sm:pt-4">
//                         <BalothiaPromoIllustration />
//                     </div>
//                 </div>

//                 {/* Right Form Panel */}
//                 <div className="flex w-full flex-col justify-between px-6 py-7 sm:px-10 sm:py-9 md:w-[60%]">
//                     <div>
//                         {/* Step Header */}
//                         <div className="mb-5 text-center sm:text-left">
//                             <h2 className="text-xl font-bold text-slate-800 sm:text-2xl">
//                                 {titles[step][0]}
//                             </h2>
//                             <p className="mt-1 text-sm text-slate-500">
//                                 {titles[step][1]}
//                             </p>
//                         </div>

//                         {/* Progress Indicator */}
//                         {step < 4 && <Steps step={step} />}

//                         {/* Server Error Alert */}
//                         <ServerError msg={serverError} />

//                         {/* Step 1: Email Input */}
//                         {step === 1 && (
//                             <form onSubmit={sendOtp} noValidate className="space-y-5">
//                                 <Field
//                                     label="Email Address"
//                                     icon={Mail}
//                                     type="email"
//                                     placeholder="name@example.com"
//                                     autoComplete="email"
//                                     autoFocus
//                                     value={email}
//                                     error={emailTouched ? emailErr : ''}
//                                     onChange={(e) => {
//                                         setEmail(e.target.value);
//                                         if (serverError) setServerError('');
//                                     }}
//                                     onBlur={() => setEmailTouched(true)}
//                                 />
//                                 <div className="pt-1">
//                                     <SubmitBtn busy={busy}>
//                                         {busy ? 'Sending OTP...' : 'Send OTP'}
//                                     </SubmitBtn>
//                                 </div>
//                             </form>
//                         )}

//                         {/* Step 2: OTP Verification */}
//                         {step === 2 && (
//                             <form onSubmit={verify} className="space-y-5">
//                                 {devOtp && (
//                                     <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
//                                         <Info size={16} className="mt-0.5 shrink-0" />
//                                         <span>
//                                             Dev mode (email not configured): Your OTP is{' '}
//                                             <b className="text-base tracking-widest">{devOtp}</b>
//                                         </span>
//                                     </div>
//                                 )}

//                                 <OtpInput
//                                     value={otp}
//                                     onChange={(v) => {
//                                         setOtp(v);
//                                         if (serverError) setServerError('');
//                                     }}
//                                     hasError={!!serverError}
//                                 />

//                                 <div className="pt-1">
//                                     <SubmitBtn busy={busy}>
//                                         {busy ? 'Verifying...' : 'Verify OTP'}
//                                     </SubmitBtn>
//                                 </div>

//                                 <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-sm">
//                                     <button
//                                         type="button"
//                                         onClick={() => {
//                                             setStep(1);
//                                             setServerError('');
//                                         }}
//                                         className="text-slate-500 transition-colors hover:text-slate-800"
//                                     >
//                                         Change email
//                                     </button>
//                                     {cool > 0 ? (
//                                         <span className="text-slate-500">Resend in {cool}s</span>
//                                     ) : (
//                                         <button
//                                             type="button"
//                                             disabled={busy}
//                                             onClick={sendOtp}
//                                             className="font-semibold text-[#2874F0] transition-colors hover:text-blue-800 hover:underline disabled:opacity-50"
//                                         >
//                                             Resend OTP
//                                         </button>
//                                     )}
//                                 </div>
//                             </form>
//                         )}

//                         {/* Step 3: Reset Password */}
//                         {step === 3 && (
//                             <form onSubmit={reset} noValidate className="space-y-4">
//                                 <div className="space-y-1.5">
//                                     <Field
//                                         label="New Password"
//                                         icon={Lock}
//                                         type="password"
//                                         placeholder="At least 8 characters"
//                                         autoComplete="new-password"
//                                         autoFocus
//                                         value={pw.password}
//                                         error={touched.password ? pwErrors.password : ''}
//                                         onChange={(e) => {
//                                             setPw((prev) => ({ ...prev, password: e.target.value }));
//                                             if (serverError) setServerError('');
//                                         }}
//                                         onBlur={() => setTouched((t) => ({ ...t, password: true }))}
//                                     />
//                                     <PasswordStrength value={pw.password} />
//                                 </div>

//                                 <Field
//                                     label="Confirm Password"
//                                     icon={Lock}
//                                     type="password"
//                                     placeholder="Re-enter your new password"
//                                     autoComplete="new-password"
//                                     value={pw.confirm}
//                                     error={touched.confirm ? pwErrors.confirm : ''}
//                                     onChange={(e) => setPw((prev) => ({ ...prev, confirm: e.target.value }))}
//                                     onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
//                                 />

//                                 <div className="pt-2">
//                                     <SubmitBtn busy={busy}>
//                                         {busy ? 'Saving password...' : 'Reset Password'}
//                                     </SubmitBtn>
//                                 </div>
//                             </form>
//                         )}

//                         {/* Step 4: Success */}
//                         {step === 4 && (
//                             <div className="space-y-5 py-4 text-center">
//                                 <CheckCircle2 className="mx-auto h-16 w-16 text-green-600" />
//                                 <p className="text-sm text-slate-600">
//                                     You can now log in using your new password.
//                                 </p>
//                                 <button
//                                     type="button"
//                                     onClick={() => router.push('/login')}
//                                     className="w-full rounded-xl bg-[#2874F0] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
//                                 >
//                                     Go to Log In
//                                 </button>
//                             </div>
//                         )}
//                     </div>

//                     {/* Footer Link */}
//                     {step < 4 && (
//                         <div className="mt-8 border-t border-slate-100 pt-5 text-center">
//                             <Link
//                                 href="/login"
//                                 className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2874F0] transition-colors hover:text-blue-800 hover:underline"
//                             >
//                                 <ArrowLeft size={15} /> Back to Log In
//                             </Link>
//                         </div>
//                     )}
//                 </div>
//             </div>
//         </div>
//     );
// }












// 'use client';
// import Link from 'next/link';
// import { useRouter } from 'next/navigation';
// import { useEffect, useState } from 'react';
// import toast from 'react-hot-toast';
// import { Mail, Lock, ArrowLeft, CheckCircle2, Info } from 'lucide-react';
// import { api } from '@/lib/api';
// import { Field, SubmitBtn, ServerError, PasswordStrength, OtpInput } from '@/components/AuthUI';
// import { isEmail, pwError } from '@/lib/validators';

// const maskEmail = (e) => e.replace(/(.{2}).*(@.*)/, '$1***$2');
// const EMPTY_OTP = () => Array(6).fill('');

// function Steps({ step }) {
//     return (
//         <div className="mb-6 flex items-center justify-center gap-2">
//             {[1, 2, 3].map((n) => (
//                 <div key={n} className="flex items-center gap-2">
//                     <span
//                         className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold transition-colors duration-300 ${step >= n ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-500'
//                             }`}
//                     >
//                         {n}
//                     </span>
//                     {n < 3 && (
//                         <span
//                             className={`h-0.5 w-8 rounded transition-colors duration-300 ${step > n ? 'bg-blue-700' : 'bg-slate-200'
//                                 }`}
//                         />
//                     )}
//                 </div>
//             ))}
//         </div>
//     );
// }

// export default function ForgotPasswordPage() {
//     const router = useRouter();
//     const [step, setStep] = useState(1); // 1: email, 2: otp, 3: new password, 4: done
//     const [email, setEmail] = useState('');
//     const [emailTouched, setEmailTouched] = useState(false);
//     const [otp, setOtp] = useState(EMPTY_OTP());
//     const [resetToken, setResetToken] = useState('');
//     const [pw, setPw] = useState({ password: '', confirm: '' });
//     const [touched, setTouched] = useState({});
//     const [busy, setBusy] = useState(false);
//     const [serverError, setServerError] = useState('');
//     const [devOtp, setDevOtp] = useState('');
//     const [cool, setCool] = useState(0);

//     useEffect(() => {
//         if (cool <= 0) return;
//         const t = setTimeout(() => setCool((c) => c - 1), 1000);
//         return () => clearTimeout(t);
//     }, [cool]);

//     const emailErr = !email.trim()
//         ? 'Please enter your email address'
//         : !isEmail(email)
//             ? 'Please enter a valid email address (e.g., name@example.com)'
//             : '';

//     const pwErrors = {
//         password: pwError(pw.password),
//         confirm: !pw.confirm
//             ? 'Please re-enter your password'
//             : pw.confirm !== pw.password
//                 ? 'Passwords do not match'
//                 : '',
//     };

//     const sendOtp = async (e) => {
//         e?.preventDefault();
//         setEmailTouched(true);
//         if (emailErr) return;

//         setBusy(true);
//         setServerError('');
//         try {
//             const d = await api('/auth/forgot-password', {
//                 method: 'POST',
//                 body: { email: email.trim() },
//                 auth: false,
//             });
//             setDevOtp(d.devOtp || '');
//             setOtp(EMPTY_OTP());
//             setStep(2);
//             setCool(30);
//             toast.success('OTP has been sent to your email.');
//         } catch (err) {
//             setServerError(err.message || 'Failed to send OTP. Please try again.');
//         } finally {
//             setBusy(false);
//         }
//     };

//     const verify = async (e) => {
//         e.preventDefault();
//         const code = otp.join('');
//         if (code.length < 6) {
//             return setServerError('Please enter the complete 6-digit OTP.');
//         }

//         setBusy(true);
//         setServerError('');
//         try {
//             const d = await api('/auth/verify-otp', {
//                 method: 'POST',
//                 body: { email: email.trim(), otp: code },
//                 auth: false,
//             });
//             setResetToken(d.resetToken);
//             setStep(3);
//         } catch (err) {
//             setServerError(err.message || 'Invalid OTP. Please try again.');
//             setOtp(EMPTY_OTP());
//         } finally {
//             setBusy(false);
//         }
//     };

//     const reset = async (e) => {
//         e.preventDefault();
//         setTouched({ password: true, confirm: true });
//         if (pwErrors.password || pwErrors.confirm) return;

//         setBusy(true);
//         setServerError('');
//         try {
//             await api('/auth/reset-password', {
//                 method: 'POST',
//                 body: { email: email.trim(), resetToken, password: pw.password },
//                 auth: false,
//             });
//             setStep(4);
//             toast.success('Your password has been updated successfully!');
//         } catch (err) {
//             setServerError(err.message || 'Failed to reset password. Please try again.');
//         } finally {
//             setBusy(false);
//         }
//     };

//     const titles = {
//         1: ['Forgot password?', 'Enter your registered email address and we will send you an OTP.'],
//         2: ['Verify OTP', `A 6-digit OTP has been sent to ${maskEmail(email)} (valid for 10 minutes).`],
//         3: ['Set new password', 'Choose a strong password that you can easily remember.'],
//         4: ['All done!', 'Your password has been reset successfully.'],
//     };

//     return (
//         <div className="flex min-h-screen w-full items-center justify-center bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
//             <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50 transition-all duration-300 sm:p-8">
//                 {/* Header Section */}
//                 <div className="mb-6 text-center">
//                     <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
//                         {titles[step][0]}
//                     </h1>
//                     <p className="mt-2 text-sm text-slate-600">{titles[step][1]}</p>
//                 </div>

//                 {/* Progress Indicator */}
//                 {step < 4 && <Steps step={step} />}

//                 {/* Server Error Alert */}
//                 <ServerError msg={serverError} />

//                 {/* Step 1: Email Input */}
//                 {step === 1 && (
//                     <form onSubmit={sendOtp} noValidate className="space-y-4">
//                         <Field
//                             label="Email Address"
//                             icon={Mail}
//                             type="email"
//                             placeholder="name@example.com"
//                             autoComplete="email"
//                             autoFocus
//                             value={email}
//                             error={emailTouched ? emailErr : ''}
//                             onChange={(e) => {
//                                 setEmail(e.target.value);
//                                 if (serverError) setServerError('');
//                             }}
//                             onBlur={() => setEmailTouched(true)}
//                         />
//                         <div className="pt-2">
//                             <SubmitBtn busy={busy}>
//                                 {busy ? 'Sending OTP...' : 'Send OTP'}
//                             </SubmitBtn>
//                         </div>
//                     </form>
//                 )}

//                 {/* Step 2: OTP Verification */}
//                 {step === 2 && (
//                     <form onSubmit={verify} className="space-y-4">
//                         {devOtp && (
//                             <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
//                                 <Info size={16} className="mt-0.5 shrink-0" />
//                                 <span>
//                                     Dev mode (email not configured): Your OTP is{' '}
//                                     <b className="text-base tracking-widest">{devOtp}</b>
//                                 </span>
//                             </div>
//                         )}

//                         <OtpInput
//                             value={otp}
//                             onChange={(v) => {
//                                 setOtp(v);
//                                 if (serverError) setServerError('');
//                             }}
//                             hasError={!!serverError}
//                         />

//                         <div className="pt-1">
//                             <SubmitBtn busy={busy}>
//                                 {busy ? 'Verifying...' : 'Verify OTP'}
//                             </SubmitBtn>
//                         </div>

//                         <div className="flex items-center justify-between pt-1 text-sm">
//                             <button
//                                 type="button"
//                                 onClick={() => {
//                                     setStep(1);
//                                     setServerError('');
//                                 }}
//                                 className="text-slate-500 transition-colors hover:text-slate-800"
//                             >
//                                 Change email
//                             </button>
//                             {cool > 0 ? (
//                                 <span className="text-slate-500">Resend in {cool}s</span>
//                             ) : (
//                                 <button
//                                     type="button"
//                                     disabled={busy}
//                                     onClick={sendOtp}
//                                     className="font-semibold text-blue-700 transition-colors hover:text-blue-800 hover:underline disabled:opacity-50"
//                                 >
//                                     Resend OTP
//                                 </button>
//                             )}
//                         </div>
//                     </form>
//                 )}

//                 {/* Step 3: Reset Password */}
//                 {step === 3 && (
//                     <form onSubmit={reset} noValidate className="space-y-4">
//                         <div className="space-y-1.5">
//                             <Field
//                                 label="New Password"
//                                 icon={Lock}
//                                 type="password"
//                                 placeholder="At least 8 characters"
//                                 autoComplete="new-password"
//                                 autoFocus
//                                 value={pw.password}
//                                 error={touched.password ? pwErrors.password : ''}
//                                 onChange={(e) => {
//                                     setPw((prev) => ({ ...prev, password: e.target.value }));
//                                     if (serverError) setServerError('');
//                                 }}
//                                 onBlur={() => setTouched((t) => ({ ...t, password: true }))}
//                             />
//                             <PasswordStrength value={pw.password} />
//                         </div>

//                         <Field
//                             label="Confirm Password"
//                             icon={Lock}
//                             type="password"
//                             placeholder="Re-enter your new password"
//                             autoComplete="new-password"
//                             value={pw.confirm}
//                             error={touched.confirm ? pwErrors.confirm : ''}
//                             onChange={(e) => setPw((prev) => ({ ...prev, confirm: e.target.value }))}
//                             onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
//                         />

//                         <div className="pt-2">
//                             <SubmitBtn busy={busy}>
//                                 {busy ? 'Saving password...' : 'Reset Password'}
//                             </SubmitBtn>
//                         </div>
//                     </form>
//                 )}

//                 {/* Step 4: Success */}
//                 {step === 4 && (
//                     <div className="space-y-5 text-center">
//                         <CheckCircle2 className="mx-auto h-16 w-16 text-green-600" />
//                         <p className="text-sm text-slate-600">
//                             You can now log in using your new password.
//                         </p>
//                         <button
//                             type="button"
//                             onClick={() => router.push('/login')}
//                             className="w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
//                         >
//                             Go to Log In
//                         </button>
//                     </div>
//                 )}

//                 {/* Footer Link */}
//                 {step < 4 && (
//                     <div className="mt-6 text-center text-sm text-slate-600">
//                         <Link
//                             href="/login"
//                             className="inline-flex items-center gap-1.5 font-semibold text-blue-700 transition-colors hover:text-blue-800 hover:underline"
//                         >
//                             <ArrowLeft size={15} /> Back to Log In
//                         </Link>
//                     </div>
//                 )}
//             </div>
//         </div>
//     );
// }