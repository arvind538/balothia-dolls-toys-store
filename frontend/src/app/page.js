'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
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

// category: the slug of a category from Admin > Categories (shown next to the name, for example /stem-toys).
// search: a fallback keyword, used while that category does not exist yet.
const CATEGORY_ITEMS = [
  { title: 'Pretend Play & Doctor Sets', category: 'pretend-play', search: 'doctor', img: '/image/gift1.jpg' },
  { title: 'Die-Cast Cars & Vehicles', category: 'vehicles', search: 'car', img: '/image/gift2.jpg' },
  { title: 'Art & Craft Kits', category: 'art-craft', search: 'craft', img: '/image/gift3.jpg' },
  { title: 'STEM & Science Toys', category: 'stem-toys', search: 'stem', img: '/image/gift4.jpg' },
  { title: 'Puzzles & Brain Teasers', category: 'electronic-puzzles', search: 'puzzle', img: '/image/gift5.jpg' },
  { title: 'Baby & Toddler Toys', category: 'baby-toys', search: 'baby', img: '/image/gift6.jpg' },
];

export default function Home() {
  // The slugs of the categories that really exist in the database.
  const [slugs, setSlugs] = useState(null);

  useEffect(() => {
    api('/categories', { auth: false })
      .then((list) => setSlugs(new Set((list || []).map((c) => c.slug))))
      .catch(() => setSlugs(new Set()));
  }, []);

  // Open the category if it exists. Otherwise fall back to a keyword search, so the visitor never lands on an empty page.
  const categoryHref = (item) =>
    slugs?.has(item.category)
      ? `/products?category=${encodeURIComponent(item.category)}`
      : `/products?search=${encodeURIComponent(item.search)}`;

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f3f6fa]">
      <HeroSlider />

      {/* Product Cards: Clean White Surface, Soft Shadow & Title Top/Bottom Spacing */}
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
        <h2 className="mb-6 text-center text-xl font-extrabold text-slate-900 sm:text-2xl">
          Shop By Category
        </h2>

        {/* Mobile: 2 columns | Tablet and desktop: 3 columns */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:gap-8">
          {CATEGORY_ITEMS.map((item) => (
            <Link
              key={item.title}
              href={categoryHref(item)}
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

      {/* Full-Width Responsive Store Banner (No Hover, No Cropping) */}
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

      {/* Shop By Age — Full Head Visibility + Smooth Hover */}
      <section className="wrap pb-12 pt-6 sm:pt-8">
        <h2 className="mb-6 text-center text-xl font-extrabold text-slate-900 sm:text-2xl">
          Shop By Age
        </h2>

        {/* Mobile: horizontal scroll | Tablet: 3 columns | Desktop: 5 columns */}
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
    </main>
  );
}