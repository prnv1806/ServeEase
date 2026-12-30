import React, { useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Columns3 } from 'lucide-react';
import { cn } from '../../lib/utils.js';
import Button from './Button.jsx';

export default function DataTable({
  data = [],
  columns = [],
  enableRowSelection = false,
  rowSelection,
  onRowSelectionChange,
  mobileCardRenderer,
  pagination,
  emptyState,
  toolbarExtra,
}) {
  const [sorting, setSorting] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [internalRowSelection, setInternalRowSelection] = useState({});

  const selectionState = rowSelection ?? internalRowSelection;
  const setSelectionState = onRowSelectionChange ?? setInternalRowSelection;

  const tableColumns = React.useMemo(() => {
    if (!enableRowSelection) return columns;
    return [
      {
        id: 'select',
        header: ({ table }) => (
          <input
            type="checkbox"
            aria-label="Select all rows"
            checked={table.getIsAllRowsSelected()}
            onChange={table.getToggleAllRowsSelectedHandler()}
            className="rounded border-[#E7E5E4] dark:border-[#44403C] text-[#C2410C] accent-[#C2410C] focus:ring-[#C2410C]"
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            aria-label="Select row"
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
            className="rounded border-[#E7E5E4] dark:border-[#44403C] text-[#C2410C] accent-[#C2410C] focus:ring-[#C2410C]"
          />
        ),
        enableSorting: false,
        enableHiding: false,
      },
      ...columns,
    ];
  }, [columns, enableRowSelection]);

  const table = useReactTable({
    data,
    columns: tableColumns,
    state: {
      sorting,
      columnVisibility,
      rowSelection: selectionState,
    },
    enableRowSelection,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setSelectionState,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (data.length === 0 && emptyState) {
    return emptyState;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">{toolbarExtra}</div>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button variant="outline" size="sm" aria-label="Toggle columns">
              <Columns3 className="w-3.5 h-3.5" />
              Columns
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className="z-50 min-w-[180px] rounded-xl bg-white dark:bg-[#292524] border border-[#E7E5E4] dark:border-[#44403C] shadow-lg p-1.5"
            >
              {table
                .getAllColumns()
                .filter((col) => col.getCanHide())
                .map((col) => (
                  <DropdownMenu.CheckboxItem
                    key={col.id}
                    checked={col.getIsVisible()}
                    onCheckedChange={(val) => col.toggleVisibility(Boolean(val))}
                    className="flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-[#292524] dark:text-[#FAFAF9] rounded-lg cursor-pointer hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] focus:outline-none"
                  >
                    <span className="w-4 h-4 flex items-center justify-center rounded border border-[#E7E5E4] dark:border-[#44403C]">
                      {col.getIsVisible() && <Check className="w-3 h-3 text-[#C2410C] dark:text-[#FB923C]" />}
                    </span>
                    <span className="capitalize">
                      {typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id}
                    </span>
                  </DropdownMenu.CheckboxItem>
                ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

      {mobileCardRenderer && (
        <div className="sm:hidden space-y-3">
          {table.getRowModel().rows.map((row) => (
            <div key={row.id} className="glass-card rounded-xl p-4">
              {mobileCardRenderer(row.original, row)}
            </div>
          ))}
        </div>
      )}

      <div
        className={cn(
          'glass-card rounded-xl overflow-hidden',
          mobileCardRenderer ? 'hidden sm:block' : 'block'
        )}
      >
        <div className="overflow-x-auto max-h-[600px]">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-[#FEF3C7] dark:bg-[#3F3A36] border-b border-[#E7E5E4] dark:border-[#44403C] text-xs uppercase tracking-wide text-[#57534E] dark:text-[#A8A29E]">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => {
                    const sorted = header.column.getIsSorted();
                    const canSort = header.column.getCanSort();
                    return (
                      <th
                        key={header.id}
                        scope="col"
                        aria-sort={
                          sorted === 'asc'
                            ? 'ascending'
                            : sorted === 'desc'
                              ? 'descending'
                              : canSort
                                ? 'none'
                                : undefined
                        }
                        className="px-4 py-3 font-semibold whitespace-nowrap"
                      >
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1 hover:text-[#292524] dark:hover:text-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] rounded"
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {sorted === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 text-[#C2410C] dark:text-[#FB923C]" />
                            ) : sorted === 'desc' ? (
                              <ArrowDown className="w-3.5 h-3.5 text-[#C2410C] dark:text-[#FB923C]" />
                            ) : (
                              <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                            )}
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[#E7E5E4] dark:divide-[#44403C]">
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    'transition-colors hover:bg-[#FEF3C7]/60 dark:hover:bg-[#3F3A36]',
                    row.getIsSelected() && 'bg-[#FEF3C7] dark:bg-[#3F3A36]'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 align-middle text-[#292524] dark:text-[#FAFAF9]">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
