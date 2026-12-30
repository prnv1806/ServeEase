import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../api/axiosClient.js';
import TransitionWrapper from '../components/TransitionWrapper.jsx';
import Button from '../components/ui/Button.jsx';

const AUTH_BG_IMAGE =
  'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1600&q=80';
const PANEL_BG_IMAGE =
  'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=80';

const registerSchema = z.object({
  role: z.enum(['CUSTOMER', 'PROVIDER']),
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Enter a valid email address.'),
  phone: z.string().trim().min(7, 'Phone number must be at least 7 characters.').max(20),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'PROVIDER' ? 'PROVIDER' : 'CUSTOMER';
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    defaultValues: {
      role: initialRole,
      name: '',
      email: '',
      phone: '',
      password: '',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values) => {
    try {
      const created = await registerAccount(values);
      toast.success('Account created! Welcome to ServeEase.');
      navigate(created.role === 'PROVIDER' ? '/provider/dashboard' : '/providers', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed.'));
    }
  };

  const fieldRing = (field) =>
    errors[field]
      ? 'border-[#991B1B] dark:border-[#FCA5A5]'
      : dirtyFields[field] && !errors[field]
        ? 'border-[#065F46] dark:border-[#6EE7B7]'
        : 'border-[#E7E5E4] dark:border-[#44403C]';

  const fields = [
    { name: 'name', label: 'Full Name', type: 'text', placeholder: 'Aarav Sharma', icon: User },
    { name: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', icon: Mail },
    { name: 'phone', label: 'Phone', type: 'tel', placeholder: '+91-9876543210', icon: Phone },
    { name: 'password', label: 'Password', type: 'password', placeholder: 'Minimum 8 characters', icon: Lock },
  ];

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
        className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#C2410C]/25 dark:bg-[#C2410C]/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-[#F59E0B]/30 dark:bg-[#F59E0B]/20 blur-3xl"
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
              Join as a customer to book verified local pros, or register as a provider to publish slots and grow your business.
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
            <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">
              Create your ServeEase account
            </h1>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
              Book local professionals or list your services.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1.5">
                I want to join as
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { value: 'CUSTOMER', label: 'Customer', icon: User },
                  { value: 'PROVIDER', label: 'Service Provider', icon: Briefcase },
                ].map((opt) => {
                  const RoleIcon = opt.icon;
                  const active = selectedRole === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setValue('role', opt.value)}
                      className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] ${
                        active
                          ? 'border-[#C2410C] bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#C2410C] dark:text-[#FB923C] shadow-sm'
                          : 'border-[#E7E5E4] dark:border-[#44403C] text-[#57534E] dark:text-[#A8A29E] hover:bg-[#FEF3C7]/50 dark:hover:bg-[#3F3A36]'
                      }`}
                    >
                      <RoleIcon className="w-4 h-4 shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {fields.map((f) => {
              const FieldIcon = f.icon;
              const isPassword = f.name === 'password';
              return (
                <div key={f.name}>
                  <label
                    htmlFor={`reg-${f.name}`}
                    className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1"
                  >
                    {f.label}
                  </label>
                  <div className="relative">
                    <FieldIcon className="w-4 h-4 text-[#57534E] dark:text-[#A8A29E] absolute left-3 top-3" />
                    <input
                      id={`reg-${f.name}`}
                      type={isPassword ? (showPassword ? 'text' : 'password') : f.type}
                      aria-invalid={Boolean(errors[f.name])}
                      placeholder={f.placeholder}
                      {...register(f.name)}
                      className={`w-full pl-9 ${
                        isPassword ? 'pr-10' : 'pr-9'
                      } py-2.5 rounded-lg border text-sm bg-white/95 dark:bg-[#1C1917]/95 text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C] ${fieldRing(
                        f.name
                      )}`}
                    />
                    {isPassword ? (
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2.5 top-2.5 p-0.5 rounded text-[#57534E] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    ) : (
                      dirtyFields[f.name] &&
                      !errors[f.name] && (
                        <Check className="w-4 h-4 text-[#065F46] dark:text-[#6EE7B7] absolute right-3 top-3" />
                      )
                    )}
                  </div>
                  {errors[f.name] && (
                    <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{errors[f.name].message}</p>
                  )}
                </div>
              );
            })}

            <Button type="submit" loading={isSubmitting} className="w-full">
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <p className="text-center text-sm text-[#57534E] dark:text-[#A8A29E]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </TransitionWrapper>
  );
}
