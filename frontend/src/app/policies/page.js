import Link from 'next/link';
import { ArrowRight, FileText, ShieldCheck } from 'lucide-react';
import { POLICIES } from '@/lib/policies';
import { SITE } from '@/lib/siteInfo';

export const metadata = {
    title: `Policies | ${SITE.name}`,
    description: 'Our cancellation, return, privacy, shipping and terms policies.',
};

export default function PoliciesIndex() {
    return (
        <main className="min-h-screen overflow-x-clip bg-[radial-gradient(circle_at_top,#F4EDE2_0%,#FAF7F2_45%,#F6F2EA_100%)] text-slate-800">

            {/* ===================================
                CLASSIC PREMIUM HEADER BANNER
            =================================== */}

            <section className="relative isolate overflow-hidden border-b border-amber-200/20 bg-gradient-to-br from-[#071B3D] via-[#0B2A5B] to-[#133873] text-white">
                {/* Ambient Glows */}
                <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-28 right-0 h-80 w-80 rounded-full bg-amber-300/10 blur-3xl" />

                {/* Subtle Grid Overlay */}
                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.06]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                        backgroundSize: '36px 36px',
                    }}
                />

                <div className="wrap relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
                    <div className="mx-auto max-w-2xl text-center">
                        <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-white/[0.08] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-200 backdrop-blur-sm">
                            <ShieldCheck size={15} className="text-amber-300" />
                            {SITE.name || 'Balothia'} Legal & Store Guidelines
                        </span>

                        <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl md:text-5xl">
                            Our <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-amber-100 bg-clip-text text-transparent">Policies</span>
                        </h1>

                        <p className="mt-3 text-sm leading-7 text-blue-100/90 sm:text-base">
                            Clear, transparent information about shopping, shipping, returns, and privacy with {SITE.name}.
                        </p>
                    </div>
                </div>
            </section>

            {/* ===================================
                POLICIES GRID
            =================================== */}

            <section className="wrap relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {POLICIES.map((p, index) => (
                        <Link
                            key={p.slug}
                            href={`/policies/${p.slug}`}
                            className="group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-amber-900/10 bg-white p-6 shadow-[0_14px_34px_-16px_rgba(11,42,91,0.13)] transition-all duration-200 hover:-translate-y-1 hover:border-[#0b2a5b]/30 hover:shadow-[0_22px_45px_-16px_rgba(11,42,91,0.2)]"
                        >
                            <div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-900/10 bg-[#FAF7F2] text-[#0b2a5b] transition-colors duration-200 group-hover:bg-[#0b2a5b] group-hover:text-amber-300">
                                        <FileText size={18} />
                                    </span>

                                    <span className="text-[11px] font-extrabold tracking-widest text-amber-800/70">
                                        0{index + 1}
                                    </span>
                                </div>

                                <h2 className="mt-4 text-lg font-extrabold tracking-tight text-[#0b2a5b] transition-colors group-hover:text-[#133873]">
                                    {p.title}
                                </h2>

                                <p className="mt-2 text-sm leading-6 text-slate-600">
                                    {p.summary}
                                </p>
                            </div>

                            <div className="mt-6 flex items-center justify-between border-t border-stone-100 pt-4">
                                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0b2a5b] transition-colors group-hover:text-amber-800">
                                    Read Policy
                                    <ArrowRight
                                        size={15}
                                        className="transition-transform duration-200 group-hover:translate-x-1"
                                    />
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>
        </main>
    );
}







// import Link from 'next/link';
// import { ArrowRight } from 'lucide-react';
// import { POLICIES } from '@/lib/policies';
// import { SITE } from '@/lib/siteInfo';

// export const metadata = {
//     title: `Policies | ${SITE.name}`,
//     description: 'Our cancellation, return, privacy, shipping and terms policies.',
// };

// export default function PoliciesIndex() {
//     return (
//         <div className="wrap py-8 sm:py-12">
//             <div className="mx-auto max-w-2xl text-center">
//                 <h1 className="text-3xl font-extrabold text-[#0b2a5b]">Our Policies</h1>
//                 <p className="mt-2 text-slate-600">Clear, simple information about shopping with {SITE.name}.</p>
//             </div>

//             <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
//                 {POLICIES.map((p) => (
//                     <Link key={p.slug} href={`/policies/${p.slug}`} className="card group p-5 transition duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg">
//                         <h2 className="text-lg font-bold text-slate-900 transition group-hover:text-blue-700">{p.title}</h2>
//                         <p className="mt-1 text-sm text-slate-600">{p.summary}</p>
//                         <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-blue-700">
//                             Read more <ArrowRight size={15} className="transition group-hover:translate-x-1" />
//                         </span>
//                     </Link>
//                 ))}
//             </div>
//         </div>
//     );
// }