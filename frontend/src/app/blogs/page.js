import Link from 'next/link';
import { ArrowRight, BookOpen, Clock, Sparkles } from 'lucide-react';
import { POSTS } from '@/lib/blogs';
import { SITE } from '@/lib/siteInfo';
import BlogImage from '@/components/BlogImage';

export const metadata = {
    title: `Blog | ${SITE.name || 'Balothia'}`,
    description: 'Thoughtful toy buying guides, parenting insights, and safety tips for curious and growing children.',
};

export default function BlogIndex() {
    return (
        <main className="min-h-screen overflow-x-clip bg-[radial-gradient(circle_at_top,#F4EDE2_0%,#FAF7F2_45%,#F6F2EA_100%)] text-slate-800">

            {/* ===================================
                CLASSIC PREMIUM HERO BANNER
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

                <div className="wrap relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
                    <div className="mx-auto max-w-2xl text-center">
                        <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-white/[0.08] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-200 backdrop-blur-sm">
                            <Sparkles size={14} className="text-amber-300" />
                            Play &amp; Parenting Journal
                        </span>

                        <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl md:text-5xl">
                            Our <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-amber-100 bg-clip-text text-transparent">Blog</span>
                        </h1>

                        <p className="mt-3 text-sm leading-7 text-blue-100/90 sm:text-base">
                            Thoughtful toy buying guides, parenting insights, and safety tips for curious and growing children.
                        </p>
                    </div>
                </div>
            </section>

            {/* ===================================
                BLOG ARTICLES GRID
            =================================== */}

            <section className="wrap relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                    {POSTS.map((p, idx) => (
                        <Link
                            key={p.slug}
                            href={`/blogs/${p.slug}`}
                            className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-amber-900/10 bg-white shadow-[0_14px_34px_-16px_rgba(11,42,91,0.13)] transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#0b2a5b]/30 hover:shadow-[0_22px_45px_-16px_rgba(11,42,91,0.2)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0b2a5b]/20"
                        >
                            <div className="relative overflow-hidden border-b border-stone-100">
                                <BlogImage
                                    post={p}
                                    priority={idx < 3}
                                    className="aspect-[16/10] w-full shrink-0"
                                    imgClassName="transition-transform duration-500 ease-out group-hover:scale-105"
                                />
                            </div>

                            <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
                                <div className="flex items-center justify-between gap-2">
                                    {p.category && (
                                        <span className="w-fit rounded-full border border-amber-200/80 bg-[#FAF6EE] px-3 py-1 text-[11px] font-bold tracking-wide text-[#0b2a5b] transition-colors duration-200 group-hover:border-[#0b2a5b]/25 group-hover:bg-[#0b2a5b] group-hover:text-amber-200">
                                            {p.category}
                                        </span>
                                    )}
                                    {p.date && (
                                        <span className="truncate text-[11px] font-medium text-slate-400">
                                            {p.date}
                                        </span>
                                    )}
                                </div>

                                <h2 className="mt-3.5 line-clamp-2 text-lg font-extrabold leading-snug tracking-tight text-[#0b2a5b] transition-colors duration-200 group-hover:text-[#133873] sm:text-[1.15rem]">
                                    {p.title}
                                </h2>

                                <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">
                                    {p.excerpt}
                                </p>

                                <div className="mt-auto flex items-center justify-between gap-3 border-t border-stone-100 pt-4 mt-5 text-xs text-slate-500">
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
                                        <Clock size={13} className="shrink-0 text-amber-700" />
                                        <span>{p.readTime}</span>
                                    </span>

                                    <span className="inline-flex items-center gap-1 font-extrabold uppercase tracking-wider text-[11px] text-[#0b2a5b] transition-colors duration-200 group-hover:text-amber-800">
                                        <BookOpen size={13} className="shrink-0" />
                                        <span>Read Article</span>
                                        <ArrowRight
                                            size={14}
                                            className="shrink-0 transition-transform duration-300 ease-out group-hover:translate-x-1"
                                        />
                                    </span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>
        </main>
    );
}










// import Link from 'next/link';
// import { ArrowRight, Clock, Sparkles } from 'lucide-react';
// import { POSTS } from '@/lib/blogs';
// import BlogImage from '@/components/BlogImage';

// export default function BlogIndex() {
//     return (
//         <section className="wrap py-8 sm:py-10 lg:py-10">
//             {/* Editorial Header */}
//             <header className="mx-auto max-w-2xl text-center">
//                 <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50/80 px-3.5 py-1 text-xs font-semibold tracking-wide text-blue-700 shadow-2xs">
//                     <Sparkles size={13} className="shrink-0 text-blue-600" />
//                     <span>Play &amp; Parenting Guide</span>
//                 </div>

//                 <h1 className="mt-3.5 text-3xl font-extrabold tracking-tight text-[#0b2a5b] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
//                     Our Blog
//                 </h1>

//                 <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base sm:leading-7">
//                     Thoughtful toy buying guides, parenting insights, and safety tips for curious and growing children.
//                 </p>
//             </header>

//             {/* Responsive Cards Grid */}
//             <div className="mt-9 grid grid-cols-1 gap-6 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
//                 {POSTS.map((p, idx) => (
//                     <Link
//                         key={p.slug}
//                         href={`/blogs/${p.slug}`}
//                         className="card group transform-gpu flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-blue-300/90 hover:shadow-xl hover:shadow-blue-950/5 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
//                     >
//                         <BlogImage
//                             post={p}
//                             priority={idx < 3}
//                             className="aspect-[16/10] w-full shrink-0"
//                             imgClassName="group-hover:scale-105"
//                         />

//                         <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
//                             <div className="flex items-center justify-between gap-2">
//                                 {p.category && (
//                                     <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold tracking-wide text-blue-700 transition-colors duration-200 group-hover:bg-blue-100/80">
//                                         {p.category}
//                                     </span>
//                                 )}
//                                 {p.date && (
//                                     <span className="truncate text-[11px] font-medium text-slate-400">
//                                         {p.date}
//                                     </span>
//                                 )}
//                             </div>

//                             <h2 className="mt-3.5 line-clamp-2 text-lg font-bold leading-snug text-slate-900 transition-colors duration-200 group-hover:text-blue-700 sm:text-[1.15rem]">
//                                 {p.title}
//                             </h2>

//                             <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
//                                 {p.excerpt}
//                             </p>

//                             <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4 mt-5 text-xs text-slate-500">
//                                 <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
//                                     <Clock size={13} className="shrink-0 text-slate-400" />
//                                     <span>{p.readTime}</span>
//                                 </span>

//                                 <span className="inline-flex items-center gap-1 font-semibold text-blue-700 transition-colors duration-200 group-hover:text-blue-800">
//                                     <span>Read article</span>
//                                     <ArrowRight
//                                         size={14}
//                                         className="transform-gpu shrink-0 transition-transform duration-300 ease-out group-hover:translate-x-1"
//                                     />
//                                 </span>
//                             </div>
//                         </div>
//                     </Link>
//                 ))}
//             </div>
//         </section>
//     );
// }