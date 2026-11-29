import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, ChevronLeft, Mail, Phone, ShieldCheck, ArrowRight } from 'lucide-react';
import { POLICIES } from '@/lib/policies';
import { SITE } from '@/lib/siteInfo';
import PolicyNav from '@/components/PolicyNav';
import RichBlocks from '@/components/RichBlocks';

export function generateStaticParams() {
    return POLICIES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const policy = POLICIES.find((p) => p.slug === slug);
    return policy
        ? {
            title: `${policy.title} | ${SITE?.name || 'Balothia'}`,
            description: policy.summary,
        }
        : {};
}

const idOf = (t) =>
    t
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

export default async function PolicyPage({ params }) {
    const { slug } = await params;
    const index = POLICIES.findIndex((p) => p.slug === slug);
    if (index < 0) notFound();

    const policy = POLICIES[index];
    const prev = POLICIES[index - 1];
    const next = POLICIES[index + 1];
    const brandName = SITE?.name || 'Balothia';

    return (
        <main className="min-h-screen overflow-x-clip bg-[radial-gradient(circle_at_top,#F4EDE2_0%,#FAF7F2_45%,#F6F2EA_100%)] text-slate-800">

            {/* ===================================
                CLASSIC PREMIUM TOP STRIP
            =================================== */}

            <section className="relative isolate overflow-hidden border-b border-amber-200/20 bg-gradient-to-br from-[#071B3D] via-[#0B2A5B] to-[#133873] text-white">
                <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-28 right-0 h-80 w-80 rounded-full bg-amber-300/10 blur-3xl" />

                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.06]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                        backgroundSize: '36px 36px',
                    }}
                />

                <div className="wrap relative mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
                    <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-white/[0.08] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-200 backdrop-blur-sm">
                        <ShieldCheck size={14} className="text-amber-300" />
                        {brandName} Policy Document
                    </span>

                    <h1 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl md:text-4xl">
                        {policy.title}
                    </h1>

                    {SITE?.policiesUpdated && (
                        <p className="mt-1.5 text-xs font-medium text-blue-100/85 sm:text-sm">
                            Last updated: <span className="font-semibold text-amber-200">{SITE.policiesUpdated}</span>
                        </p>
                    )}
                </div>
            </section>

            {/* ===================================
                BREADCRUMB & MAIN POLICY LAYOUT
            =================================== */}

            <div className="wrap mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
                <nav
                    aria-label="Breadcrumb"
                    className="no-scrollbar mb-6 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-xs font-medium text-slate-500 sm:text-sm"
                >
                    <Link href="/" className="transition hover:text-[#0b2a5b] hover:underline">
                        Home
                    </Link>
                    <ChevronRight size={14} className="shrink-0 text-slate-400" />
                    <Link href="/policies" className="transition hover:text-[#0b2a5b] hover:underline">
                        Policies
                    </Link>
                    <ChevronRight size={14} className="shrink-0 text-slate-400" />
                    <span
                        aria-current="page"
                        className="max-w-[55vw] truncate font-bold text-[#0b2a5b] sm:max-w-none"
                    >
                        {policy.title}
                    </span>
                </nav>

                <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">
                    <aside className="min-w-0 lg:sticky lg:top-6">
                        <PolicyNav />
                    </aside>

                    <article className="min-w-0 overflow-hidden rounded-3xl border border-amber-900/10 bg-white p-5 shadow-[0_20px_50px_-18px_rgba(11,42,91,0.14)] sm:p-8 lg:p-10">
                        <header className="border-b border-stone-100 pb-6">
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">
                                Overview
                            </p>
                            <p className="mt-2 text-sm leading-7 text-slate-700 sm:text-[15px]">
                                {policy.intro}
                            </p>
                        </header>

                        <div className="divide-y divide-stone-100">
                            {(policy.sections || []).map((s, i) => (
                                <section
                                    key={s.title}
                                    id={idOf(s.title)}
                                    className="scroll-mt-28 py-7 first:pt-6 last:pb-2"
                                >
                                    <h2 className="flex items-start gap-3 text-lg font-extrabold tracking-tight text-[#0b2a5b] sm:text-xl">
                                        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-amber-200/80 bg-[#FAF6EE] text-xs font-extrabold text-[#0b2a5b]">
                                            {i + 1}
                                        </span>
                                        <span className="min-w-0">{s.title}</span>
                                    </h2>

                                    <div className="mt-3 text-slate-700 sm:pl-10">
                                        <RichBlocks blocks={s.blocks} />
                                    </div>
                                </section>
                            ))}
                        </div>

                        {/* Need Help Box */}
                        <div className="mt-10 rounded-2xl border border-amber-200/70 bg-[#FAF7F2] p-5 sm:p-6">
                            <p className="text-base font-extrabold text-[#0b2a5b]">
                                Need assistance with this policy?
                            </p>
                            <p className="mt-1 text-xs leading-6 text-slate-600 sm:text-sm">
                                Our support team is happy to help
                                {SITE?.responseTime ? ` — we usually reply ${SITE.responseTime}.` : '.'}
                            </p>

                            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-bold text-[#0b2a5b] sm:text-sm">
                                {SITE?.email && (
                                    <a
                                        href={`mailto:${SITE.email}`}
                                        className="inline-flex items-center gap-2 transition hover:text-amber-800 hover:underline"
                                    >
                                        <Mail size={15} className="shrink-0 text-amber-700" />
                                        <span className="break-all">{SITE.email}</span>
                                    </a>
                                )}

                                {SITE?.phone && (
                                    <a
                                        href={SITE.phoneHref || `tel:${SITE.phone}`}
                                        className="inline-flex items-center gap-2 transition hover:text-amber-800 hover:underline"
                                    >
                                        <Phone size={15} className="shrink-0 text-amber-700" />
                                        <span>{SITE.phone}</span>
                                    </a>
                                )}

                                <Link
                                    href="/contact"
                                    className="inline-flex items-center gap-1 transition hover:text-amber-800 hover:underline"
                                >
                                    <span>Send us a message</span>
                                    <ArrowRight size={14} />
                                </Link>
                            </div>
                        </div>

                        {/* Previous / Next Policy Navigation */}
                        {(prev || next) && (
                            <nav
                                aria-label="Adjacent policies"
                                className="mt-8 grid gap-3.5 border-t border-stone-100 pt-6 sm:grid-cols-2"
                            >
                                {prev ? (
                                    <Link
                                        href={`/policies/${prev.slug}`}
                                        className="group flex min-w-0 items-center gap-3 rounded-2xl border border-stone-200/80 bg-[#FFFDF9] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0b2a5b]/30 hover:bg-[#FAF6EE]"
                                    >
                                        <ChevronLeft
                                            size={18}
                                            className="shrink-0 text-slate-400 transition-transform duration-200 group-hover:-translate-x-1 group-hover:text-[#0b2a5b]"
                                        />
                                        <span className="min-w-0">
                                            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                                Previous
                                            </span>
                                            <span className="mt-0.5 block truncate text-sm font-extrabold text-[#0b2a5b] group-hover:text-amber-800">
                                                {prev.title}
                                            </span>
                                        </span>
                                    </Link>
                                ) : (
                                    <span className="hidden sm:block" />
                                )}

                                {next && (
                                    <Link
                                        href={`/policies/${next.slug}`}
                                        className="group flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-[#FFFDF9] p-4 text-right transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0b2a5b]/30 hover:bg-[#FAF6EE]"
                                    >
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                                Next
                                            </span>
                                            <span className="mt-0.5 block truncate text-sm font-extrabold text-[#0b2a5b] group-hover:text-amber-800">
                                                {next.title}
                                            </span>
                                        </span>
                                        <ChevronRight
                                            size={18}
                                            className="shrink-0 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#0b2a5b]"
                                        />
                                    </Link>
                                )}
                            </nav>
                        )}
                    </article>
                </div>
            </div>
        </main>
    );
}