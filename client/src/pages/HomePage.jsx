import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react';
import axiosClient from '../api/axiosClient.js';
import TransitionWrapper from '../components/TransitionWrapper.jsx';
import { Skeleton } from '../components/ui/Skeletons.jsx';
import Button from '../components/ui/Button.jsx';

export default function HomePage() {
  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await axiosClient.get('/categories');
      return res.data.data || [];
    },
  });

  return (
    <TransitionWrapper className="space-y-14 pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#9A3412] via-[#C2410C] to-[#D97706] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(254,243,199,0.22),transparent_55%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-[#FEF3C7] text-xs font-semibold tracking-wide uppercase">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified Local Professionals
            </span>
            <h1 className="mt-4 text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
              Discover, Book &amp; Track Trusted Home Services
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#FEF3C7] max-w-2xl leading-relaxed">
              Book admin-verified Electricians, Plumbers, Cleaners, and Appliance Technicians in conflict-free fixed slots with real-time timeline tracking and pay-after-service peace of mind.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className="bg-white text-[#C2410C] hover:bg-[#FEF3C7] hover:text-[#9A3412] shadow-md"
              >
                <Link to="/providers">
                  Browse Professionals
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <Link to="/register?role=PROVIDER">Join as a Provider</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { icon: ShieldCheck, title: 'Admin-Verified Pros', sub: 'Every provider reviewed before listing' },
            { icon: Clock, title: 'Zero Double-Booking', sub: 'Transactional slot locking on acceptance' },
            { icon: CheckCircle2, title: 'Pay After Service', sub: 'Transparent fixed pricing, pay on completion' },
          ].map((item) => (
            <div
              key={item.title}
              className="glass-card rounded-xl p-4 flex items-center gap-3.5"
            >
              <div className="w-10 h-10 rounded-lg bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#C2410C] dark:text-[#FB923C] flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#292524] dark:text-[#FAFAF9]">{item.title}</p>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Category Bento Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">Service Categories</h2>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
              Select a category to discover verified specialists in your neighborhood.
            </p>
          </div>
          <Link
            to="/providers"
            className="text-sm font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
          >
            View all &rarr;
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-40 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/providers?categoryId=${cat.id}`}
                className="group glass-card rounded-xl p-5 hover:shadow-lg hover:-translate-y-1 hover:bg-[#FEF3C7]/40 dark:hover:bg-[#3F3A36]/60 transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#C2410C] dark:text-[#FB923C] flex items-center justify-center mb-3 group-hover:bg-[#C2410C] group-hover:text-white transition-colors">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-[#292524] dark:text-[#FAFAF9]">{cat.name}</h3>
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                  Explore providers <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="glass-card rounded-2xl p-6 sm:p-10">
          <h2 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9] text-center">
            How ServeEase Works
          </h2>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] text-center mt-1 max-w-xl mx-auto">
            Transparent pricing, conflict-free time slots, and end-to-end job visibility.
          </p>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: CalendarCheck,
                title: '1. Pick a Fixed Time Slot',
                desc: 'Filter approved providers by area, price, and verified ratings, then choose an open calendar slot.',
              },
              {
                icon: CheckCircle2,
                title: '2. Track Real-Time Status',
                desc: 'Follow every stage from Requested to Accepted, In Progress, and Completed via your audit timeline.',
              },
              {
                icon: Star,
                title: '3. Pay After Service & Review',
                desc: 'Pay offline once the job finishes and submit a verified review to guide your community.',
              },
            ].map((step) => (
              <div
                key={step.title}
                className="rounded-xl bg-[#FFFBEB] dark:bg-[#1C1917] p-5 border border-[#E7E5E4] dark:border-[#44403C]"
              >
                <div className="w-10 h-10 rounded-lg bg-[#C2410C] text-white flex items-center justify-center mb-3 shadow-sm">
                  <step.icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-[#292524] dark:text-[#FAFAF9]">{step.title}</h3>
                <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </TransitionWrapper>
  );
}
