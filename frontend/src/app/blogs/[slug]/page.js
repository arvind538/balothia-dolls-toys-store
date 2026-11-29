import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, Clock, ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import { POSTS } from '@/lib/blogs';
import { SITE } from '@/lib/siteInfo';
import RichBlocks from '@/components/RichBlocks';
import BlogImage from '@/components/BlogImage';

export function generateStaticParams() {
    return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const post = POSTS.find((p) => p.slug === slug);
    return post
        ? {
            title: `${post.title} | ${SITE.name}`,
            description: post.excerpt,
            openGraph: post.image ? { images: [post.image] } : undefined,
        }
        : {};
}

export default async function BlogPost({ params }) {
    const { slug } = await params;
    const post = POSTS.find((p) => p.slug === slug);
    if (!post) notFound();
    const more = POSTS.filter((p) => p.slug !== slug).slice(0, 2);

    return (
        <main className="min-h-screen overflow-x-clip bg-[radial-gradient(circle_at_top,#F4EDE2_0%,#FAF7F2_45%,#F6F2EA_100%)] text-slate-800">
            <div className="wrap mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">

                {/* Breadcrumb */}
                <nav
                    aria-label="Breadcrumb"
                    className="no-scrollbar mb-6 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-xs font-medium text-slate-500 sm:text-sm"
                >
                    <Link href="/" className="transition hover:text-[#0b2a5b] hover:underline">
                        Home
                    </Link>
                    <ChevronRight size={14} className="shrink-0 text-slate-400" />
                    <Link href="/blogs" className="transition hover:text-[#0b2a5b] hover:underline">
                        Blog
                    </Link>
                    <ChevronRight size={14} className="shrink-0 text-slate-400" />
                    <span
                        aria-current="page"
                        className="max-w-[55vw] truncate font-bold text-[#0b2a5b] sm:max-w-none"
                    >
                        {post.title}
                    </span>
                </nav>

                {/* Main Article Card */}
                <article className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-amber-900/10 bg-white shadow-[0_20px_50px_-18px_rgba(11,42,91,0.14)]">

                    {/* Hero Image */}
                    <div className="border-b border-stone-100 bg-[#FAF7F2]">
                        <BlogImage
                            post={post}
                            priority
                            className="aspect-[16/10] w-full sm:aspect-[16/9]"
                            emojiClassName="text-7xl sm:text-8xl"
                        />
                    </div>

                    {/* Article Header & Body */}
                    <div className="px-5 py-7 sm:px-9 sm:py-9">
                        <div>
                            {post.category && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-[#FAF6EE] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0b2a5b]">
                                    <Sparkles size={12} className="text-amber-700" />
                                    {post.category}
                                </span>
                            )}

                            <h1 className="mt-3.5 text-2xl font-black leading-tight tracking-tight text-[#0b2a5b] sm:text-4xl">
                                {post.title}
                            </h1>

                            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-slate-500 sm:text-sm">
                                <span className="font-semibold text-slate-700">By {SITE.name || 'Balothia'}</span>
                                <span className="hidden h-3.5 w-px bg-stone-300 sm:inline-block" />
                                <span>{post.date}</span>
                                <span className="hidden h-3.5 w-px bg-stone-300 sm:inline-block" />
                                <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                                    <Clock size={14} /> {post.readTime}
                                </span>
                            </p>
                        </div>

                        <div className="mt-6 border-t border-stone-100 pt-6 text-slate-700">
                            <RichBlocks blocks={post.blocks} />
                        </div>

                        {/* Bottom CTA Banner */}
                        <div className="mt-10 rounded-2xl border border-amber-200/30 bg-gradient-to-br from-[#071B3D] via-[#0B2A5B] to-[#133873] p-6 text-center text-white shadow-md sm:p-8">
                            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300">
                                Curated For Little Learners
                            </span>
                            <p className="mt-1.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                                Ready to find the perfect toy?
                            </p>
                            <p className="mx-auto mt-1.5 max-w-md text-xs leading-6 text-blue-100/90 sm:text-sm">
                                Browse our educational toys and dolls, thoughtfully chosen with every age and stage in mind.
                            </p>
                            <Link
                                href="/products"
                                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-300 px-6 py-3 text-xs font-extrabold text-[#071B3D] shadow-sm transition hover:-translate-y-0.5 hover:bg-amber-200 sm:text-sm"
                            >
                                Shop Now <ArrowRight size={16} />
                            </Link>
                        </div>
                    </div>
                </article>

                {/* Keep Reading Section */}
                {more.length > 0 && (
                    <section className="mx-auto mt-10 max-w-3xl">
                        <div className="flex items-center gap-2">
                            <BookOpen size={17} className="text-amber-700" />
                            <h2 className="text-base font-extrabold tracking-tight text-[#0b2a5b] sm:text-lg">
                                Keep Reading
                            </h2>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            {more.map((p) => (
                                <Link
                                    key={p.slug}
                                    href={`/blogs/${p.slug}`}
                                    className="group flex min-w-0 items-center gap-3.5 rounded-2xl border border-amber-900/10 bg-white p-3.5 shadow-[0_12px_28px_-16px_rgba(11,42,91,0.12)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-[#0b2a5b]/30 hover:shadow-[0_18px_36px_-16px_rgba(11,42,91,0.18)]"
                                >
                                    <BlogImage
                                        post={p}
                                        className="h-16 w-20 shrink-0 overflow-hidden rounded-xl sm:h-20 sm:w-24"
                                        imgClassName="transition-transform duration-300 group-hover:scale-105"
                                        emojiClassName="text-3xl"
                                    />
                                    <span className="min-w-0 flex-1">
                                        <span className="line-clamp-2 text-sm font-extrabold leading-snug text-[#0b2a5b] transition-colors group-hover:text-amber-800 sm:text-base">
                                            {p.title}
                                        </span>
                                        <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                                            <Clock size={12} className="text-amber-700" />
                                            {p.readTime}
                                        </span>
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </main>
    );
}















// import Link from 'next/link';
// import { notFound } from 'next/navigation';
// import { ChevronRight, Clock, ArrowRight } from 'lucide-react';
// import { POSTS } from '@/lib/blogs';
// import { SITE } from '@/lib/siteInfo';
// import RichBlocks from '@/components/RichBlocks';
// import BlogImage from '@/components/BlogImage';

// export function generateStaticParams() {
//     return POSTS.map((p) => ({ slug: p.slug }));
// }

// export async function generateMetadata({ params }) {
//     const { slug } = await params;
//     const post = POSTS.find((p) => p.slug === slug);
//     return post
//         ? {
//             title: `${post.title} | ${SITE.name}`,
//             description: post.excerpt,
//             openGraph: post.image ? { images: [post.image] } : undefined,
//         }
//         : {};
// }

// export default async function BlogPost({ params }) {
//     const { slug } = await params;
//     const post = POSTS.find((p) => p.slug === slug);
//     if (!post) notFound();
//     const more = POSTS.filter((p) => p.slug !== slug).slice(0, 2);

//     return (
//         <div className="wrap py-5 sm:py-8">
//             <nav
//                 aria-label="Breadcrumb"
//                 className="no-scrollbar mb-4 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-xs text-slate-500 sm:text-sm"
//             >
//                 <Link href="/" className="transition hover:text-blue-700 hover:underline">
//                     Home
//                 </Link>
//                 <ChevronRight size={14} className="shrink-0 text-slate-300" />
//                 <Link href="/blogs" className="transition hover:text-blue-700 hover:underline">
//                     Blog
//                 </Link>
//                 <ChevronRight size={14} className="shrink-0 text-slate-300" />
//                 <span
//                     aria-current="page"
//                     className="max-w-[55vw] truncate font-medium text-slate-800 sm:max-w-none"
//                 >
//                     {post.title}
//                 </span>
//             </nav>

//             <article className="mx-auto max-w-3xl">
//                 {/* Responsive Hero Image */}
//                 <BlogImage
//                     post={post}
//                     priority
//                     className="aspect-[16/10] w-full rounded-2xl shadow-sm sm:aspect-[16/9]"
//                     emojiClassName="text-7xl sm:text-8xl"
//                 />

//                 <div className="mt-6">
//                     {post.category && (
//                         <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
//                             {post.category}
//                         </span>
//                     )}
//                     <h1 className="mt-3 text-2xl font-extrabold leading-tight text-[#0b2a5b] sm:text-4xl">
//                         {post.title}
//                     </h1>
//                     <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
//                         <span>By {SITE.name}</span>
//                         <span>{post.date}</span>
//                         <span className="inline-flex items-center gap-1">
//                             <Clock size={14} /> {post.readTime}
//                         </span>
//                     </p>
//                 </div>

//                 <div className="mt-5 border-t border-slate-200/80 pt-4">
//                     <RichBlocks blocks={post.blocks} />
//                 </div>

//                 <div className="mt-10 rounded-2xl bg-blue-50 p-6 text-center sm:p-8">
//                     <p className="text-lg font-extrabold text-[#0b2a5b]">
//                         Ready to find the perfect toy?
//                     </p>
//                     <p className="mt-1 text-sm text-slate-600">
//                         Browse our educational toys and dolls, chosen with every age in mind.
//                     </p>
//                     <Link href="/products" className="btn mt-4 inline-flex items-center gap-1.5">
//                         Shop now <ArrowRight size={16} />
//                     </Link>
//                 </div>
//             </article>

//             {more.length > 0 && (
//                 <section className="mx-auto mt-12 max-w-3xl">
//                     <h2 className="text-lg font-extrabold text-[#0b2a5b]">Keep reading</h2>
//                     <div className="mt-4 grid gap-4 sm:grid-cols-2">
//                         {more.map((p) => (
//                             <Link
//                                 key={p.slug}
//                                 href={`/blogs/${p.slug}`}
//                                 className="card group flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
//                             >
//                                 <BlogImage
//                                     post={p}
//                                     className="h-16 w-20 shrink-0 rounded-xl sm:h-20 sm:w-24"
//                                     imgClassName="group-hover:scale-105"
//                                     emojiClassName="text-3xl"
//                                 />
//                                 <span className="min-w-0 flex-1">
//                                     <span className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 transition-colors group-hover:text-blue-700 sm:text-base">
//                                         {p.title}
//                                     </span>
//                                     <span className="mt-1 block text-xs text-slate-500">
//                                         {p.readTime}
//                                     </span>
//                                 </span>
//                             </Link>
//                         ))}
//                     </div>
//                 </section>
//             )}
//         </div>
//     );
// }