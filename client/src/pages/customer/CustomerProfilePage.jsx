import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { KeyRound, Moon, Sun, User } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  phone: z.string().trim().min(7, 'Phone number must be at least 7 characters.').max(20),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters.'),
    confirmPassword: z.string().min(8, 'Please confirm your new password.'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export default function CustomerProfilePage() {
  const { user, refreshMe } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [notifPrefs, setNotifPrefs] = useState({
    bookingUpdates: true,
    complaintUpdates: true,
  });

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name || '', phone: user?.phone || '' },
  });

  const passwordForm = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const saveProfile = async (values) => {
    try {
      await axiosClient.patch('/auth/profile', values);
      await refreshMe();
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update profile.'));
    }
  };

  const savePassword = async (values) => {
    try {
      await axiosClient.patch('/auth/password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.reset();
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not change password.'));
    }
  };

  return (
    <TransitionWrapper className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={user?.name} size="xl" status="online" />
          <div>
            <h1 className="text-xl font-bold text-[#292524] dark:text-[#FAFAF9]">{user?.name}</h1>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">{user?.email}</p>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#92400E] dark:text-[#FB923C]">
              {user?.role}
            </span>
          </div>
        </div>
        <Button variant="outline" onClick={toggleTheme}>
          {isDark ? <Sun className="w-4 h-4 text-[#FBBF24]" /> : <Moon className="w-4 h-4" />}
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={profileForm.handleSubmit(saveProfile)} className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#292524] dark:text-[#FAFAF9] flex items-center gap-2">
            <User className="w-4 h-4 text-[#C2410C] dark:text-[#FB923C]" />
            Account Details
          </h2>
          <div>
            <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">Full Name</label>
            <input
              type="text"
              {...profileForm.register('name')}
              className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
            />
            {profileForm.formState.errors.name && (
              <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{profileForm.formState.errors.name.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">Phone</label>
            <input
              type="tel"
              {...profileForm.register('phone')}
              className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
            />
            {profileForm.formState.errors.phone && (
              <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{profileForm.formState.errors.phone.message}</p>
            )}
          </div>
          <Button type="submit" loading={profileForm.formState.isSubmitting}>
            Save Details
          </Button>
        </form>

        <form onSubmit={passwordForm.handleSubmit(savePassword)} className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#292524] dark:text-[#FAFAF9] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#C2410C] dark:text-[#FB923C]" />
            Change Password
          </h2>
          <div>
            <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
              Current Password
            </label>
            <input
              type="password"
              {...passwordForm.register('currentPassword')}
              className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
            />
            {passwordForm.formState.errors.currentPassword && (
              <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">
                {passwordForm.formState.errors.currentPassword.message}
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
              New Password
            </label>
            <input
              type="password"
              {...passwordForm.register('newPassword')}
              className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
            />
            {passwordForm.formState.errors.newPassword && (
              <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{passwordForm.formState.errors.newPassword.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              {...passwordForm.register('confirmPassword')}
              className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
            />
            {passwordForm.formState.errors.confirmPassword && (
              <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">
                {passwordForm.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>
          <Button type="submit" loading={passwordForm.formState.isSubmitting}>
            Update Password
          </Button>
        </form>
      </div>

      <div className="glass-card rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-bold text-[#292524] dark:text-[#FAFAF9]">Notification Preferences</h2>
        <div className="space-y-2 text-sm">
          {[
            { key: 'bookingUpdates', label: 'In-app alerts for booking status changes' },
            { key: 'complaintUpdates', label: 'In-app alerts for complaint resolutions' },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between py-2 cursor-pointer">
              <span className="text-[#57534E] dark:text-[#A8A29E]">{item.label}</span>
              <input
                type="checkbox"
                checked={notifPrefs[item.key]}
                onChange={(e) => {
                  setNotifPrefs((p) => ({ ...p, [item.key]: e.target.checked }));
                  toast.success('Preference saved.');
                }}
                className="w-4 h-4 rounded accent-[#C2410C] focus:ring-[#C2410C]"
              />
            </label>
          ))}
        </div>
      </div>
    </TransitionWrapper>
  );
}
