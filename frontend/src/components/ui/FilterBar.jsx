import React from 'react';
import { Search, X } from 'lucide-react';

export default function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search…',
  filters = [],
  onClear,
  hasActiveFilters = false,
}) {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[#223044] bg-[#151E2B] p-3 sm:flex-row sm:flex-wrap sm:items-center">
      {onSearchChange && (
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#687386]" />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full rounded-lg border border-[#223044] bg-[#101722] py-2 pl-9 pr-3 text-xs text-[#F5F7FA] placeholder-[#687386] focus:border-[#B6F23A] focus:outline-none"
          />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((f) => (
          <select
            key={f.key}
            value={f.value}
            onChange={(e) => f.onChange(e.target.value)}
            aria-label={f.label}
            className="rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-xs text-[#F5F7FA] focus:border-[#B6F23A] focus:outline-none"
          >
            <option value="">{f.label}: All</option>
            {f.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ))}
        {hasActiveFilters && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-lg border border-[#223044] bg-[#1B2635] px-2.5 py-2 text-xs font-medium text-[#98A3B3] hover:text-[#F5F7FA]"
          >
            <X className="h-3.5 w-3.5" /> Reset
          </button>
        )}
      </div>
    </div>
  );
}
