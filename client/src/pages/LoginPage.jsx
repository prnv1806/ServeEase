import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { CheckCircle2, Clock, Eye, EyeOff, Lock, Mail, ShieldCheck, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../api/axiosClient.js';
import TransitionWrapper from '../components/TransitionWrapper.jsx';
import Button from '../components/ui/Button.jsx';

const AUTH_BG_IMAGE =
  'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1600&q=80';
const PANEL_BG_IMAGE =
  'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1000&q=80';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const redirectForUser = (u) => {
    const redirectTo = searchParams.get('redirectTo');
    if (redirectTo && redirectTo.startsWith('/')) return redirectTo;
    const from = location.state?.from?.pathname;
    if (from) return from;
    if (u.role === 'ADMIN') return '/admin';
    if (u.role === 'PROVIDER') return '/provider/dashboard';
    return '/customer/bookings';
  };

  const onSubmit = async (values) => {
    try {
      const loggedUser = await login(values);
      toast.success(`Welcome back, ${loggedUser.name}!`);
      navigate(redirectForUser(loggedUser), { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to sign in.'));
    }
  };

  const fillDemo = (demoEmail) => {
    setValue('email', demoEmail, { shouldValidate: true });
    setValue('password', 'Password123!', { shouldValidate: true });
  };

  return (
    <TransitionWrapper className="relative min-h-[85vh] flex items-center justify-center px-4 py-12 overflow-hidden">
      {/* Full-bleed Modern Home Interior Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${AUTH_BG_IMAGE})` }}
      />
      {/* Warm Terracotta & Sand Tinted Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#FFFBEB]/85 via-[#FAF8F5]/80 to-[#FFEDD5]/85 dark:from-[#141210]/90 dark:via-[#1C1917]/85 dark:to-[#292524]/90"
      />
      {/* Soft Blurred Terracotta & Amber Glow Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#C2410C]/25 dark:bg-[#C2410C]/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#F59E0B]/30 dark:bg-[#F59E0B]/20 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 backdrop-blur-md bg-white/90 dark:bg-[#1C1917]/90 shadow-2xl border border-[#E7E5E4] dark:border-[#44403C] rounded-2xl overflow-hidden">
        {/* Left Visual Brand Panel */}
        <div className="flex md:col-span-5 relative overflow-hidden p-5 sm:p-6 md:p-8 flex-col justify-between text-white">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${PANEL_BG_IMAGE})` }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-[#9A3412]/90 via-[#C2410C]/80 to-[#1C1917]/95"
          />

          <div className="relative z-10 space-y-2.5 md:space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-xs font-bold tracking-wide">
              <Wrench className="w-3.5 h-3.5 text-[#FBBF24]" />
              ServeEase
            </div>
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold leading-snug">
              Trusted home services, booked in seconds
            </h2>
            <p className="hidden md:block text-sm text-[#FEF3C7]/90 leading-relaxed">
              Manage appointments, track live job updates, and connect with verified local specialists.
            </p>
          </div>

          <ul className="relative z-10 flex flex-wrap md:flex-col gap-2 md:gap-3 pt-4 md:pt-8">
            {[
              { icon: ShieldCheck, text: 'Admin-Verified Pros' },
              { icon: Clock, text: 'Zero Double-Booking' },
              { icon: CheckCircle2, text: 'Pay After Service' },
            ].map((item) => (
              <li
                key={item.text}
                className="inline-flex items-center gap-1.5 md:gap-3 px-2.5 py-1 md:p-0 rounded-full md:rounded-none bg-white/15 md:bg-transparent border border-white/20 md:border-0 text-xs md:text-sm font-medium text-[#FEF3C7]"
              >
                <span className="md:w-8 md:h-8 md:rounded-lg md:bg-white/15 md:border md:border-white/20 flex items-center justify-center shrink-0">
                  <item.icon className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#FBBF24]" />
                </span>
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-6 sm:p-8 lg:p-10 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">Welcome back</h1>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
              Sign in to manage your bookings, services, or platform.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#57534E] dark:text-[#A8A29E] absolute left-3 top-3" />
                <input
                  id="login-email"
                  type="email"
                  aria-invalid={Boolean(errors.email)}
                  {...register('email')}
                  placeholder="you@example.com"
                  className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm bg-white/95 dark:bg-[#1C1917]/95 text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C] ${
                    errors.email
                      ? 'border-[#991B1B] dark:border-[#FCA5A5]'
                      : 'border-[#E7E5E4] dark:border-[#44403C]'
                  }`}
                />
              </div>
              {errors.email && <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-password" className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9]">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#C2410C] dark:text-[#FB923C] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#57534E] dark:text-[#A8A29E] absolute left-3 top-3" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  aria-invalid={Boolean(errors.password)}
                  {...register('password')}
                  placeholder="••••••••"
                  className={`w-full pl-9 pr-10 py-2.5 rounded-lg border text-sm bg-white/95 dark:bg-[#1C1917]/95 text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C] ${
                    errors.password
                      ? 'border-[#991B1B] dark:border-[#FCA5A5]'
                      : 'border-[#E7E5E4] dark:border-[#44403C]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-2.5 p-0.5 rounded text-[#57534E] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" loading={isSubmitting} className="w-full">
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="pt-4 border-t border-[#E7E5E4] dark:border-[#44403C] space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#57534E] dark:text-[#A8A29E]">
              Seeded Demo Accounts
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => fillDemo('customer1@serveease.local')}>
                Customer
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => fillDemo('provider1@serveease.local')}>
                Provider
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => fillDemo('admin@serveease.local')}>
                Admin
              </Button>
            </div>
          </div>

          <p className="text-center text-sm text-[#57534E] dark:text-[#A8A29E]">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </TransitionWrapper>
  );
}
