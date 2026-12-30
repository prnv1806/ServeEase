import React, { useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Bell,
  Briefcase,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Compass,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquareWarning,
  Moon,
  Star,
  Sun,
  User,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import NotificationBell from './NotificationBell.jsx';
import Avatar from './ui/Avatar.jsx';
import { Dialog, SheetContent } from './ui/Dialog.jsx';
import { cn } from '../lib/utils.js';

function getNavConfig(user) {
  if (!user) {
    return {
      groups: [
        {
          label: 'Explore',
          items: [
            { to: '/', label: 'Home', icon: Home, end: true },
            { to: '/providers', label: 'Find Providers', icon: Compass },
          ],
        },
      ],
      mobileBottom: [
        { to: '/', label: 'Home', icon: Home, end: true },
        { to: '/providers', label: 'Explore', icon: Compass },
        { to: '/login', label: 'Log in', icon: LogIn },
        { to: '/register', label: 'Join', icon: UserPlus },
      ],
    };
  }

  if (user.role === 'CUSTOMER') {
    return {
      groups: [
        {
          label: 'Discover & Book',
          items: [
            { to: '/', label: 'Home', icon: Home, end: true },
            { to: '/providers', label: 'Find Services', icon: Compass },
          ],
        },
        {
          label: 'My Activity',
          items: [
            { to: '/customer/bookings', label: 'My Bookings', icon: CalendarCheck },
            { to: '/customer/complaints', label: 'Complaints', icon: MessageSquareWarning },
            { to: '/customer/notifications', label: 'Notifications', icon: Bell },
            { to: '/customer/profile', label: 'Profile', icon: User },
          ],
        },
      ],
      mobileBottom: [
        { to: '/', label: 'Home', icon: Home, end: true },
        { to: '/providers', label: 'Explore', icon: Compass },
        { to: '/customer/bookings', label: 'Bookings', icon: CalendarCheck },
        { to: '/customer/profile', label: 'Profile', icon: User },
      ],
    };
  }

  if (user.role === 'PROVIDER') {
    return {
      groups: [
        {
          label: 'Workspace',
          items: [
            { to: '/provider/dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { to: '/provider/services', label: 'Services', icon: Briefcase },
            { to: '/provider/availability', label: 'Schedule', icon: Calendar },
          ],
        },
        {
          label: 'Insights & Account',
          items: [
            { to: '/provider/earnings', label: 'Earnings', icon: Wallet },
            { to: '/provider/reviews', label: 'Reviews', icon: Star },
            { to: '/provider/profile', label: 'Profile', icon: User },
            { to: '/notifications', label: 'Notifications', icon: Bell },
          ],
        },
      ],
      mobileBottom: [
        { to: '/provider/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/provider/services', label: 'Services', icon: Briefcase },
        { to: '/provider/availability', label: 'Schedule', icon: Calendar },
        { to: '/provider/earnings', label: 'Earnings', icon: Wallet },
        { to: '/provider/profile', label: 'Profile', icon: User },
      ],
    };
  }

  return {
    groups: [
      {
        label: 'Platform',
        items: [
          { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
          { to: '/admin/providers', label: 'Approvals', icon: UserCheck },
          { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
        ],
      },
      {
        label: 'Management',
        items: [
          { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
          { to: '/admin/users', label: 'Users', icon: Users },
          { to: '/admin/complaints', label: 'Complaints', icon: MessageSquareWarning },
          { to: '/notifications', label: 'Notifications', icon: Bell },
        ],
      },
    ],
    mobileBottom: [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/admin/providers', label: 'Providers', icon: UserCheck },
      { to: '/admin/complaints', label: 'Complaints', icon: MessageSquareWarning },
      { to: '/admin/users', label: 'Users', icon: Users },
    ],
  };
}

function getBreadcrumbTitle(pathname) {
  if (pathname === '/') return 'Home';
  if (pathname.startsWith('/providers/')) return 'Provider Details';
  if (pathname === '/providers') return 'Browse Professionals';
  if (pathname === '/login') return 'Sign In';
  if (pathname === '/register') return 'Create Account';
  if (pathname === '/forgot-password') return 'Reset Password';
  if (pathname === '/notifications' || pathname === '/customer/notifications') return 'Notifications';
  const last = pathname.split('/').filter(Boolean).pop() || 'Dashboard';
  return last.charAt(0).toUpperCase() + last.slice(1).replace(/-/g, ' ');
}

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('serveease_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('serveease_sidebar_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const navConfig = useMemo(() => getNavConfig(user), [user]);
  const pageTitle = getBreadcrumbTitle(location.pathname);

  const profilePath =
    user?.role === 'PROVIDER'
      ? '/provider/profile'
      : user?.role === 'CUSTOMER'
        ? '/customer/profile'
        : '/admin';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FFFBEB] dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#C2410C] focus:text-white focus:text-sm focus:font-semibold"
      >
        Skip to content
      </a>

      {user && (
        <aside
          aria-label="Primary Sidebar"
          className={cn(
            'hidden lg:flex flex-col shrink-0 sticky top-0 h-screen border-r border-[#E7E5E4] dark:border-[#44403C] bg-white dark:bg-[#292524] transition-all duration-200 z-30',
            collapsed ? 'w-[72px]' : 'w-[280px]'
          )}
        >
          <div className="h-16 px-4 flex items-center justify-between border-b border-[#E7E5E4] dark:border-[#44403C]">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-[#C2410C] dark:text-[#FB923C] font-bold text-lg tracking-tight overflow-hidden"
            >
              <div className="w-9 h-9 rounded-xl bg-[#C2410C] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Wrench className="w-4 h-4" />
              </div>
              {!collapsed && <span className="truncate">ServeEase</span>}
            </Link>

            <button
              type="button"
              onClick={toggleCollapsed}
              className="p-1.5 rounded-lg text-[#57534E] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-[#FAFAF9] hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
            {navConfig.groups.map((group) => (
              <div key={group.label} className="space-y-1">
                {!collapsed && (
                  <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#A8A29E]">
                    {group.label}
                  </p>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]',
                          collapsed && 'justify-center px-0',
                          isActive
                            ? 'bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#C2410C] dark:text-[#FB923C] font-semibold'
                            : 'text-[#57534E] dark:text-[#A8A29E] hover:bg-[#FEF3C7]/60 dark:hover:bg-[#3F3A36]/70 hover:text-[#292524] dark:hover:text-[#FAFAF9]'
                        )
                      }
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="p-3 border-t border-[#E7E5E4] dark:border-[#44403C]">
            <div
              className={cn(
                'flex items-center gap-3 p-2 rounded-xl bg-[#FEF3C7]/50 dark:bg-[#3F3A36]',
                collapsed && 'justify-center'
              )}
            >
              <Avatar name={user.name} size="sm" status="online" />
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#292524] dark:text-[#FAFAF9] truncate">
                    {user.name}
                  </p>
                  <p className="text-[11px] font-semibold uppercase text-[#C2410C] dark:text-[#FB923C]">
                    {user.role}
                  </p>
                </div>
              )}
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => logout(true)}
                  className="p-1.5 rounded-lg text-[#57534E] dark:text-[#A8A29E] hover:text-[#991B1B] dark:hover:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#450A0A]"
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </aside>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#292524]/90 backdrop-blur-md border-b border-[#E7E5E4] dark:border-[#44403C]">
          <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden p-2 rounded-lg text-[#57534E] dark:text-[#A8A29E] hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              {!user && (
                <Link
                  to="/"
                  className="flex items-center gap-2 text-[#C2410C] dark:text-[#FB923C] font-bold text-lg tracking-tight shrink-0"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#C2410C] text-white flex items-center justify-center">
                    <Wrench className="w-4 h-4" />
                  </div>
                  <span>ServeEase</span>
                </Link>
              )}

              {user ? (
                <div className="flex items-center gap-2 text-sm min-w-0">
                  <span className="hidden sm:inline text-[#57534E] dark:text-[#A8A29E]">
                    ServeEase
                  </span>
                  <span className="hidden sm:inline text-[#E7E5E4] dark:text-[#44403C]">/</span>
                  <h1 className="font-semibold text-[#292524] dark:text-[#FAFAF9] truncate">
                    {pageTitle}
                  </h1>
                </div>
              ) : (
                <nav className="hidden lg:flex items-center gap-1 ml-4">
                  <NavLink
                    to="/"
                    end
                    className={({ isActive }) =>
                      cn(
                        'px-3 py-2 rounded-lg text-sm font-medium transition',
                        isActive
                          ? 'bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#C2410C] dark:text-[#FB923C] font-semibold'
                          : 'text-[#57534E] dark:text-[#A8A29E] hover:bg-[#FEF3C7]/60 dark:hover:bg-[#3F3A36]'
                      )
                    }
                  >
                    Home
                  </NavLink>
                  <NavLink
                    to="/providers"
                    className={({ isActive }) =>
                      cn(
                        'px-3 py-2 rounded-lg text-sm font-medium transition',
                        isActive
                          ? 'bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#C2410C] dark:text-[#FB923C] font-semibold'
                          : 'text-[#57534E] dark:text-[#A8A29E] hover:bg-[#FEF3C7]/60 dark:hover:bg-[#3F3A36]'
                      )
                    }
                  >
                    Browse Providers
                  </NavLink>
                </nav>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-lg text-[#57534E] dark:text-[#A8A29E] hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Light mode' : 'Dark mode'}
              >
                {isDark ? <Sun className="w-5 h-5 text-[#FBBF24]" /> : <Moon className="w-5 h-5" />}
              </button>

              {user ? (
                <>
                  <NotificationBell />
                  <DropdownMenu.Root>
                    <DropdownMenu.Trigger asChild>
                      <button
                        type="button"
                        className="flex items-center gap-2 p-1 pr-2 rounded-full hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
                        aria-label="User menu"
                      >
                        <Avatar name={user.name} size="sm" />
                        <span className="hidden sm:inline text-sm font-medium text-[#292524] dark:text-[#FAFAF9] max-w-[120px] truncate">
                          {user.name}
                        </span>
                      </button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Portal>
                      <DropdownMenu.Content
                        align="end"
                        sideOffset={8}
                        className="z-50 w-56 rounded-xl bg-white dark:bg-[#292524] border border-[#E7E5E4] dark:border-[#44403C] shadow-xl p-1.5"
                      >
                        <div className="px-3 py-2 border-b border-[#E7E5E4] dark:border-[#44403C] mb-1">
                          <p className="text-sm font-semibold text-[#292524] dark:text-[#FAFAF9] truncate">
                            {user.name}
                          </p>
                          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] truncate">{user.email}</p>
                        </div>
                        <DropdownMenu.Item asChild>
                          <Link
                            to={profilePath}
                            className="flex items-center gap-2 px-3 py-2 text-sm text-[#292524] dark:text-[#FAFAF9] rounded-lg hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] focus:outline-none"
                          >
                            <User className="w-4 h-4" />
                            {user.role === 'ADMIN' ? 'Admin Overview' : 'Profile & Settings'}
                          </Link>
                        </DropdownMenu.Item>
                        <DropdownMenu.Item asChild>
                          <Link
                            to="/notifications"
                            className="flex items-center gap-2 px-3 py-2 text-sm text-[#292524] dark:text-[#FAFAF9] rounded-lg hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] focus:outline-none"
                          >
                            <Bell className="w-4 h-4" />
                            Notifications
                          </Link>
                        </DropdownMenu.Item>
                        <DropdownMenu.Separator className="my-1 h-px bg-[#E7E5E4] dark:bg-[#44403C]" />
                        <DropdownMenu.Item
                          onSelect={() => logout(true)}
                          className="flex items-center gap-2 px-3 py-2 text-sm text-[#991B1B] dark:text-[#FCA5A5] rounded-lg hover:bg-[#FEE2E2] dark:hover:bg-[#450A0A] cursor-pointer focus:outline-none"
                        >
                          <LogOut className="w-4 h-4" />
                          Log out
                        </DropdownMenu.Item>
                      </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                  </DropdownMenu.Root>
                </>
              ) : (
                <div className="hidden lg:flex items-center gap-2">
                  <Link
                    to="/login"
                    className="px-3.5 py-2 rounded-lg text-sm font-medium text-[#292524] dark:text-[#FAFAF9] hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] transition"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#C2410C] text-white hover:bg-[#9A3412] transition shadow-sm"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 pb-24 lg:pb-8">
          {children}
        </main>

        <footer className="hidden lg:block border-t border-[#E7E5E4] dark:border-[#44403C] bg-white dark:bg-[#292524] py-5 text-center text-xs text-[#57534E] dark:text-[#A8A29E]">
          ServeEase — Local Service Booking Platform • Discover • Book • Track • Review
        </footer>
      </div>

      <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="left"
          title="ServeEase Menu"
          description={user ? `${user.name} (${user.role})` : 'Local Service Booking'}
        >
          <div className="space-y-6 mt-2">
            {navConfig.groups.map((group) => (
              <div key={group.label} className="space-y-1">
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#A8A29E]">
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium min-h-[44px]',
                          isActive
                            ? 'bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#C2410C] dark:text-[#FB923C] font-semibold'
                            : 'text-[#292524] dark:text-[#FAFAF9] hover:bg-[#FEF3C7]/60 dark:hover:bg-[#3F3A36]'
                        )
                      }
                    >
                      <Icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            ))}
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  logout(true);
                }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#450A0A] min-h-[44px]"
              >
                <LogOut className="w-5 h-5" />
                <span>Log out</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="text-center py-2.5 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm font-semibold"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setDrawerOpen(false)}
                  className="text-center py-2.5 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </SheetContent>
      </Dialog>

      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-[72px] pb-safe bg-white/95 dark:bg-[#292524]/95 backdrop-blur-md border-t border-[#E7E5E4] dark:border-[#44403C] flex items-center justify-around px-2"
      >
        {navConfig.mobileBottom.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-1 min-w-[56px] min-h-[44px] px-2 py-1 rounded-xl text-[11px] font-medium transition',
                  isActive
                    ? 'text-[#C2410C] dark:text-[#FB923C] font-semibold'
                    : 'text-[#57534E] dark:text-[#A8A29E]'
                )
              }
            >
              <Icon className="w-5 h-5" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
