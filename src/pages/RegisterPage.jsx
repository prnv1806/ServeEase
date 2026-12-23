import React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../api/axiosClient.js';
import TransitionWrapper from '../components/TransitionWrapper.jsx';
import Button from '../components/ui/Button.jsx';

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

  return (
    <TransitionWrapper className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card rounded-2xl p-6 sm:p-8 space-y-6">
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
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: 'CUSTOMER', label: 'Customer' },
                { value: 'PROVIDER', label: 'Service Provider' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setValue('role', opt.value)}
                  className={`py-2.5 px-3 rounded-lg border text-sm font-semibold transition ${
                    selectedRole === opt.value
                      ? 'border-[#C2410C] bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#C2410C] dark:text-[#FB923C]'
                      : 'border-[#E7E5E4] dark:border-[#44403C] text-[#57534E] dark:text-[#A8A29E] hover:bg-[#FEF3C7]/50 dark:hover:bg-[#3F3A36]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {[
            { name: 'name', label: 'Full Name', type: 'text', placeholder: 'Aarav Sharma' },
            { name: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com' },
            { name: 'phone', label: 'Phone', type: 'tel', placeholder: '+91-9876543210' },
            { name: 'password', label: 'Password', type: 'password', placeholder: 'Minimum 8 characters' },
          ].map((f) => (
            <div key={f.name}>
              <label
                htmlFor={`reg-${f.name}`}
                className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1"
              >
                {f.label}
              </label>
              <div className="relative">
                <input
                  id={`reg-${f.name}`}
                  type={f.type}
                  aria-invalid={Boolean(errors[f.name])}
                  placeholder={f.placeholder}
                  {...register(f.name)}
                  className={`w-full px-3 py-2.5 pr-9 rounded-lg border text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C] ${fieldRing(
                    f.name
                  )}`}
                />
                {dirtyFields[f.name] && !errors[f.name] && (
                  <Check className="w-4 h-4 text-[#065F46] dark:text-[#6EE7B7] absolute right-3 top-3" />
                )}
              </div>
              {errors[f.name] && (
                <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{errors[f.name].message}</p>
              )}
            </div>
          ))}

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
    </TransitionWrapper>
  );
}
