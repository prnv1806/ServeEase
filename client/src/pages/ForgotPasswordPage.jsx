import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import TransitionWrapper from '../components/TransitionWrapper.jsx';
import Button from '../components/ui/Button.jsx';

const schema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

export default function ForgotPasswordPage() {
  const [submittedEmail, setSubmittedEmail] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values) => {
    setSubmittedEmail(values.email);
    toast.info('Password reset instructions noted. For local MVP, contact admin or update password in Profile.');
  };

  return (
    <TransitionWrapper className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card rounded-2xl p-6 sm:p-8 space-y-5">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Sign In
        </Link>

        {submittedEmail ? (
          <div className="text-center py-4 space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#D1FAE5] dark:bg-[#064E3B] text-[#065F46] dark:text-[#6EE7B7] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#292524] dark:text-[#FAFAF9]">Request Recorded</h1>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
              External email delivery is out of scope for the local MVP. If you need help accessing{' '}
              <span className="font-semibold text-[#292524] dark:text-[#FAFAF9]">{submittedEmail}</span>, please contact your platform admin or use a seeded demo account.
            </p>
          </div>
        ) : (
          <>
            <div>
              <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">Reset Password</h1>
              <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
                Enter your account email to request a password reset.
              </p>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#57534E] dark:text-[#A8A29E] absolute left-3 top-3" />
                  <input
                    id="forgot-email"
                    type="email"
                    {...register('email')}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{errors.email.message}</p>
                )}
              </div>
              <Button type="submit" loading={isSubmitting} className="w-full">
                Send Reset Request
              </Button>
            </form>
          </>
        )}
      </div>
    </TransitionWrapper>
  );
}
