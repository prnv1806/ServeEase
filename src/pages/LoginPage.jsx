import React from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../api/axiosClient.js';
import TransitionWrapper from '../components/TransitionWrapper.jsx';
import Button from '../components/ui/Button.jsx';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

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
    <TransitionWrapper className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card rounded-2xl p-6 sm:p-8 space-y-6">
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
                className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C] ${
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
                type="password"
                aria-invalid={Boolean(errors.password)}
                {...register('password')}
                placeholder="••••••••"
                className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C] ${
                  errors.password
                    ? 'border-[#991B1B] dark:border-[#FCA5A5]'
                    : 'border-[#E7E5E4] dark:border-[#44403C]'
                }`}
              />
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
    </TransitionWrapper>
  );
}
