## 8. Frontend Pages, Dashboards & UX States

### 8.1 Visual Design System

**Design Philosophy:** Clean, modern SaaS aesthetic with subtle glassmorphism accents — professional, trustworthy, and approachable for both customers and service providers. Light and Dark modes are first-class citizens.

| Aspect | Specification |
| :--- | :--- |
| **Color Palette** | **Primary:** `#2563EB` (Blue-600) — trust, reliability, action<br>**Primary Hover:** `#1D4ED8` (Blue-700)<br>**Primary Light:** `#DBEAFE` (Blue-50) — backgrounds, badges<br>**Secondary:** `#0891B2` (Cyan-600) — provider-facing accents<br>**Success:** `#059669` (Emerald-600)<br>**Warning:** `#D97706` (Amber-600)<br>**Error:** `#DC2626` (Red-600)<br>**Neutral Scale:** `slate-50` → `slate-900` (10 steps) for text, borders, surfaces<br>**Dark Mode:** Invert neutrals (`slate-950` bg, `slate-50` text), keep semantic hues at 400/500 for contrast |
| **Typography** | **Font Family:** `Inter` (variable font, self-hosted via `@fontsource/inter`)<br>**Scale:** `text-xs` (12px) → `text-sm` (14px) → `text-base` (16px) → `text-lg` (18px) → `text-xl` (20px) → `text-2xl` (24px) → `text-3xl` (30px) → `text-4xl` (36px)<br>**Weights:** 400 (regular), 500 (medium), 600 (semibold), 700 (bold)<br>**Line Heights:** `leading-tight` (1.25) for headings, `leading-relaxed` (1.6) for body |
| **Border Radius** | `rounded-none` (0), `rounded-sm` (2px), `rounded-md` (6px), `rounded-lg` (8px), `rounded-xl` (12px), `rounded-2xl` (16px), `rounded-full` (9999px)<br>**Default Card/Input:** `rounded-lg` (8px)<br>**Buttons/Badges:** `rounded-full` or `rounded-md` |
| **Elevation / Shadows** | **Level 0 (flat):** `shadow-none` — dividers, inline elements<br>**Level 1 (subtle):** `shadow-sm` — cards at rest, inputs<br>**Level 2 (raised):** `shadow-md` — hover cards, dropdowns, modals<br>**Level 3 (floating):** `shadow-lg` — drawers, sheets, toasts<br>**Level 4 (overlay):** `shadow-xl` + `backdrop-blur-sm` — glassmorphism modals, bottom sheets |
| **Spacing System** | 4px base unit (`space-1` = 4px). Use `space-y-4`, `space-x-6`, `gap-4`, `p-4`, `p-6`, `px-4 py-3` consistently |
| **Iconography** | **Lucide React** (24px default, 20px compact, 16px inline). Stroke width: 2 (regular), 1.5 (light) |

**Theme Implementation:**
- CSS custom properties in `:root` and `[data-theme="dark"]` for all palette values
- `ThemeProvider` context with `localStorage` persistence + `prefers-color-scheme` fallback
- Tailwind `dark:` variant enabled via `class` strategy; no flash of wrong theme on load

---

### 8.2 Layout & Navigation

**Global Layout (Desktop ≥ 1024px):**
- **Sidebar:** Collapsible (280px → 72px icon-only) with role-specific navigation groups, active route highlighting, and user avatar/menu at bottom
- **Top Bar:** Sticky (64px), breadcrumb + page actions (filter, export, create), notification bell, theme toggle, user dropdown
- **Content Area:** Max-width `7xl` (1280px) centered, `p-6` padding, responsive grid gutters

**Mobile Layout (< 1024px):**
- **Bottom Navigation Bar:** Fixed (72px), 4–5 primary destinations per role (Home, Bookings, Profile for Customer; Dashboard, Requests, Schedule, Profile for Provider; Overview, Providers, Complaints, Users for Admin)
- **Drawer Navigation:** Hamburger → full-screen slide-over drawer (replaces sidebar)
- **Content:** Full-width, `p-4` padding, safe-area insets for notched devices

**Responsive Breakpoints:**
| Breakpoint | Tailwind | Use Case |
| :--- | :--- | :--- |
| Mobile | `< 640px` | Single column, stacked cards, bottom nav |
| Tablet | `640px – 1023px` | 2-col grids, sidebar as drawer |
| Desktop | `≥ 1024px` | Persistent sidebar, 3–4 col grids, hover states |

**Bento/Grid Patterns:**
- Dashboard KPIs: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4`
- Provider cards: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6`
- Data tables: Horizontal scroll on mobile, sticky header on desktop

---

### 8.3 Micro-interactions & Feedback

| Interaction | Specification |
| :--- | :--- |
| **Page Transitions** | **Framer Motion** `AnimatePresence` + `motion.div`<br>**Enter:** `opacity: 0 → 1`, `y: 8 → 0`, `duration: 0.2s`, `ease: "easeOut"`<br>**Exit:** `opacity: 1 → 0`, `y: 0 → -8`, `duration: 0.15s`<br>**Route-level:** Wrap `<Outlet />` in `TransitionWrapper` |
| **Hover/Active States** | **Buttons:** `hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-150`<br>**Cards:** `hover:shadow-lg hover:-translate-y-1 transition-shadow duration-200`<br>**Links/Icon Buttons:** `hover:text-primary hover:bg-primary/10 rounded-lg` |
| **Skeleton Loaders** | Replace all spinners with **shimmer skeletons** matching final content shape:<br>- Provider card: avatar circle, 3 text lines, button bar<br>- Booking row: status badge, 2 text lines, action icons<br>- Table rows: 4–6 cell skeletons per row<br>**Animation:** `animate-pulse` + `bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-700 dark:via-slate-800 dark:to-slate-700` |
| **Toast Notifications** | **Sonner** (or `react-hot-toast`) — top-right, stacked, auto-dismiss 4s<br>**Types:** `success` (green), `error` (red), `warning` (amber), `info` (blue), `loading` (spinner)<br>**Actions:** "Undo" for deletions, "Retry" for failed mutations |
| **Empty States** | **Illustration:** Custom SVG (Lucide-based, 120px, `text-slate-300 dark:text-slate-600`)<br>**Copy:** Headline (16px semibold), supportive sentence (14px, `text-slate-500`), Primary CTA button<br>**Examples:**<br>- No providers: `"No providers match your filters"` + `"Reset filters"`<br>- No bookings: `"You haven't booked any services yet"` + `"Browse services"`<br>- No slots: `"This provider has no upcoming availability"` + `"Check back later"` |
| **Form Feedback** | **Inline validation:** Red text + `border-error` on blur/submit, green check on valid<br>**Debounced async checks:** "Checking availability…" spinner in field suffix<br>**Progress Steps:** Horizontal stepper (1–3 steps) with connecting line, current step highlighted, completed steps show checkmark |

---

### 8.4 Enhanced Component Specifications

| Component | Enhanced Spec |
| :--- | :--- |
| **Search/Filter Bar** | Sticky top (`top-16` below navbar). **Desktop:** Inline: search input + category select + area select + price range slider + rating stars + sort select. **Mobile:** Collapsible drawer (`Sheet`) triggered by "Filters" FAB. Debounced 300ms. URL-synced query params (`useSearchParams`). Clear-all button when any filter active. |
| **Provider Card** | Glassmorphism card (`bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50`). Avatar (initials fallback), name, category badge, rating + review count, service area chips, starting price, "View Profile" CTA. Hover: `shadow-lg`, subtle scale. |
| **Booking Timeline** | Vertical stepped timeline (`Timeline` component). Each step: status icon (circle with check/clock/x), label, timestamp, optional note. Connecting line: `bg-slate-200 dark:bg-slate-700`, active segment `bg-primary`. Current step pulses (`animate-pulse` on dot). Click step → modal with full history detail. |
| **Status Badge** | Pill (`rounded-full px-3 py-1 text-xs font-medium`). **Colors:** `REQUESTED` (blue), `ACCEPTED` (emerald), `IN_PROGRESS` (amber), `COMPLETED` (emerald + check), `REJECTED` (red), `CANCELLED` (slate). Dark mode: lighter backgrounds, same hue. |
| **Data Table** | **TanStack Table v8** (headless). Features: column sorting (multi), column visibility toggle, row selection, pagination (server-side), sticky header, horizontal scroll shadow fade. **Mobile:** Card-based layout per row (stack fields), swipe actions for edit/delete. |
| **Multi-step Form** | **React Hook Form + Zod resolver**. Stepper header (3–4 steps). Each step: focused fields, "Back" / "Next" / "Submit". Dirty tracking → confirm on navigate away. Progress saved to `sessionStorage` for recovery. |
| **Slot Picker** | Calendar heatmap (month view) → click date → horizontal time chips for that day. Chips: `available` (clickable, primary border), `booked` (slate, strikethrough), `past` (disabled). Selected: `bg-primary text-white`. Mobile: bottom sheet. |
| **Notification Bell** | Dropdown (`Popover`): header "Notifications" + "Mark all read", list (avatar/icon, title, message, relative time, unread dot), footer "View all" → `/notifications` page. Real-time: SSE or 30s polling + `focus`/`visibilitychange` refresh. |
| **Modal / Dialog** | **Radix UI Dialog** + Framer Motion. Backdrop blur (`bg-black/40 backdrop-blur-sm`). Sizes: `sm` (380px), `md` (520px), `lg` (720px), `xl` (960px), `full` (mobile). Focus trap, ESC to close, click backdrop to close (configurable). |
| **Avatar** | Sizes: `xs` (24px), `sm` (32px), `md` (40px), `lg` (56px), `xl` (72px). Fallback: initials on colored bg (deterministic hash → 10 colors). Status indicator dot (online/offline/busy) on bottom-right for provider cards. |

---

### 8.5 Accessibility & Performance

| Requirement | Implementation |
| :--- | :--- |
| **WCAG 2.1 AA Contrast** | All text ≥ 4.5:1 (normal), ≥ 3:1 (large). Semantic colors tested in both themes. Focus rings: `focus-visible:ring-2 ring-primary ring-offset-2 dark:ring-offset-slate-900` |
| **Keyboard Navigation** | All interactive elements reachable via `Tab`, operable via `Enter`/`Space`. Skip-to-content link. `Tab` order matches visual order. Focus management in modals/drawers (trap, restore on close). |
| **ARIA & Semantic HTML** | `role="dialog"` + `aria-labelledby`/`aria-describedby` on modals. `aria-live="polite"` on toasts. `aria-expanded`/`aria-controls` on dropdowns. Tables: `<thead>`, `<th scope="col">`, `aria-sort`. Forms: `<label htmlFor>`, `aria-invalid`, `aria-describedby` for errors. |
| **Color Independence** | Status never conveyed by color alone — always icon + text + badge. Charts: patterns + labels. |
| **Reduced Motion** | `@media (prefers-reduced-motion: reduce)` → disable Framer Motion animations, skeleton pulse, toast slide-in. |
| **Lazy Loading** | Images: `loading="lazy"` + `IntersectionObserver` blur-up placeholder (LQIP). Code-split: `React.lazy` + `Suspense` per route (`/customer/*`, `/provider/*`, `/admin/*`). Heavy libs (chart, table, editor) dynamic `import()`. |
| **Core Web Vitals Targets** | **LCP** < 2.5s: Preload hero font, optimize images (WebP/AVIF, responsive `srcSet`), SSR-critical CSS.<br>**INP** < 200ms: Debounce inputs, virtualize long lists (`@tanstack/react-virtual`), memoize heavy components (`React.memo`, `useMemo`, `useCallback`).<br>**CLS** < 0.1: Explicit `width`/`height` on images, reserve space for skeletons/ads, `font-display: optional` for web fonts. |
| **Bundle Budget** | `vite-plugin-bundle-analyzer` in CI. Target: < 200 KB gzipped initial JS (vendor + app). |

---

### 8.6 Recommended Frontend Stack (Upgraded)

| Layer | Library | Version | Rationale |
| :--- | :--- | :--- | :--- |
| **Styling** | **Tailwind CSS** | v3.4+ | Utility-first, dark mode, JIT, tree-shaking, design tokens via `theme.extend` |
| **Component Primitives** | **shadcn/ui** (Radix UI + Tailwind) | Latest | Accessible, unstyled, copy-paste ownership, zero runtime deps, matches our design system |
| **Animations** | **Framer Motion** | v11+ | Declarative, layout animations, `AnimatePresence`, scroll/reveal, gesture support |
| **Forms** | **React Hook Form** + **Zod** | v7+ / v3+ | Performant, minimal re-renders, schema validation shared with backend |
| **Data Tables** | **TanStack Table** | v8+ | Headless, fully controlled, server-side ops, virtualization, sorting, filtering |
| **Date/Time** | **date-fns** + **react-day-picker** | v3+ / v8+ | Lightweight, tree-shakable, accessible calendar, range selection |
| **Icons** | **Lucide React** | v0.400+ | Consistent stroke, tree-shakable, 1000+ icons, React-native |
| **Notifications** | **Sonner** | v1.5+ | Accessible, promise-based, action buttons, customizable |
| **State/Server Cache** | **TanStack Query** | v5+ | Server state, caching, deduping, optimistic updates, infinite query, devtools |
| **Routing** | **React Router** | v6.26+ | Data APIs, lazy routes, route loaders/actions, type-safe params |
| **HTTP Client** | **Axios** (or **Ky**) | v1.7+ | Interceptors, retry, cancel tokens, baseURL config |
| **Schema Validation** | **Zod** | v3.23+ | TypeScript-first, shared client/server schemas, error formatting |
| **Testing** | **Vitest** + **React Testing Library** + **MSW** | Latest | Unit/integration, component testing, API mocking |
| **Type Safety** | **TypeScript** | v5.5+ | Strict mode, path aliases, `zod` → `ts` inference |

**shadcn/ui Components to Install (add as needed):**
```
accordion, alert-dialog, aspect-ratio, avatar, badge, breadcrumb, button, calendar, card, 
checkbox, collapsible, command, context-menu, dialog, drawer, dropdown-menu, form, 
hover-card, input, label, menubar, navigation-menu, pagination, popover, progress, 
radio-group, resizable, scroll-area, select, separator, sheet, skeleton, slider, sonner, 
switch, table, tabs, textarea, toast, toggle, toggle-group, tooltip
```

**Tailwind Config Extensions (add to `tailwind.config.js`):**
```js
theme: {
  extend: {
    colors: {
      primary: { 50: '#eff6ff', 100: '#dbeafe', 200: '#bfdbfe', 300: '#93c5fd', 400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8', 800: '#1e40af', 900: '#1e3a8a', 950: '#172554' },
      // ... semantic colors (success, warning, error) + neutral slate scale
    },
    fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
    boxShadow: { 'glass': '0 4px 30px rgba(0,0,0,0.1)', 'glass-lg': '0 8px 40px rgba(0,0,0,0.15)' },
    backdropBlur: { xs: '2px' },
    animation: { 'pulse-soft': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite' },
  }
}
```

---

### Route Map (Updated with Enhanced Pages)

- **Public:** `/` (Hero, Category Bento Grid, How It Works, Trust Bar), `/providers` (Search/Filter Bar, Provider Card Grid, Pagination, URL-synced state), `/providers/:id` (Profile Hero, Service List, Slot Picker Calendar, Reviews Accordion, Booking Modal), `/login`, `/register`, `/forgot-password`
- **Customer:** `/customer/bookings` (Tabs: Upcoming/Past, Booking Card with Timeline Drawer, Cancel/Review/Complain Actions), `/customer/complaints` (List + Detail Modal), `/customer/profile` (Avatar, Details, Password, Notification Preferences), `/customer/notifications` (Full page, filterable, bulk actions)
- **Provider:** `/provider/dashboard` (Approval Banner, KPI Cards, Incoming Requests Table, Active Jobs Timeline), `/provider/services` (Data Table CRUD, Inline Edit, Price Validation), `/provider/availability` (Month Calendar Heatmap, Slot Chips, Bulk Create Modal), `/provider/profile`, `/provider/earnings` (Charts, Payout History), `/provider/reviews` (Received Reviews, Response)
- **Admin:** `/admin` (KPI Dashboard: Users, Providers, Bookings, Revenue, Charts), `/admin/providers` (Approval Queue Table, Bulk Actions, Detail Drawer), `/admin/categories` (CRUD Modal, Drag-sort), `/admin/users` (Table, Role/Status Toggle, Impersonate), `/admin/bookings` (Monitor Table, Status Filters, Export CSV), `/admin/complaints` (Kanban: Open/In Review/Resolved, Resolution Modal)

---

### Mandatory UX & Responsive States (Enhanced)

Every data-driven page **must** implement:

1. **Loading State:** Shimmer skeletons matching final layout (no generic spinners). Route-level `Suspense` fallback = page skeleton.
2. **Empty State:** Custom illustration + contextual copy + primary CTA (see §8.3). No "No data found" raw text.
3. **Validation & Error State:** Inline field errors (red text + `border-error`), toast on submit failure, global `401` interceptor → toast "Session expired" → redirect `/login` with `redirectTo` param.
4. **Notification Bell:** Unread badge (count > 9 → "9+"), dropdown with relative timestamps, "Mark all read", keyboard navigable.
5. **Responsive Layout:** Mobile-first, bottom nav (< 1024px), collapsible sidebar (≥ 1024px), fluid grids, touch targets ≥ 44×44px.
6. **Error Boundaries:** Per-route error boundaries → friendly fallback with "Try again" button + error ID for support.
7. **Optimistic UI:** Mutations (book, cancel, review) update cache instantly → toast "Saved" → rollback on error with "Retry" action.

---

### Seed Data Requirements (`server/prisma/seed.js`)

*Unchanged from previous spec — idempotent upsert for all roles, categories, providers, services, slots, bookings, reviews, complaints.*