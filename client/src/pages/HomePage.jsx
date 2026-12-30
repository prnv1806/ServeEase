import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Droplets,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
  Zap,
} from 'lucide-react';
import axiosClient from '../api/axiosClient.js';
import TransitionWrapper from '../components/TransitionWrapper.jsx';
import { Skeleton } from '../components/ui/Skeletons.jsx';
import Button from '../components/ui/Button.jsx';

const CATEGORY_IMAGES = {
  electric:
    'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=80',
  plumb:
    'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=1000&q=80',
  clean:
    'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1000&q=80',
  appliance:
    'https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?auto=format&fit=crop&w=1000&q=80',
  carpent:
    'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1000&q=80',
  paint:
    'https://images.unsplash.com/photo-1745665777586-09381ba528d6?auto=format&fit=crop&w=1000&q=80',
  fallback:
    'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1000&q=80',
};

function getCategoryIcon(slug = '', name = '') {
  const key = `${slug} ${name}`.toLowerCase();
  if (key.includes('electric')) return Zap;
  if (key.includes('plumb')) return Droplets;
  if (key.includes('clean')) return Sparkles;
  return Wrench;
}

function getCategoryImage(slug = '', name = '') {
  const key = `${slug} ${name}`.toLowerCase();
  if (key.includes('electric')) return CATEGORY_IMAGES.electric;
  if (key.includes('plumb')) return CATEGORY_IMAGES.plumb;
  if (key.includes('clean')) return CATEGORY_IMAGES.clean;
  if (key.includes('appliance')) return CATEGORY_IMAGES.appliance;
  if (key.includes('carpent')) return CATEGORY_IMAGES.carpent;
  if (key.includes('paint')) return CATEGORY_IMAGES.paint;
  return CATEGORY_IMAGES.fallback;
}

export default function HomePage() {
  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await axiosClient.get('/categories');
      return res.data.data || [];
    },
  });

  return (
    <TransitionWrapper className="space-y-16 pb-20">
      {/* Urban Company-Inspired Minimalist 2-Column Split Hero */}
      <section className="relative overflow-hidden border-b border-[#E7E5E4] dark:border-[#44403C] bg-[#FFFBEB] dark:bg-[#1C1917]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 rounded-full bg-[#F59E0B]/10 dark:bg-[#C2410C]/15 blur-3xl"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Headline + Bordered "What are you looking for?" Service Picker */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] dark:bg-[#3F3A36] border border-[#E7E5E4] dark:border-[#44403C] text-[#92400E] dark:text-[#FCD34D] text-xs font-semibold tracking-wide uppercase">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C2410C] dark:text-[#FB923C]" />
                  Verified Local Professionals
                </span>
                <h1 className="mt-4 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#292524] dark:text-[#FAFAF9]">
                  Home services at your doorstep
                </h1>
                <p className="mt-3 text-base sm:text-lg text-[#57534E] dark:text-[#A8A29E] max-w-xl leading-relaxed">
                  Discover, book, and track admin-verified local professionals in conflict-free fixed slots with pay-after-service peace of mind.
                </p>
              </div>

              {/* Bordered Service-Picker Card */}
              <div className="rounded-2xl bg-white dark:bg-[#292524] border border-[#E7E5E4] dark:border-[#44403C] p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm sm:text-base font-semibold text-[#292524] dark:text-[#FAFAF9]">
                    What are you looking for?
                  </h2>
                  <Link
                    to="/providers"
                    className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline shrink-0"
                  >
                    Browse all &rarr;
                  </Link>
                </div>

                {isLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[1, 2, 3, 4].map((i) => (
                      <Skeleton key={i} className="h-24 rounded-xl" />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {categories.map((cat) => {
                      const Icon = getCategoryIcon(cat.slug, cat.name);
                      return (
                        <Link
                          key={cat.id}
                          to={`/providers?categoryId=${cat.id}`}
                          className="group rounded-xl border border-[#E7E5E4] dark:border-[#44403C] bg-[#FFFBEB]/70 dark:bg-[#1C1917]/70 p-3.5 flex flex-col items-center text-center gap-2.5 hover:border-[#C2410C] dark:hover:border-[#FB923C] hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] hover:-translate-y-0.5 hover:shadow-sm transition-all duration-150"
                        >
                          <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#292524] border border-[#E7E5E4] dark:border-[#44403C] text-[#C2410C] dark:text-[#FB923C] flex items-center justify-center group-hover:bg-[#C2410C] group-hover:text-white group-hover:border-[#C2410C] transition-colors">
                            <Icon className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-semibold text-[#292524] dark:text-[#FAFAF9] leading-tight">
                            {cat.name}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <Button asChild size="lg" className="flex-1 sm:flex-initial">
                    <Link to="/providers">
                      Browse Professionals
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="flex-1 sm:flex-initial">
                    <Link to="/register?role=PROVIDER">Join as a Provider</Link>
                  </Button>
                </div>
              </div>
            </div>

            {/* Right Column: 2x2 Visual Bento Collage with Full-Bleed Photos + Floating Trust Badges */}
            <div className="lg:col-span-6 relative">
              <div className="grid grid-cols-2 gap-4 items-start">
                {(isLoading ? [0, 1, 2, 3] : categories.slice(0, 4)).map((item, idx) => {
                  const isOffset = idx % 2 === 1;
                  if (isLoading) {
                    return (
                      <Skeleton
                        key={idx}
                        className={`h-44 sm:h-48 rounded-2xl ${isOffset ? 'mt-6' : ''}`}
                      />
                    );
                  }
                  const Icon = getCategoryIcon(item.slug, item.name);
                  const bgImage = getCategoryImage(item.slug, item.name);
                  return (
                    <Link
                      key={item.id}
                      to={`/providers?categoryId=${item.id}`}
                      className={`group relative overflow-hidden rounded-2xl border border-[#E7E5E4] dark:border-[#44403C] min-h-[184px] sm:min-h-[204px] flex flex-col justify-between p-5 shadow-sm hover:shadow-xl transition-all duration-300 ${
                        isOffset ? 'sm:mt-6' : ''
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-cover bg-center group-hover:scale-105 transition-transform duration-500"
                        style={{ backgroundImage: `url(${bgImage})` }}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-r from-[#1C1917]/90 via-[#1C1917]/65 to-transparent"
                      />

                      <div className="relative z-10 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-[#FEF3C7] text-[11px] font-semibold">
                          <Icon className="w-3.5 h-3.5 text-[#FBBF24]" />
                          Verified
                        </span>
                      </div>

                      <div className="relative z-10 mt-6 space-y-2 max-w-[90%]">
                        <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
                          {item.name}
                        </h3>
                        <p className="text-xs text-white/85 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Floating Trust Badges */}
              <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-4 sm:left-4 sm:right-4 flex flex-wrap items-center justify-center sm:justify-between gap-2 pointer-events-none z-20">
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 dark:bg-[#292524]/95 backdrop-blur-md border border-[#E7E5E4] dark:border-[#44403C] shadow-md text-xs font-semibold text-[#292524] dark:text-[#FAFAF9]">
                  <ShieldCheck className="w-4 h-4 text-[#C2410C] dark:text-[#FB923C]" />
                  Admin-Verified Pros
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 dark:bg-[#292524]/95 backdrop-blur-md border border-[#E7E5E4] dark:border-[#44403C] shadow-md text-xs font-semibold text-[#292524] dark:text-[#FAFAF9]">
                  <Clock className="w-4 h-4 text-[#F59E0B] dark:text-[#FBBF24]" />
                  Zero Double-Booking
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 dark:bg-[#292524]/95 backdrop-blur-md border border-[#E7E5E4] dark:border-[#44403C] shadow-md text-xs font-semibold text-[#292524] dark:text-[#FAFAF9]">
                  <CheckCircle2 className="w-4 h-4 text-[#065F46] dark:text-[#6EE7B7]" />
                  Pay After Service
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust / USP Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: ShieldCheck,
              title: 'Admin-Verified Pros',
              sub: 'Every provider profile and service list is reviewed by an admin before going live.',
            },
            {
              icon: Clock,
              title: 'Zero Double-Booking',
              sub: 'Fixed time windows paired with transactional slot locking prevent overlapping appointments.',
            },
            {
              icon: CheckCircle2,
              title: 'Pay After Service',
              sub: 'Upfront fixed prices with offline payment on job completion and verified reviews.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl bg-white dark:bg-[#292524] border border-[#E7E5E4] dark:border-[#44403C] p-6 flex items-start gap-4 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
            >
              <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#C2410C] dark:text-[#FB923C] flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#292524] dark:text-[#FAFAF9]">{item.title}</h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1 leading-relaxed">
                  {item.sub}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Spotlight Full-Bleed Service Category Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C2410C] dark:text-[#FB923C]">
              In the Spotlight
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FAFAF9] mt-1">
              Service Categories
            </h2>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
              Select a category to discover verified specialists in your neighborhood.
            </p>
          </div>
          <Link
            to="/providers"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
          >
            View all providers <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-56 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {categories.map((cat) => {
              const Icon = getCategoryIcon(cat.slug, cat.name);
              const bgImage = getCategoryImage(cat.slug, cat.name);
              return (
                <Link
                  key={cat.id}
                  to={`/providers?categoryId=${cat.id}`}
                  className="group relative overflow-hidden rounded-2xl border border-[#E7E5E4] dark:border-[#44403C] min-h-[220px] p-6 sm:p-7 flex flex-col justify-between shadow-sm hover:shadow-xl transition-all duration-300"
                >
                  {/* Full-bleed background image with smooth hover zoom */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-cover bg-center group-hover:scale-105 transition-transform duration-500"
                    style={{ backgroundImage: `url(${bgImage})` }}
                  />
                  {/* High-contrast left-to-right gradient overlay */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-r from-[#1C1917]/90 via-[#1C1917]/65 to-transparent"
                  />

                  <div className="relative z-10 flex flex-col justify-between h-full max-w-[82%] space-y-5">
                    <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-[#FEF3C7] text-xs font-semibold">
                      <Icon className="w-3.5 h-3.5 text-[#FBBF24]" />
                      {cat.name}
                    </span>

                    <div>
                      <h3 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                        {cat.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-white/85 mt-1.5 line-clamp-2 leading-relaxed">
                        {cat.description}
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1.5 self-start px-4 py-2 rounded-full bg-[#C2410C] group-hover:bg-[#9A3412] text-white text-xs font-semibold shadow-md transition-colors">
                      Book now
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* How ServeEase Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-white dark:bg-[#292524] border border-[#E7E5E4] dark:border-[#44403C] p-6 sm:p-10 shadow-sm">
          <div className="text-center max-w-xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C2410C] dark:text-[#FB923C]">
              Simple Booking Flow
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FAFAF9] mt-1">
              How ServeEase Works
            </h2>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1.5">
              Transparent pricing, conflict-free time slots, and end-to-end job visibility.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: CalendarCheck,
                step: '01',
                title: '1. Pick a Fixed Time Slot',
                desc: 'Filter approved providers by area, price, and verified ratings, then choose an open calendar slot.',
              },
              {
                icon: CheckCircle2,
                step: '02',
                title: '2. Track Real-Time Status',
                desc: 'Follow every stage from Requested to Accepted, In Progress, and Completed via your audit timeline.',
              },
              {
                icon: Star,
                step: '03',
                title: '3. Pay After Service & Review',
                desc: 'Pay offline once the job finishes and submit a verified review to guide your community.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl bg-[#FFFBEB] dark:bg-[#1C1917] p-6 border border-[#E7E5E4] dark:border-[#44403C] hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#C2410C] text-white flex items-center justify-center shadow-sm">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#92400E] dark:text-[#FCD34D]">
                    Step {item.step}
                  </span>
                </div>
                <h3 className="font-bold text-[#292524] dark:text-[#FAFAF9]">{item.title}</h3>
                <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1.5 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </TransitionWrapper>
  );
}
