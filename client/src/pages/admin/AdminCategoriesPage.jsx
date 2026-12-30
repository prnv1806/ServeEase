import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { FolderKanban, Pencil, Plus } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import Button from '../../components/ui/Button.jsx';
import { Dialog, DialogContent } from '../../components/ui/Dialog.jsx';
import { TableSkeleton } from '../../components/ui/Skeletons.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  description: z.string().trim().max(500).optional(),
});

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { data: categories = [], isLoading, error } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => (await axiosClient.get('/admin/categories')).data.data || [],
  });

  const form = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', description: '' },
  });

  const openCreate = () => {
    setEditing(null);
    form.reset({ name: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    form.reset({ name: cat.name, description: cat.description || '' });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await axiosClient.patch(`/admin/categories/${editing.id}`, values);
        toast.success('Category updated.');
      } else {
        await axiosClient.post('/admin/categories', values);
        toast.success('Category created.');
      }
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save category.'));
    }
  };

  const toggleMutation = useMutation({
    mutationFn: (cat) => axiosClient.patch(`/admin/categories/${cat.id}`, { isActive: !cat.isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not update category.')),
  });

  return (
    <TransitionWrapper className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">Service Categories</h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Create, edit, and toggle platform service categories.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" />
          Add Category
        </Button>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load categories.')} />}

      {isLoading ? (
        <TableSkeleton rows={4} cols={4} />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No categories yet"
          description="Create service categories so providers can list offerings under them."
          actionLabel="Add Category"
          onAction={openCreate}
        />
      ) : (
        <div className="glass-card rounded-2xl divide-y divide-[#E7E5E4] dark:divide-[#44403C]">
          {categories.map((c) => (
            <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#292524] dark:text-[#FAFAF9]">{c.name}</span>
                  <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">/{c.slug}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      c.isActive
                        ? 'bg-[#D1FAE5] dark:bg-[#064E3B] text-[#065F46] dark:text-[#6EE7B7]'
                        : 'bg-[#FEE2E2] dark:bg-[#450A0A] text-[#991B1B] dark:text-[#FCA5A5]'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">{c.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => openEdit(c)} aria-label="Edit category">
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => toggleMutation.mutate(c)}>
                  {c.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent
          size="sm"
          title={editing ? 'Edit Category' : 'Add Category'}
          description="Categories group provider services in public search"
        >
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                Category Name
              </label>
              <input
                type="text"
                {...form.register('name')}
                placeholder="e.g. Carpenter"
                className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
              />
              {form.formState.errors.name && (
                <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{form.formState.errors.name.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                Description
              </label>
              <textarea
                rows={3}
                {...form.register('description')}
                placeholder="Furniture repair, doors, hinges..."
                className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
              />
            </div>
            <Button type="submit" loading={form.formState.isSubmitting} className="w-full">
              {editing ? 'Save Changes' : 'Create Category'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </TransitionWrapper>
  );
}
