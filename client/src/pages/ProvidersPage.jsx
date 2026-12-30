import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Search, SlidersHorizontal, Star, UserCheck, X } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../api/axiosClient.js';
import TransitionWrapper from '../components/TransitionWrapper.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Button from '../components/ui/Button.jsx';
import { ProviderCardSkeleton } from '../components/ui/Skeletons.jsx';
import { Dialog, SheetContent } from '../components/ui/Dialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';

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

export default function ProvidersPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '');
  const [area, setArea] = useState(searchParams.get('area') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'rating');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const next = {};
    if (debouncedSearch.trim()) next.search = debouncedSearch.trim();
    if (categoryId) next.categoryId = categoryId;
    if (area.trim()) next.area = area.trim();
    if (maxPrice) next.maxPrice = maxPrice;
    if (minRating) next.minRating = minRating;
    if (sort && sort !== 'rating') next.sort = sort;
    if (page > 1) next.page = String(page);
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, categoryId, area, maxPrice, minRating, sort, page, setSearchParams]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await axiosClient.get('/categories')).data.data || [],
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ['providers', { debouncedSearch, categoryId, area, maxPrice, minRating, sort, page }],
    queryFn: async () => {
      const params = { page, limit: 9, sort };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (categoryId) params.categoryId = categoryId;
      if (area.trim()) params.area = area.trim();
      if (maxPrice) params.maxPrice = maxPrice;
      if (minRating) params.minRating = minRating;
      const res = await axiosClient.get('/providers', { params });
      return {
        items: res.data.data || [],
        meta: res.data.meta || { page: 1, totalPages: 1, total: 0 },
      };
    },
  });

  const providers = data?.items || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  const hasActiveFilters = Boolean(searchInput || categoryId || area || maxPrice || minRating || sort !== 'rating');

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategoryId('');
    setArea('');
    setMaxPrice('');
    setMinRating('');
    setSort('rating');
    setPage(1);
    setSearchParams({});
  };

  const filterControls = (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
      <div className="relative lg:col-span-2">
        <Search className="w-4 h-4 text-[#57534E] dark:text-[#A8A29E] absolute left-3 top-3" />
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search service or technician..."
          aria-label="Search providers"
          className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
        />
      </div>

      <select
        value={categoryId}
        onChange={(e) => {
          setCategoryId(e.target.value);
          setPage(1);
        }}
        aria-label="Filter by category"
        className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
      >
        <option value="">All Categories</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      <input
        type="text"
        value={area}
        onChange={(e) => {
          setArea(e.target.value);
          setPage(1);
        }}
        placeholder="Area (e.g. Indiranagar)"
        aria-label="Filter by service area"
        className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
      />

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] text-[#57534E] dark:text-[#A8A29E]">
          <span>Max Price</span>
          <span className="font-semibold text-[#292524] dark:text-[#FAFAF9]">
            {maxPrice ? `₹${maxPrice}` : 'Any'}
          </span>
        </div>
        <input
          type="range"
          min="200"
          max="2500"
          step="50"
          value={maxPrice || 2500}
          onChange={(e) => {
            const v = Number(e.target.value);
            setMaxPrice(v >= 2500 ? '' : String(v));
            setPage(1);
          }}
          aria-label="Maximum price slider"
          className="w-full accent-[#C2410C]"
        />
      </div>

      <div className="flex gap-2">
        <select
          value={minRating}
          onChange={(e) => {
            setMinRating(e.target.value);
            setPage(1);
          }}
          aria-label="Minimum rating"
          className="w-full px-2.5 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
        >
          <option value="">Any ★</option>
          <option value="4">4.0★+</option>
          <option value="3">3.0★+</option>
        </select>
        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          aria-label="Sort providers"
          className="w-full px-2.5 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
        >
          <option value="rating">Top Rated</option>
          <option value="reviews">Most Reviewed</option>
          <option value="price_asc">Price: Low-High</option>
          <option value="price_desc">Price: High-Low</option>
        </select>
      </div>
    </div>
  );

  return (
    <TransitionWrapper className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FAFAF9]">
            Find Approved Professionals
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Filter verified providers by category, locality, price range, and rating.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <X className="w-4 h-4" />
              Clear all
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileFiltersOpen(true)}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </Button>
        </div>
      </div>

      <div className="hidden lg:block sticky top-16 z-20 glass-card rounded-xl p-4">
        {filterControls}
      </div>

      <div className="lg:hidden relative">
        <Search className="w-4 h-4 text-[#57534E] dark:text-[#A8A29E] absolute left-3 top-3" />
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search service or technician..."
          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#292524] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
        />
      </div>

      <Dialog open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <SheetContent side="bottom" title="Filter Providers" description="Refine professionals by category, price, and rating">
          <div className="space-y-4">
            {filterControls}
            <div className="flex gap-2 pt-2">
              {hasActiveFilters && (
                <Button variant="outline" className="flex-1" onClick={resetFilters}>
                  Reset
                </Button>
              )}
              <Button className="flex-1" onClick={() => setMobileFiltersOpen(false)}>
                Apply Filters
              </Button>
            </div>
          </div>
        </SheetContent>
      </Dialog>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load providers.')} />}

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <ProviderCardSkeleton key={i} />
          ))}
        </div>
      ) : providers.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No providers match your filters"
          description="Try broadening your service area, raising the max price slider, or resetting filters."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {providers.map((provider) => {
              const minServicePrice = provider.services?.length
                ? Math.min(...provider.services.map((s) => Number(s.price)))
                : null;
              const primaryCategoryObj = provider.services?.[0]?.category;
              const primaryCategory = primaryCategoryObj?.name;
              const cardBannerImg = getCategoryImage(primaryCategoryObj?.slug, primaryCategory);

              return (
                <div
                  key={provider.id}
                  className="group glass-card rounded-2xl overflow-hidden flex flex-col justify-between hover:shadow-lg hover:-translate-y-1 transition-all duration-200"
                >
                  <div>
                    {/* Full-bleed category spotlight header */}
                    <div className="relative h-32 overflow-hidden p-4 flex flex-col justify-between">
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-cover bg-center group-hover:scale-105 transition-transform duration-500"
                        style={{ backgroundImage: `url(${cardBannerImg})` }}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-r from-[#1C1917]/90 via-[#1C1917]/65 to-transparent"
                      />

                      <div className="relative z-10 flex items-center justify-between gap-2">
                        {primaryCategory ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-[#FEF3C7] text-[11px] font-semibold">
                            {primaryCategory}
                          </span>
                        ) : (
                          <span />
                        )}
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs font-semibold shadow-sm shrink-0">
                          <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                          {Number(provider.averageRating || 0).toFixed(1)} ({provider.totalReviews})
                        </span>
                      </div>

                      <div className="relative z-10 flex items-center gap-3 min-w-0">
                        <Avatar name={provider.user.name} size="md" status="online" />
                        <div className="min-w-0">
                          <h2 className="text-base font-bold text-white truncate">
                            {provider.user.name}
                          </h2>
                          <span className="text-xs text-white/85 inline-flex items-center gap-1">
                            <UserCheck className="w-3 h-3 text-[#6EE7B7]" />
                            {provider.experienceYears} yrs experience
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 pb-0">
                      <p className="text-sm text-[#57534E] dark:text-[#A8A29E] line-clamp-2 leading-relaxed">
                        {provider.bio}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {(provider.serviceAreas || []).slice(0, 3).map((a) => (
                          <span
                            key={a}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FEF3C7]/70 dark:bg-[#3F3A36] text-[#57534E] dark:text-[#A8A29E] text-xs"
                          >
                            <MapPin className="w-3 h-3" />
                            {a}
                          </span>
                        ))}
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#E7E5E4] dark:border-[#44403C] space-y-1">
                        {(provider.services || []).slice(0, 2).map((s) => (
                          <div key={s.id} className="flex items-center justify-between text-xs">
                            <span className="text-[#57534E] dark:text-[#A8A29E] truncate pr-2">{s.title}</span>
                            <span className="font-semibold text-[#292524] dark:text-[#FAFAF9] shrink-0">
                              ₹{Number(s.price)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="m-5 mb-5 mt-4 pt-3 border-t border-[#E7E5E4] dark:border-[#44403C] flex items-center justify-between">
                    <span className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                      {minServicePrice !== null ? `From ₹${minServicePrice}` : 'Services available'}
                    </span>
                    <Button asChild size="sm">
                      <Link to={`/providers/${provider.id}`}>View Profile</Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {meta.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-4">
              <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
                Page {meta.page} of {meta.totalPages} ({meta.total} providers)
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </TransitionWrapper>
  );
}
