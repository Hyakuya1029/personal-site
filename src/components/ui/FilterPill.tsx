'use client';

interface FilterPillProps {
  label: string;
  isActive: boolean;
  onClick: () => void;
}

export default function FilterPill({ label, isActive, onClick }: FilterPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all ${
        isActive
          ? 'bg-sky-500 text-white shadow-[0_6px_18px_-4px_rgba(14,165,233,0.55)] ring-1 ring-sky-400/50'
          : 'glass-card text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-300 hover:border-sky-300/60 dark:hover:border-sky-500/40'
      }`}
    >
      {label}
    </button>
  );
}
