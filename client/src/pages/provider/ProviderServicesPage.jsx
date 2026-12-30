import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Briefcase, Pencil, Plus, Trash2 } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Dialog, DialogContent } from '../../components/ui/Dialog.jsx';
import { TableSkeleton } from '../../components/ui/Skeletons.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

const serviceSchema = z.object({
  categoryId: z.string().min(1, 'Category is required.'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(120),
  description: z.string().trim().min(5, 'Description must be at least 5 characters.').max(1000),
  price: z.coerce.number().positive('Price must be greater than 0.').max(1000000),
  durationMinutes: z.coerce.number().int().min(15).max(480),
});

export default function ProviderServicesPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await axiosClient.get('/categories')).data.data || [],
  });

  const { data: services = [], isLoading, error } = useQuery({
    queryKey: ['provider-services'],
    queryFn: async () => (await axiosClient.get('/provider/services')).data.data || [],
  });

  const form = useForm({
    resolver: zodResolver(serviceSchema),
    defaultValues: { categoryId: '', title: '', description: '', price: '', durationMinutes: 60 },
  });

  const openCreate = () => {
    setEditingService(null);
    form.reset({
      categoryId: categories[0]?.id || '',
      title: '',
      description: '',
      price: '',
      durationMinutes: 60,
    });
    setModalOpen(true);
  };

  const openEdit = (svc) => {
    setEditingService(svc);
    form.reset({
      categoryId: svc.categoryId,
      title: svc.title,
      description: svc.description,
      price: Number(svc.price),
      durationMinutes: svc.durationMinutes,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editingService) {
        await axiosClient.patch(`/provider/services/${editingService.id}`, values);
        toast.success('Service updated.');
      } else {
        await axiosClient.post('/provider/services', values);
        toast.success('Service added.');
      }
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['provider-services'] });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save service.'));
    }
  };

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }) => axiosClient.patch(`/provider/services/${id}`, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['provider-services'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to update service.')),
  });

  const deactivateMutation = useMutation({
    mutationFn: (id) => axiosClient.delete(`/provider/services/${id}`),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['provider-services'] });
      toast.success('Service deactivated.', {
        action: {
          label: 'Undo',
          onClick: () => toggleMutation.mutate({ id, isActive: true }),
        },
      });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to deactivate service.')),
  });

  const columns = useMemo(
    () => [
      {
        accessorKey: 'title',
        header: 'Service',
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-[#292524] dark:text-[#FAFAF9]">{row.original.title}</p>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] line-clamp-1">{row.original.description}</p>
          </div>
        ),
      },
      {
        accessorKey: 'category.name',
        header: 'Category',
        cell: ({ row }) => (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#92400E] dark:text-[#FCD34D]">
            {row.original.category?.name}
          </span>
        ),
      },
      {
        accessorKey: 'price',
        header: 'Price',
        cell: ({ row }) => <span className="font-bold">₹{Number(row.original.price)}</span>,
      },
      {
        accessorKey: 'durationMinutes',
        header: 'Duration',
        cell: ({ row }) => <span>{row.original.durationMinutes} mins</span>,
      },
      {
        accessorKey: 'isActive',
        header: 'Status',
        cell: ({ row }) => (
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              row.original.isActive
                ? 'bg-[#D1FAE5] dark:bg-[#064E3B] text-[#065F46] dark:text-[#6EE7B7]'
                : 'bg-[#FEE2E2] dark:bg-[#450A0A] text-[#991B1B] dark:text-[#FCA5A5]'
            }`}
          >
            {row.original.isActive ? 'Active' : 'Inactive'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" onClick={() => openEdit(row.original)} aria-label="Edit service">
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                toggleMutation.mutate({ id: row.original.id, isActive: !row.original.isActive })
              }
            >
              {row.original.isActive ? 'Disable' : 'Enable'}
            </Button>
            {row.original.isActive && (
              <Button
                variant="ghost"
                size="sm"
                className="text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#450A0A]"
                onClick={() => deactivateMutation.mutate(row.original.id)}
                aria-label="Deactivate service"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [toggleMutation, deactivateMutation]
  );

  return (
    <TransitionWrapper className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">My Services</h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Manage your fixed-price service catalog and toggle availability.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" />
          Add Service
        </Button>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load services.')} />}

      {isLoading ? (
        <TableSkeleton rows={4} cols={5} />
      ) : (
        <DataTable
          data={services}
          columns={columns}
          emptyState={
            <EmptyState
              icon={Briefcase}
              title="No services listed yet"
              description="Add your first service with transparent fixed pricing so customers can book you."
              actionLabel="Add Service"
              onAction={openCreate}
            />
          }
          mobileCardRenderer={(svc) => (
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold text-[#292524] dark:text-[#FAFAF9]">{svc.title}</p>
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{svc.category?.name}</p>
                </div>
                <span className="font-bold">₹{Number(svc.price)}</span>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => openEdit(svc)}>
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleMutation.mutate({ id: svc.id, isActive: !svc.isActive })}
                >
                  {svc.isActive ? 'Disable' : 'Enable'}
                </Button>
              </div>
            </div>
          )}
        />
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent
          size="md"
          title={editingService ? 'Edit Service' : 'Add New Service'}
          description="Set clear pricing and duration for customers"
        >
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                Category
              </label>
              <select
                {...form.register('categoryId')}
                className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                Title
              </label>
              <input
                type="text"
                {...form.register('title')}
                placeholder="e.g. Ceiling Fan Installation"
                className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
              />
              {form.formState.errors.title && (
                <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{form.formState.errors.title.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                Description
              </label>
              <textarea
                rows={3}
                {...form.register('description')}
                placeholder="What is included..."
                className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
              />
              {form.formState.errors.description && (
                <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{form.formState.errors.description.message}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                  Price (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  {...form.register('price')}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
                />
                {form.formState.errors.price && (
                  <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{form.formState.errors.price.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                  Duration (mins)
                </label>
                <input
                  type="number"
                  min="15"
                  step="15"
                  {...form.register('durationMinutes')}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
                />
              </div>
            </div>
            <Button type="submit" loading={form.formState.isSubmitting} className="w-full">
              {editingService ? 'Save Changes' : 'Create Service'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </TransitionWrapper>
  );
}
