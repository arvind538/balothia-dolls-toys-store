'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
    Mail,
    Phone,
    MapPin,
    Clock,
    User,
    Hash,
    CheckCircle2,
    Loader2,
    ArrowRight,
    ShieldCheck,
    Headphones,
    Send,
    Sparkles,
    MessageSquareText,
    ChevronRight,
    LockKeyhole,
    RotateCcw,
} from 'lucide-react';

import { api } from '@/lib/api';
import { SITE } from '@/lib/siteInfo';
import { POLICY_LINKS } from '@/lib/links';
import { useAuth } from '@/context/AuthContext';
import { ServerError } from '@/components/AuthUI';
import { isEmail, isPhone } from '@/lib/validators';

/* ---------------------------------------------
   CONTACT FORM CONFIGURATION
--------------------------------------------- */

const TOPICS = [
    'Order status',
    'Return or refund',
    'Cancellation',
    'Product question',
    'Payment issue',
    'Feedback',
    'Other',
];

const EMPTY = {
    name: '',
    email: '',
    phone: '',
    orderId: '',
    topic: '',
    message: '',
    website: '',
};

const inputClasses = `
    w-full min-w-0 rounded-xl border border-stone-200/90
    bg-[#FFFDF9] px-4 py-3 text-sm font-medium text-slate-800
    placeholder:text-slate-400
    outline-none transition-all duration-200
    hover:border-amber-800/35 hover:bg-white
    focus:border-[#0b2a5b] focus:bg-white focus:ring-4 focus:ring-[#0b2a5b]/[0.08]
    disabled:cursor-not-allowed disabled:bg-stone-100
`;

const errorClasses = '!border-red-400 bg-red-50/30 focus:!border-red-500 focus:!ring-red-100';

/* ---------------------------------------------
   FORM VALIDATION
--------------------------------------------- */

function validateForm(form) {
    const errors = {};

    if (form.name.trim().length < 2) {
        errors.name = 'Please enter your full name.';
    }

    if (!isEmail(form.email.trim())) {
        errors.email = 'Please enter a valid email address.';
    }

    if (form.phone && !isPhone(form.phone)) {
        errors.phone = 'Please enter a valid 10-digit mobile number.';
    }

    if (!form.topic) {
        errors.topic = 'Please select a query topic.';
    }

    if (form.message.trim().length < 10) {
        errors.message = 'Message must contain at least 10 characters.';
    }

    if (form.message.trim().length > 1500) {
        errors.message = 'Message cannot exceed 1500 characters.';
    }

    return errors;
}

/* ---------------------------------------------
   REUSABLE FORM FIELD
--------------------------------------------- */

function FormField({
    label,
    icon: Icon,
    prefix,
    error,
    className = '',
    ...props
}) {
    return (
        <div className={`min-w-0 ${className}`}>
            <label
                htmlFor={props.id}
                className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
                {label}
            </label>

            <div className="relative flex min-w-0 items-center">
                {Icon && (
                    <Icon
                        size={17}
                        className="pointer-events-none absolute left-3.5 text-slate-400"
                    />
                )}

                {prefix && (
                    <span className="pointer-events-none absolute left-3.5 z-10 border-r border-stone-200 pr-2.5 text-xs font-extrabold text-slate-700">
                        {prefix}
                    </span>
                )}

                <input
                    {...props}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${props.id}-error` : undefined}
                    className={`
                        ${inputClasses}
                        ${Icon ? 'pl-10' : ''}
                        ${prefix ? 'pl-[3.85rem]' : ''}
                        ${error ? errorClasses : ''}
                    `}
                />
            </div>

            {error && (
                <p
                    id={`${props.id}-error`}
                    className="mt-1.5 text-xs font-semibold text-red-600"
                    role="alert"
                >
                    {error}
                </p>
            )}
        </div>
    );
}

/* ---------------------------------------------
   MAIN CONTACT PAGE
--------------------------------------------- */

export default function ContactPage() {
    const { user } = useAuth();

    const [f, setF] = useState(EMPTY);
    const [touched, setTouched] = useState({});
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(false);
    const [serverError, setServerError] = useState('');

    const errors = validateForm(f);

    useEffect(() => {
        if (!user) return;

        setF((prev) => ({
            ...prev,
            name: prev.name || user.name || '',
            email: prev.email || user.email || '',
            phone: prev.phone || user.phone || '',
        }));
    }, [user]);

    const handleChange = (name, value) => {
        setF((prev) => ({
            ...prev,
            [name]: value,
        }));

        setServerError('');
    };

    const handleBlur = (name) => {
        setTouched((prev) => ({
            ...prev,
            [name]: true,
        }));
    };

    const handleTopic = (topic) => {
        handleChange('topic', topic);
        handleBlur('topic');
    };

    const submit = async (e) => {
        e.preventDefault();

        const validationErrors = validateForm(f);

        setTouched({
            name: true,
            email: true,
            phone: true,
            topic: true,
            message: true,
        });

        if (Object.keys(validationErrors).length > 0) {
            const firstError = Object.keys(validationErrors)[0];
            document.getElementById(`contact-${firstError}`)?.focus();
            return;
        }

        if (busy) return;

        setBusy(true);
        setServerError('');

        try {
            await api('/contact', {
                method: 'POST',
                body: {
                    name: f.name.trim(),
                    email: f.email.trim(),
                    phone: f.phone,
                    orderId: f.orderId.trim(),
                    topic: f.topic,
                    message: f.message.trim(),
                    website: f.website,
                },
            });

            setSent(true);
        } catch (err) {
            setServerError(
                err?.message ||
                'Something went wrong. Please try again later.'
            );
        } finally {
            setBusy(false);
        }
    };

    const resetForm = () => {
        setF({
            ...EMPTY,
            name: user?.name || '',
            email: user?.email || '',
            phone: user?.phone || '',
        });

        setTouched({});
        setServerError('');
        setSent(false);
    };

    const info = [
        {
            icon: Mail,
            label: 'Email Support',
            value: SITE.email,
            href: SITE.email ? `mailto:${SITE.email}` : null,
            hint: 'Dedicated inbox for order & product queries',
        },
        {
            icon: Phone,
            label: 'Call / Helpline',
            value: SITE.phone,
            href: SITE.phoneHref || null,
            hint: 'Direct assistance from our care desk',
        },
        {
            icon: MapPin,
            label: 'Studio & Office',
            value: SITE.address,
            href: null,
            hint: 'Registered business address',
        },
        {
            icon: Clock,
            label: 'Business Hours',
            value: SITE.hours,
            href: null,
            hint: 'Active support window',
        },
    ];

    const policies = POLICY_LINKS.filter((p) =>
        [
            'return-policy',
            'shipping-policy',
            'cancellation-policy',
        ].includes(p.slug)
    );

    /* -----------------------------------------
       SUCCESS SCREEN
    ----------------------------------------- */

    if (sent) {
        return (
            <main className="min-h-screen bg-[#FAF7F2] px-4 py-12 sm:py-20">
                <div className="mx-auto flex min-h-[65vh] max-w-2xl items-center justify-center">
                    <div className="w-full rounded-3xl border border-amber-900/10 bg-white px-6 py-12 text-center shadow-[0_24px_60px_-15px_rgba(11,42,91,0.12)] sm:px-12">
                        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/70">
                            <CheckCircle2
                                size={42}
                                className="text-emerald-600"
                                strokeWidth={1.9}
                            />
                        </div>

                        <span className="mt-7 inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-amber-900">
                            Inquiry Received
                        </span>

                        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0b2a5b] sm:text-3xl">
                            Thank you for reaching out to {SITE.name || 'Balothia'}
                        </h1>

                        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-600 sm:text-base">
                            Your message has been logged with our support team. We will respond
                            {SITE.responseTime ? ` ${SITE.responseTime}` : ' as soon as possible'}.
                        </p>

                        <div className="mt-6 rounded-2xl border border-stone-200/80 bg-[#FAF7F2] p-4 text-left">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Confirmation & Reply Address
                            </p>
                            <p className="mt-1 break-all text-sm font-extrabold text-[#0b2a5b]">
                                {f.email}
                            </p>
                        </div>

                        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                            {user && (
                                <Link
                                    href="/support"
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b2a5b] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#0b2a5b]/15 transition hover:bg-[#082046]"
                                >
                                    <MessageSquareText size={17} />
                                    View My Messages
                                </Link>
                            )}

                            <button
                                type="button"
                                onClick={resetForm}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition hover:border-[#0b2a5b] hover:bg-[#FAF7F2] hover:text-[#0b2a5b]"
                            >
                                <RotateCcw size={16} />
                                Send Another Message
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    /* -----------------------------------------
       MAIN PAGE UI
    ----------------------------------------- */

    return (
        <main className="min-h-screen overflow-x-clip bg-[radial-gradient(circle_at_top,#F4EDE2_0%,#FAF7F2_42%,#F6F2EA_100%)] text-slate-800">

            {/* ===================================
                CLASSIC PREMIUM HERO BANNER
            =================================== */}

            <section className="relative isolate overflow-hidden border-b border-amber-200/20 bg-gradient-to-br from-[#071B3D] via-[#0B2A5B] to-[#133873] text-white">
                {/* Warm Gold & Sky Ambient Glows */}
                <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-28 right-0 h-96 w-96 rounded-full bg-amber-300/10 blur-3xl" />
                <div className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-300/10 blur-3xl" />

                {/* Subtle Architectural Grid Pattern */}
                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.06]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                        backgroundSize: '36px 36px',
                    }}
                />

                <div className="wrap relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
                    <div className="mx-auto max-w-3xl text-center">
                        <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-white/[0.08] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-200 backdrop-blur-sm">
                            <Headphones size={15} className="text-amber-300" />
                            {SITE.name || 'Balothia'} Concierge & Support
                        </span>

                        <h1 className="mt-4 text-3xl font-black leading-[1.12] tracking-tight text-white sm:text-4xl md:text-5xl">
                            Personal Care for Every
                            <span className="mt-1 block bg-gradient-to-r from-amber-200 via-amber-300 to-amber-100 bg-clip-text text-transparent">
                                Question & Order
                            </span>
                        </h1>

                        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-blue-100/90 sm:text-base">
                            Whether you need help tracking a shipment, requesting a return,
                            or choosing the right product, our team is ready to assist you.
                        </p>

                        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs font-semibold text-blue-100/90 sm:text-sm">
                            <span className="inline-flex items-center gap-2">
                                <CheckCircle2 size={16} className="text-emerald-300 shrink-0" />
                                Prompt & Helpful Replies
                            </span>

                            <span className="hidden h-4 w-px bg-white/20 sm:inline-block" />

                            <span className="inline-flex items-center gap-2">
                                <ShieldCheck size={16} className="text-amber-300 shrink-0" />
                                Verified Customer Support
                            </span>
                        </div>

                        {user && (
                            <div className="mt-7">
                                <Link
                                    href="/support"
                                    className="inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-white/10 px-5 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition hover:border-amber-200/60 hover:bg-white/20 sm:text-sm"
                                >
                                    <MessageSquareText size={16} className="text-amber-300" />
                                    Track Existing Support Messages
                                    <ArrowRight size={15} />
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* ===================================
                MAIN CONTENT GRID
            =================================== */}

            <section className="wrap relative mx-auto max-w-8xl px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-12">
                <div className="grid items-start gap-7 lg:grid-cols-[0.86fr_1.34fr] lg:gap-9">

                    {/* ===================================
                        LEFT SIDEBAR: INFO, POLICIES, GRIEVANCE
                    =================================== */}

                    <aside className="min-w-0 space-y-6 lg:sticky lg:top-6">

                        {/* Contact Channels Card */}
                        <div className="overflow-hidden rounded-2xl border border-amber-900/10 bg-white shadow-[0_14px_34px_-16px_rgba(11,42,91,0.14)]">
                            <div className="border-b border-stone-100 bg-gradient-to-r from-[#FAF6EE] to-white px-5 py-5 sm:px-6">
                                <div className="flex items-center gap-3">
                                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#0b2a5b] text-amber-300 shadow-sm">
                                        <Headphones size={20} />
                                    </div>

                                    <div className="min-w-0">
                                        <h2 className="text-base font-extrabold tracking-tight text-[#0b2a5b]">
                                            Direct Contact Channels
                                        </h2>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            Reach us through any preferred medium
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="divide-y divide-stone-100">
                                {info.map(({ icon: Icon, label, value, href, hint }) => {
                                    const content = (
                                        <>
                                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-900/10 bg-[#FAF7F2] text-[#0b2a5b] transition-all duration-200 group-hover:border-[#0b2a5b] group-hover:bg-[#0b2a5b] group-hover:text-amber-300">
                                                <Icon size={18} />
                                            </span>

                                            <span className="min-w-0 flex-1">
                                                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                                    {label}
                                                </span>

                                                <span className="mt-0.5 block break-words text-sm font-bold leading-snug text-slate-800">
                                                    {value || 'Contact information unavailable'}
                                                </span>

                                                <span className="mt-1 block text-xs text-slate-500">
                                                    {hint}
                                                </span>
                                            </span>

                                            {href && (
                                                <ChevronRight
                                                    size={17}
                                                    className="mt-2.5 shrink-0 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-[#0b2a5b]"
                                                />
                                            )}
                                        </>
                                    );

                                    return href ? (
                                        <a
                                            key={label}
                                            href={href}
                                            className="group flex min-w-0 items-start gap-3.5 p-4 transition-colors hover:bg-[#FAF7F2]/80 sm:px-6 sm:py-4"
                                        >
                                            {content}
                                        </a>
                                    ) : (
                                        <div
                                            key={label}
                                            className="group flex min-w-0 items-start gap-3.5 p-4 sm:px-6 sm:py-4"
                                        >
                                            {content}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Quick Policies Card */}
                        {policies.length > 0 && (
                            <div className="rounded-2xl border border-amber-900/10 bg-white p-5 shadow-[0_12px_28px_-16px_rgba(11,42,91,0.12)] sm:p-6">
                                <div className="flex items-center gap-3">
                                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/70">
                                        <Sparkles size={18} />
                                    </div>

                                    <h3 className="text-sm font-extrabold text-[#0b2a5b]">
                                        Helpful Store Policies
                                    </h3>
                                </div>

                                <p className="mt-3 text-xs leading-6 text-slate-500">
                                    Find quick answers regarding deliveries, returns, and order cancellations.
                                </p>

                                <div className="mt-4 space-y-2">
                                    {policies.map((p) => (
                                        <Link
                                            key={p.slug}
                                            href={`/policies/${p.slug}`}
                                            className="group flex items-center justify-between gap-3 rounded-xl border border-stone-200/80 bg-[#FAF7F2]/75 px-4 py-3 text-xs font-bold text-slate-700 transition hover:border-[#0b2a5b]/30 hover:bg-[#0b2a5b]/[0.04] hover:text-[#0b2a5b] sm:text-sm"
                                        >
                                            <span className="min-w-0 truncate">{p.title}</span>
                                            <ArrowRight
                                                size={15}
                                                className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[#0b2a5b]"
                                            />
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Grievance Officer Card */}
                        {SITE.grievanceOfficer && (
                            <div className="relative overflow-hidden rounded-2xl border border-[#0b2a5b]/15 bg-gradient-to-br from-[#F4F7FC] via-white to-[#FAF6EE] p-5 shadow-[0_12px_28px_-16px_rgba(11,42,91,0.14)] sm:p-6">
                                <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-300/15 blur-2xl" />

                                <div className="relative">
                                    <div className="flex items-center gap-3">
                                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0b2a5b] text-amber-300">
                                            <ShieldCheck size={19} />
                                        </div>

                                        <h3 className="text-sm font-extrabold text-[#0b2a5b]">
                                            Grievance Officer
                                        </h3>
                                    </div>

                                    {SITE.grievanceOfficer.name && (
                                        <p className="mt-4 text-sm font-extrabold text-slate-900">
                                            {SITE.grievanceOfficer.name}
                                        </p>
                                    )}

                                    {SITE.grievanceOfficer.email && (
                                        <a
                                            href={`mailto:${SITE.grievanceOfficer.email}`}
                                            className="mt-1 inline-block break-all text-xs font-bold text-[#0b2a5b] underline decoration-amber-400/70 underline-offset-4 hover:text-amber-800"
                                        >
                                            {SITE.grievanceOfficer.email}
                                        </a>
                                    )}

                                    <p className="mt-3 text-xs leading-6 text-slate-600">
                                        In accordance with applicable consumer guidelines, formal
                                        escalations are acknowledged within 48 hours.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Privacy Assurance */}
                        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4">
                            <LockKeyhole
                                size={18}
                                className="mt-0.5 shrink-0 text-emerald-700"
                            />

                            <div>
                                <p className="text-xs font-extrabold text-emerald-950">
                                    Your Information Is Protected
                                </p>
                                <p className="mt-0.5 text-xs leading-5 text-emerald-900/80">
                                    Details submitted here are used strictly to assist with your inquiry.
                                </p>
                            </div>
                        </div>

                    </aside>

                    {/* ===================================
                        RIGHT COLUMN: CONTACT FORM CARD
                    =================================== */}

                    <div
                        id="contact-form"
                        className="min-w-0 overflow-hidden rounded-2xl border border-amber-900/10 bg-white shadow-[0_20px_50px_-18px_rgba(11,42,91,0.16)]"
                    >
                        {/* Form Header */}
                        <div className="border-b border-stone-100 bg-gradient-to-r from-[#FAF6EE] via-[#FFFDF9] to-white px-5 py-6 sm:px-8 sm:py-7">
                            <div className="flex items-start gap-3.5 sm:items-center">
                                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#0b2a5b] text-amber-300 shadow-md shadow-[#0b2a5b]/15">
                                    <MessageSquareText size={22} />
                                </div>

                                <div className="min-w-0">
                                    <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">
                                        Write To Us
                                    </span>
                                    <h2 className="text-xl font-extrabold tracking-tight text-[#0b2a5b] sm:text-2xl">
                                        Send Us a Message
                                    </h2>
                                    <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                                        Share your details below and our support specialist will get back to you.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Form Body */}
                        <form
                            onSubmit={submit}
                            noValidate
                            className="space-y-7 p-5 sm:p-8"
                        >
                            <ServerError msg={serverError} />

                            {/* Section 1: Personal Information */}
                            <div>
                                <div className="mb-4 flex items-center gap-2.5">
                                    <span className="h-5 w-1 rounded-full bg-amber-500" />
                                    <h3 className="text-sm font-extrabold tracking-tight text-[#0b2a5b]">
                                        Personal & Order Details
                                    </h3>
                                </div>

                                <div className="grid min-w-0 gap-5 sm:grid-cols-2">
                                    <FormField
                                        id="contact-name"
                                        label="Full Name *"
                                        icon={User}
                                        placeholder="Enter your full name"
                                        autoComplete="name"
                                        value={f.name}
                                        onChange={(e) => handleChange('name', e.target.value)}
                                        onBlur={() => handleBlur('name')}
                                        error={touched.name ? errors.name : ''}
                                        disabled={busy}
                                    />

                                    <FormField
                                        id="contact-email"
                                        label="Email Address *"
                                        icon={Mail}
                                        type="email"
                                        placeholder="name@example.com"
                                        autoComplete="email"
                                        value={f.email}
                                        onChange={(e) => handleChange('email', e.target.value)}
                                        onBlur={() => handleBlur('email')}
                                        error={touched.email ? errors.email : ''}
                                        disabled={busy}
                                    />

                                    <FormField
                                        id="contact-phone"
                                        label="Mobile Number (Optional)"
                                        prefix="+91"
                                        type="tel"
                                        inputMode="numeric"
                                        maxLength={10}
                                        placeholder="10-digit mobile number"
                                        autoComplete="tel-national"
                                        value={f.phone}
                                        onChange={(e) =>
                                            handleChange(
                                                'phone',
                                                e.target.value.replace(/\D/g, '').slice(0, 10)
                                            )
                                        }
                                        onBlur={() => handleBlur('phone')}
                                        error={touched.phone ? errors.phone : ''}
                                        disabled={busy}
                                    />

                                    <FormField
                                        id="contact-orderId"
                                        label="Order ID (Optional)"
                                        icon={Hash}
                                        placeholder="e.g. #BLT1042"
                                        maxLength={24}
                                        value={f.orderId}
                                        onChange={(e) =>
                                            handleChange(
                                                'orderId',
                                                e.target.value.replace(/[^a-zA-Z0-9#]/g, '').slice(0, 24)
                                            )
                                        }
                                        disabled={busy}
                                    />
                                </div>
                            </div>

                            {/* Section 2: Topic Selection */}
                            <div className="rounded-2xl border border-stone-200/75 bg-[#FAF7F2]/65 p-4 sm:p-5">
                                <div className="mb-3 flex items-center gap-2.5">
                                    <span className="h-5 w-1 rounded-full bg-amber-500" />
                                    <label
                                        htmlFor="contact-topic"
                                        className="text-sm font-extrabold tracking-tight text-[#0b2a5b]"
                                    >
                                        How Can We Help You? *
                                    </label>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    {TOPICS.map((topic) => {
                                        const active = f.topic === topic;

                                        return (
                                            <button
                                                key={topic}
                                                type="button"
                                                disabled={busy}
                                                aria-pressed={active}
                                                onClick={() => handleTopic(topic)}
                                                className={`
                                                    rounded-full border px-3.5 py-2
                                                    text-xs font-bold transition-all duration-200
                                                    disabled:cursor-not-allowed disabled:opacity-60
                                                    ${active
                                                        ? 'border-[#0b2a5b] bg-[#0b2a5b] text-amber-200 shadow-sm shadow-[#0b2a5b]/20'
                                                        : 'border-stone-200 bg-white text-slate-700 hover:border-[#0b2a5b]/40 hover:bg-amber-50/60 hover:text-[#0b2a5b]'
                                                    }
                                                `}
                                            >
                                                {topic}
                                            </button>
                                        );
                                    })}
                                </div>

                                <select
                                    id="contact-topic"
                                    value={f.topic}
                                    disabled={busy}
                                    onChange={(e) => handleTopic(e.target.value)}
                                    onBlur={() => handleBlur('topic')}
                                    aria-invalid={Boolean(touched.topic && errors.topic)}
                                    className={`
                                        ${inputClasses}
                                        mt-3.5 cursor-pointer bg-white
                                        ${touched.topic && errors.topic ? errorClasses : ''}
                                    `}
                                >
                                    <option value="">
                                        Or select a topic from the list
                                    </option>

                                    {TOPICS.map((topic) => (
                                        <option key={topic} value={topic}>
                                            {topic}
                                        </option>
                                    ))}
                                </select>

                                {touched.topic && errors.topic && (
                                    <p className="mt-1.5 text-xs font-semibold text-red-600" role="alert">
                                        {errors.topic}
                                    </p>
                                )}
                            </div>

                            {/* Section 3: Message */}
                            <div>
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <label
                                        htmlFor="contact-message"
                                        className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700"
                                    >
                                        <span className="h-4 w-1 rounded-full bg-amber-500" />
                                        Your Message *
                                    </label>

                                    <span className="text-[11px] font-medium text-slate-400">
                                        Minimum 10 characters
                                    </span>
                                </div>

                                <textarea
                                    id="contact-message"
                                    rows={6}
                                    maxLength={1500}
                                    disabled={busy}
                                    placeholder="Please describe your question or request in detail. Including your order ID or product name helps us assist you faster..."
                                    value={f.message}
                                    onChange={(e) => handleChange('message', e.target.value)}
                                    onBlur={() => handleBlur('message')}
                                    aria-invalid={Boolean(touched.message && errors.message)}
                                    aria-describedby="contact-message-help"
                                    className={`
                                        ${inputClasses}
                                        min-h-[150px] resize-y leading-7
                                        ${touched.message && errors.message ? errorClasses : ''}
                                    `}
                                />

                                <div
                                    id="contact-message-help"
                                    className="mt-2 flex flex-wrap items-center justify-between gap-2"
                                >
                                    <span className="text-xs font-semibold text-red-600" role="alert">
                                        {touched.message ? errors.message : ''}
                                    </span>

                                    <span
                                        className={`text-xs font-semibold tabular-nums ${f.message.length >= 1400
                                            ? 'text-amber-700'
                                            : 'text-slate-400'
                                            }`}
                                    >
                                        {f.message.length} / 1500
                                    </span>
                                </div>
                            </div>

                            {/* Honeypot Spam Protection */}
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden"
                            >
                                <label htmlFor="contact-website">
                                    Website
                                </label>
                                <input
                                    id="contact-website"
                                    type="text"
                                    name="website"
                                    tabIndex={-1}
                                    autoComplete="off"
                                    value={f.website}
                                    onChange={(e) => handleChange('website', e.target.value)}
                                />
                            </div>

                            {/* Submit Footer */}
                            <div className="border-t border-stone-100 pt-6">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-start gap-2.5">
                                        <LockKeyhole
                                            size={17}
                                            className="mt-0.5 shrink-0 text-emerald-700"
                                        />
                                        <p className="max-w-xs text-xs leading-5 text-slate-500">
                                            Your information is kept confidential and used only to resolve your request.
                                        </p>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={busy}
                                        className="
                                            inline-flex w-full items-center
                                            justify-center gap-2.5 rounded-xl
                                            bg-[#0b2a5b] px-7 py-3.5
                                            text-sm font-extrabold text-white
                                            shadow-lg shadow-[#0b2a5b]/20
                                            transition-all duration-200
                                            hover:-translate-y-0.5 hover:bg-[#082046] hover:text-amber-200
                                            hover:shadow-xl
                                            focus:outline-none focus:ring-4
                                            focus:ring-[#0b2a5b]/20
                                            disabled:cursor-not-allowed
                                            disabled:opacity-60
                                            sm:w-auto
                                        "
                                    >
                                        {busy ? (
                                            <>
                                                <Loader2
                                                    size={18}
                                                    className="animate-spin"
                                                />
                                                Sending Message...
                                            </>
                                        ) : (
                                            <>
                                                <Send size={17} />
                                                Send Message
                                                <ArrowRight size={16} />
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </section>
        </main>
    );
}