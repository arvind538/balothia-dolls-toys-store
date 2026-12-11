'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import HeroSlider from '@/components/HeroSlider';
import HomeSections from '@/components/HomeSections';

const BANNER_IMG = '/image/slider/slider4.png';

const AGE_ITEMS = [
  { title: '0-3 Years', value: '0-3', img: '/image/baby1.jpg' },
  { title: '3-6 Years', value: '3-6', img: '/image/baby2.jpg' },
  { title: '6-9 Years', value: '6-9', img: '/image/baby3.jpg' },
  { title: '9-12 Years', value: '9-12', img: '/image/baby4.jpg' },
  { title: '12+ Years', value: '12+', img: '/image/baby5.jpg' },
];

// category: slug from Admin > Categories
// search: fallback keyword when category slug is not present
const CATEGORY_ITEMS = [
  { title: 'Pretend Play & Doctor Sets', category: 'pretend-play', search: 'doctor', img: '/image/gift1.jpg' },
  { title: 'Die-Cast Cars & Vehicles', category: 'vehicles', search: 'car', img: '/image/gift2.jpg' },
  { title: 'Art & Craft Kits', category: 'art-craft', search: 'craft', img: '/image/gift3.jpg' },
  { title: 'STEM & Science Toys', category: 'stem-toys', search: 'stem', img: '/image/gift4.jpg' },
  { title: 'Puzzles & Brain Teasers', category: 'electronic-puzzles', search: 'puzzle', img: '/image/gift5.jpg' },
  { title: 'Baby & Toddler Toys', category: 'baby-toys', search: 'baby', img: '/image/gift6.jpg' },
];

const PARENT_REVIEWS = [
  {
    id: 1,
    name: 'Priya Sharma',
    role: 'Verified Parent • Jaipur',
    rating: 4.1,
    review:
      'Ordered the Pretend Play Doctor Set for my 4-year-old daughter. The plastic quality is completely non-toxic with smooth edges, and she plays with it for hours!',
    product: 'Doctor Play Set',
    category: 'pretend-play',
    search: 'doctor',
    badge: 'Top Reviewer',
    badgeType: 'gold',
    initials: 'PS',
    avatarBg: 'bg-amber-100 text-amber-800',
  },
  {
    id: 2,
    name: 'Rahul Verma',
    role: 'Verified Parent • Bengaluru',
    rating: 4.2,
    review:
      'Best STEM & Science kit at this price! My 8-year-old son built 3 working models on the very first day without any screen time. Fast delivery and neat packing.',
    product: 'STEM Science Kit',
    category: 'stem-toys',
    search: 'stem',
    badge: 'Verified Purchase',
    badgeType: 'green',
    initials: 'RV',
    avatarBg: 'bg-blue-100 text-blue-800',
  },
  {
    id: 3,
    name: 'Sneha Patel',
    role: 'Verified Parent • Ahmedabad',
    rating: 4.3,
    review:
      'The Die-Cast Metal Cars look just like real miniature cars! My nephew loved them as his birthday gift. Very sturdy build quality even after rough play.',
    product: 'Die-Cast Car Set',
    category: 'vehicles',
    search: 'car',
    badge: 'Premium Member',
    badgeType: 'cyan',
    initials: 'SP',
    avatarBg: 'bg-rose-100 text-rose-800',
  },
  {
    id: 4,
    name: 'Ankit Joshi',
    role: 'Verified Parent • Pune',
    rating: 3.7,
    review:
      'Bought the Wooden Activity Gym for my 10-month-old baby. Super safe, lightweight, and keeps him engaged every morning. Definitely ordering more toys from Balothia!',
    product: 'Baby Activity Toy',
    category: 'baby-toys',
    search: 'baby',
    badge: 'Verified Purchase',
    badgeType: 'green',
    initials: 'AJ',
    avatarBg: 'bg-emerald-100 text-emerald-800',
  },
  {
    id: 5,
    name: 'Neha Kulkarni',
    role: 'Verified Parent • Delhi NCR',
    rating: 4.5,
    review:
      'Amazing Art & Craft DIY kit! Everything was neatly organized inside the box. Kept my kids busy during summer holidays and boosted their creativity.',
    product: 'Art & Craft Box',
    category: 'art-craft',
    search: 'craft',
    badge: 'Top Reviewer',
    badgeType: 'gold',
    initials: 'NK',
    avatarBg: 'bg-purple-100 text-purple-800',
  },
];

function ParentReviewsSection({ getProductFilterHref }) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [visibleCards, setVisibleCards] = useState(3);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(0);

  // Mobile: 1 card | Tablet: 2 cards | Desktop: 3 cards
  useEffect(() => {
    const updateVisibleCards = () => {
      if (window.innerWidth < 640) {
        setVisibleCards(1);
      } else if (window.innerWidth < 1024) {
        setVisibleCards(2);
      } else {
        setVisibleCards(3);
      }
    };

    updateVisibleCards();
    window.addEventListener('resize', updateVisibleCards);
    return () => window.removeEventListener('resize', updateVisibleCards);
  }, []);

  const maxIndex = Math.max(0, PARENT_REVIEWS.length - visibleCards);

  useEffect(() => {
    if (activeIndex > maxIndex) {
      setActiveIndex(maxIndex);
    }
  }, [activeIndex, maxIndex]);

  // Auto-scroll every 3 seconds
  useEffect(() => {
    if (isPaused || maxIndex === 0) return;

    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 3000);

    return () => clearInterval(interval);
  }, [isPaused, maxIndex]);

  const handleTouchStart = (e) => {
    setIsPaused(true);
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 40) {
      setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    } else if (diff < -40) {
      setActiveIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
    }
    setIsPaused(false);
  };

  const badgeStyles = {
    gold: 'border-amber-200 bg-amber-50 text-amber-800',
    green: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    cyan: 'border-sky-200 bg-sky-50 text-sky-700',
  };

  return (
    <section className="w-full border-slate-200/70 bg-[#f3f6fa] py-12 sm:py-8">
      <div className="wrap">
        {/* Heading & Rating Summary */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            What Our Customers Say
          </h2>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Indian parents reviews — See why thousands of families love shopping with us.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm">
            <div className="flex items-center gap-0.5 text-amber-400" aria-label="4.9 out of 5 stars">
              {[...Array(5)].map((_, i) => (
                <svg key={i} className="h-5 w-5 fill-current" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <span className="font-bold text-slate-900">4.9 out of 5</span>
            <span className="text-slate-400">(2,400+ reviews)</span>
          </div>
        </div>

        {/* Auto-Scrolling Cards Track */}
        <div
          className="relative mt-8 overflow-x-clip py-2"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="flex transition-transform duration-700 ease-in-out will-change-transform"
            style={{
              transform: `translateX(-${activeIndex * (100 / visibleCards)}%)`,
            }}
          >
            {PARENT_REVIEWS.map((item) => {
              const targetHref = getProductFilterHref(item);

              return (
                <div
                  key={item.id}
                  style={{ flex: `0 0 ${100 / visibleCards}%` }}
                  className="min-w-0 px-2 sm:px-3"
                >
                  <article
                    role="link"
                    tabIndex={0}
                    onClick={() => router.push(targetHref)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        router.push(targetHref);
                      }
                    }}
                    aria-label={`View ${item.product} reviewed by ${item.name}`}
                    className="group flex h-full min-w-0 cursor-pointer flex-col justify-between rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-amber-200 hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)] focus:outline-none focus:ring-2 focus:ring-amber-400 sm:p-6"
                  >
                    <div className="min-w-0">
                      {/* Header Row */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-amber-200 text-sm font-extrabold sm:h-12 sm:w-12 ${item.avatarBg}`}
                          >
                            {item.initials}
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold text-slate-900 transition-colors group-hover:text-orange-600 sm:text-base">
                              {item.name}
                            </h3>
                            <p className="truncate text-xs font-medium text-slate-400">
                              {item.role}
                            </p>
                          </div>
                        </div>

                        <span
                          aria-hidden="true"
                          className="shrink-0 select-none font-serif text-3xl font-black leading-none text-amber-200 sm:text-4xl"
                        >
                          &rdquo;
                        </span>
                      </div>

                      {/* Star Rating */}
                      <div className="mt-4 flex items-center gap-1 text-amber-400">
                        {[...Array(5)].map((_, idx) => (
                          <svg
                            key={idx}
                            className={`h-4 w-4 ${idx < item.rating ? 'fill-current' : 'fill-slate-200'}`}
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        ))}
                      </div>

                      {/* Review Text */}
                      <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
                        &ldquo;{item.review}&rdquo;
                      </p>
                    </div>

                    {/* Footer: Filter Link + Badge */}
                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                      <Link
                        href={targetHref}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex min-w-0 items-center gap-1.5 text-xs font-bold text-orange-600 transition-colors hover:text-orange-700 hover:underline"
                      >
                        <svg
                          className="h-3.5 w-3.5 shrink-0"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                          />
                        </svg>
                        <span className="truncate">{item.product}</span>
                      </Link>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(targetHref);
                        }}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-transform active:scale-95 ${badgeStyles[item.badgeType]
                          }`}
                      >
                        {item.badgeType === 'gold' && '★'}
                        {item.badgeType === 'green' && '✓'}
                        {item.badgeType === 'cyan' && '◆'}
                        <span>{item.badge}</span>
                      </button>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pagination Dots */}
        <div className="mt-6 flex items-center justify-center gap-2">
          {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Go to review slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${activeIndex === idx
                ? 'w-6 bg-slate-900'
                : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
            />
          ))}
        </div>

        {/* Bottom Trust Line */}
        <p className="mt-5 text-center text-sm font-medium text-slate-600">
          Join <span className="font-bold text-orange-600">10,000+</span> happy customers shopping with us
        </p>
      </div>
    </section>
  );
}

export default function Home() {
  const [slugs, setSlugs] = useState(null);

  useEffect(() => {
    api('/categories', { auth: false })
      .then((list) => setSlugs(new Set((list || []).map((c) => c.slug))))
      .catch(() => setSlugs(new Set()));
  }, []);

  // Category slug exists -> filter by category; otherwise fallback to single keyword search
  const getProductFilterHref = (item) =>
    item.category && slugs?.has(item.category)
      ? `/products?category=${encodeURIComponent(item.category)}`
      : `/products?search=${encodeURIComponent(item.search || item.product)}`;

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f3f6fa]">
      <HeroSlider />

      {/* Product Cards */}
      <div
        className="
          [&_article]:!rounded-2xl [&_article]:!bg-white [&_article]:!shadow-[0_4px_18px_rgba(15,23,42,0.05)] [&_article]:transition-all [&_article]:duration-300 [&_article]:hover:!-translate-y-0.5 [&_article]:hover:!shadow-[0_10px_26px_rgba(15,23,42,0.08)]
          [&_.card]:!rounded-2xl [&_.card]:!bg-white [&_.card]:!shadow-[0_4px_18px_rgba(15,23,42,0.05)] [&_.card]:transition-all [&_.card]:duration-300 [&_.card]:hover:!-translate-y-0.5 [&_.card]:hover:!shadow-[0_10px_26px_rgba(15,23,42,0.08)]
          [&_article_h3]:!mt-2.5 [&_article_h3]:!mb-2.5 [&_article_h3]:!leading-snug
          [&_article_h4]:!mt-2.5 [&_article_h4]:!mb-2.5 [&_article_h4]:!leading-snug
          [&_article_a[href*='/products/']]:!mt-1.5 [&_article_a[href*='/products/']]:!mb-2 [&_article_a[href*='/products/']]:!leading-snug
          [&_.card_h3]:!mt-2.5 [&_.card_h3]:!mb-2.5 [&_.card_h3]:!leading-snug
          [&_.card_h4]:!mt-2.5 [&_.card_h4]:!mb-2.5 [&_.card_h4]:!leading-snug
        "
      >
        <HomeSections />
      </div>

      {/* Shop By Category */}
      <section className="wrap pb-8 pt-6 sm:pb-10">
        <h2 className="mb-4 text-center text-xl font-extrabold text-slate-900 sm:text-2xl">
          Shop By Category
        </h2>
        <h2 className="mt-4  pb-4 text-sm text-slate-500 sm:text-base text-center">
          Age-appropriate toys that grow with your child, from first rattles to advanced kits
        </h2>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:gap-8 m-5 p-5">
          {CATEGORY_ITEMS.map((item) => (
            <Link
              key={item.title}
              href={getProductFilterHref(item)}
              className="group flex flex-col items-center rounded-2xl bg-white p-2.5 text-center shadow-[0_4px_18px_rgba(15,23,42,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_26px_rgba(15,23,42,0.08)] sm:p-3.5"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#f8fafc]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.img}
                  alt={item.title}
                  className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-105"
                  draggable={false}
                />
              </div>

              <span className="mt-3 mb-1.5 text-sm font-bold leading-snug text-slate-900 transition-colors duration-300 group-hover:text-blue-600 sm:text-base lg:text-lg">
                {item.title}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Full-Width Responsive Store Banner */}
      <section className="w-full py-3 sm:py-5">
        <Link
          href="/products"
          aria-label="Classic Dolls and Toys Store — Shop Now"
          className="block w-full overflow-hidden bg-white"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={encodeURI(BANNER_IMG)}
            alt="Classic Dolls & Toys Store Banner"
            loading="lazy"
            decoding="async"
            draggable={false}
            className="block h-auto w-full max-w-full object-contain object-center"
          />
        </Link>
      </section>

      {/* Shop By Age */}
      <section className="wrap pb-12 pt-6 sm:pt-8">
        <h2 className="mb-6 text-center text-xl font-extrabold text-slate-900 sm:text-2xl">
          Shop By Age
        </h2>
        <h2 className="mt-2 text-sm text-slate-500 sm:text-base text-center">
          Age-appropriate toys that grow with your child, from first rattles to advanced kits
        </h2>

        <div className="no-scrollbar -mx-3 flex gap-4 overflow-x-auto px-4 pt-2 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 md:grid-cols-5 md:gap-6">
          {AGE_ITEMS.map((item) => (
            <Link
              key={item.value}
              href={`/products?ageGroup=${encodeURIComponent(item.value)}`}
              className="group flex w-36 shrink-0 flex-col items-center p-2 text-center sm:w-auto sm:p-3"
            >
              <div className="relative flex aspect-square w-28 items-center justify-center overflow-hidden rounded-full transition-all duration-300 ease-out group-hover:-translate-y-1.5 group-hover:drop-shadow-[0_12px_18px_rgba(15,23,42,0.16)] sm:w-32 md:w-36 lg:w-40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.img}
                  alt={item.title}
                  className="h-full w-full transform-gpu object-cover object-top mix-blend-multiply transition-transform duration-300 ease-out group-hover:scale-105"
                  draggable={false}
                />
              </div>

              <span className="mt-3.5 text-sm font-bold leading-snug text-slate-800 transition-all duration-300 group-hover:translate-y-0.5 group-hover:text-blue-600 sm:text-base">
                {item.title}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Customer Reviews Section */}
      <ParentReviewsSection getProductFilterHref={getProductFilterHref} />
    </main>
  );
}















// 'use client';

// import Link from 'next/link';
// import { useEffect, useState } from 'react';
// import { api } from '@/lib/api';
// import HeroSlider from '@/components/HeroSlider';
// import HomeSections from '@/components/HomeSections';

// const BANNER_IMG = '/image/slider/slider4.png';

// const AGE_ITEMS = [
//   { title: '0-3 Years', value: '0-3', img: '/image/baby1.jpg' },
//   { title: '3-6 Years', value: '3-6', img: '/image/baby2.jpg' },
//   { title: '6-9 Years', value: '6-9', img: '/image/baby3.jpg' },
//   { title: '9-12 Years', value: '9-12', img: '/image/baby4.jpg' },
//   { title: '12+ Years', value: '12+', img: '/image/baby5.jpg' },
// ];

// // category: the slug of a category from Admin > Categories (shown next to the name, for example /stem-toys).
// // search: a fallback keyword, used while that category does not exist yet.
// const CATEGORY_ITEMS = [
//   { title: 'Pretend Play & Doctor Sets', category: 'pretend-play', search: 'doctor', img: '/image/gift1.jpg' },
//   { title: 'Die-Cast Cars & Vehicles', category: 'vehicles', search: 'car', img: '/image/gift2.jpg' },
//   { title: 'Art & Craft Kits', category: 'art-craft', search: 'craft', img: '/image/gift3.jpg' },
//   { title: 'STEM & Science Toys', category: 'stem-toys', search: 'stem', img: '/image/gift4.jpg' },
//   { title: 'Puzzles & Brain Teasers', category: 'electronic-puzzles', search: 'puzzle', img: '/image/gift5.jpg' },
//   { title: 'Baby & Toddler Toys', category: 'baby-toys', search: 'baby', img: '/image/gift6.jpg' },
// ];

// export default function Home() {
//   // The slugs of the categories that really exist in the database.
//   const [slugs, setSlugs] = useState(null);

//   useEffect(() => {
//     api('/categories', { auth: false })
//       .then((list) => setSlugs(new Set((list || []).map((c) => c.slug))))
//       .catch(() => setSlugs(new Set()));
//   }, []);

//   // Open the category if it exists. Otherwise fall back to a keyword search, so the visitor never lands on an empty page.
//   const categoryHref = (item) =>
//     slugs?.has(item.category)
//       ? `/products?category=${encodeURIComponent(item.category)}`
//       : `/products?search=${encodeURIComponent(item.search)}`;

//   return (
//     <main className="min-h-screen overflow-x-clip bg-[#f3f6fa]">
//       <HeroSlider />

//       {/* Product Cards: Clean White Surface, Soft Shadow & Title Top/Bottom Spacing */}
//       <div
//         className="
//           [&_article]:!rounded-2xl [&_article]:!bg-white [&_article]:!shadow-[0_4px_18px_rgba(15,23,42,0.05)] [&_article]:transition-all [&_article]:duration-300 [&_article]:hover:!-translate-y-0.5 [&_article]:hover:!shadow-[0_10px_26px_rgba(15,23,42,0.08)]
//           [&_.card]:!rounded-2xl [&_.card]:!bg-white [&_.card]:!shadow-[0_4px_18px_rgba(15,23,42,0.05)] [&_.card]:transition-all [&_.card]:duration-300 [&_.card]:hover:!-translate-y-0.5 [&_.card]:hover:!shadow-[0_10px_26px_rgba(15,23,42,0.08)]
//           [&_article_h3]:!mt-2.5 [&_article_h3]:!mb-2.5 [&_article_h3]:!leading-snug
//           [&_article_h4]:!mt-2.5 [&_article_h4]:!mb-2.5 [&_article_h4]:!leading-snug
//           [&_article_a[href*='/products/']]:!mt-1.5 [&_article_a[href*='/products/']]:!mb-2 [&_article_a[href*='/products/']]:!leading-snug
//           [&_.card_h3]:!mt-2.5 [&_.card_h3]:!mb-2.5 [&_.card_h3]:!leading-snug
//           [&_.card_h4]:!mt-2.5 [&_.card_h4]:!mb-2.5 [&_.card_h4]:!leading-snug
//         "
//       >
//         <HomeSections />
//       </div>

//       {/* Shop By Category */}
//       <section className="wrap pb-8 pt-6 sm:pb-10">
//         <h2 className="mb-6 text-center text-xl font-extrabold text-slate-900 sm:text-2xl">
//           Shop By Category
//         </h2>

//         {/* Mobile: 2 columns | Tablet and desktop: 3 columns */}
//         <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:gap-8">
//           {CATEGORY_ITEMS.map((item) => (
//             <Link
//               key={item.title}
//               href={categoryHref(item)}
//               className="group flex flex-col items-center rounded-2xl bg-white p-2.5 text-center shadow-[0_4px_18px_rgba(15,23,42,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_26px_rgba(15,23,42,0.08)] sm:p-3.5"
//             >
//               <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#f8fafc]">
//                 {/* eslint-disable-next-line @next/next/no-img-element */}
//                 <img
//                   src={item.img}
//                   alt={item.title}
//                   className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-105"
//                   draggable={false}
//                 />
//               </div>

//               <span className="mt-3 mb-1.5 text-sm font-bold leading-snug text-slate-900 transition-colors duration-300 group-hover:text-blue-600 sm:text-base lg:text-lg">
//                 {item.title}
//               </span>
//             </Link>
//           ))}
//         </div>
//       </section>

//       {/* Full-Width Responsive Store Banner (No Hover, No Cropping) */}
//       <section className="w-full py-3 sm:py-5">
//         <Link
//           href="/products"
//           aria-label="Classic Dolls and Toys Store — Shop Now"
//           className="block w-full overflow-hidden bg-white"
//         >
//           {/* eslint-disable-next-line @next/next/no-img-element */}
//           <img
//             src={encodeURI(BANNER_IMG)}
//             alt="Classic Dolls & Toys Store Banner"
//             loading="lazy"
//             decoding="async"
//             draggable={false}
//             className="block h-auto w-full max-w-full object-contain object-center"
//           />
//         </Link>
//       </section>

//       {/* Shop By Age — Full Head Visibility + Smooth Hover */}
//       <section className="wrap pb-12 pt-6 sm:pt-8">
//         <h2 className="mb-6 text-center text-xl font-extrabold text-slate-900 sm:text-2xl">
//           Shop By Age
//         </h2>

//         {/* Mobile: horizontal scroll | Tablet: 3 columns | Desktop: 5 columns */}
//         <div className="no-scrollbar -mx-3 flex gap-4 overflow-x-auto px-4 pt-2 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 md:grid-cols-5 md:gap-6">
//           {AGE_ITEMS.map((item) => (
//             <Link
//               key={item.value}
//               href={`/products?ageGroup=${encodeURIComponent(item.value)}`}
//               className="group flex w-36 shrink-0 flex-col items-center p-2 text-center sm:w-auto sm:p-3"
//             >
//               <div className="relative flex aspect-square w-28 items-center justify-center overflow-hidden rounded-full transition-all duration-300 ease-out group-hover:-translate-y-1.5 group-hover:drop-shadow-[0_12px_18px_rgba(15,23,42,0.16)] sm:w-32 md:w-36 lg:w-40">
//                 {/* eslint-disable-next-line @next/next/no-img-element */}
//                 <img
//                   src={item.img}
//                   alt={item.title}
//                   className="h-full w-full transform-gpu object-cover object-top mix-blend-multiply transition-transform duration-300 ease-out group-hover:scale-105"
//                   draggable={false}
//                 />
//               </div>

//               <span className="mt-3.5 text-sm font-bold leading-snug text-slate-800 transition-all duration-300 group-hover:translate-y-0.5 group-hover:text-blue-600 sm:text-base">
//                 {item.title}
//               </span>
//             </Link>
//           ))}
//         </div>
//       </section>
//     </main>
//   );
// }