import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Briefcase, User } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import { useAuth } from '../../context/AuthContext.jsx';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { PageSkeleton } from '../../components/ui/Skeletons.jsx';

const providerProfileSchema = z.object({
  bio: z.string().trim().min(10, 'Bio must be at least 10 characters.').max(1500),
  experienceYears: z.coerce.number().int().min(0).max(60),
  areasText: z.string().trim().min(2, 'Enter at least one service area.'),
});

const accountSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(20),
});

export default function ProviderProfilePage() {
  const { user, refreshMe } = useAuth();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['provider-profile'],
    queryFn: async () => (await axiosClient.get('/provider/profile')).data.data,
  });

  const provForm = useForm({
    resolver: zodResolver(providerProfileSchema),
    defaultValues: { bio: '', experienceYears: 0, areasText: '' },
  });

  const accForm = useForm({
    resolver: zodResolver(accountSchema),
    defaultValues: { name: user?.name || '', phone: user?.phone || '' },
  });

  useEffect(() => {
    if (profile) {
      provForm.reset({
        bio: profile.bio || '',
        experienceYears: profile.experienceYears || 0,
        areasText: (profile.serviceAreas || []).join(', '),
      });
    }
  }, [profile, provForm]);

  const saveProviderProfile = async (values) => {
    const serviceAreas = values.areasText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!serviceAreas.length) {
      toast.error('Please enter at least one service area.');
      return;
    }
    try {
      await axiosClient.put('/provider/profile', {
        bio: values.bio,
        experienceYears: Number(values.experienceYears),
        serviceAreas,
      });
      await refreshMe();
      toast.success('Provider profile updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update provider profile.'));
    }
  };

  const saveAccount = async (values) => {
    try {
      await axiosClient.patch('/auth/profile', values);
      await refreshMe();
      toast.success('Account details updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update account.'));
    }
  };

  if (isLoading) return <PageSkeleton />;

  return (
    <TransitionWrapper className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={user?.name} size="xl" status="online" />
          <div>
            <h1 className="text-xl font-bold text-[#292524] dark:text-[#FAFAF9]">{user?.name}</h1>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">{user?.email}</p>
          </div>
        </div>
        {profile && <StatusBadge status={profile.approvalStatus} />}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={provForm.handleSubmit(saveProviderProfile)} className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#292524] dark:text-[#FAFAF9] flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#C2410C] dark:text-[#FB923C]" />
            Professional Bio &amp; Service Areas
          </h2>
          <div>
            <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">Bio</label>
            <textarea
              rows={4}
              {...provForm.register('bio')}
              className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
            />
            {provForm.formState.errors.bio && (
              <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{provForm.formState.errors.bio.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
              Experience (Years)
            </label>
            <input
              type="number"
              min="0"
              max="60"
              {...provForm.register('experienceYears')}
              className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
              Service Areas (comma-separated)
            </label>
            <input
              type="text"
              {...provForm.register('areasText')}
              placeholder="Indiranagar, Koramangala, Whitefield"
              className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
            />
            {provForm.formState.errors.areasText && (
              <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">
                {provForm.formState.errors.areasText.message}
              </p>
            )}
          </div>
          <Button type="submit" loading={provForm.formState.isSubmitting}>
            Save Professional Profile
          </Button>
        </form>

        <form onSubmit={accForm.handleSubmit(saveAccount)} className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#292524] dark:text-[#FAFAF9] flex items-center gap-2">
            <User className="w-4 h-4 text-[#C2410C] dark:text-[#FB923C]" />
            Contact Information
          </h2>
          <div>
            <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
              Full Name
            </label>
            <input
              type="text"
              {...accForm.register('name')}
              className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
              Phone
            </label>
            <input
              type="tel"
              {...accForm.register('phone')}
              className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
            />
          </div>
          <Button type="submit" loading={accForm.formState.isSubmitting}>
            Save Contact Details
          </Button>
        </form>
      </div>
    </TransitionWrapper>
  );
}
