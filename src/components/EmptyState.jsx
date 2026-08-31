import { Plus } from 'lucide-react';

export default function EmptyState({ icon, title, subtitle, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="text-[40px] mb-3 opacity-60">{icon}</div>
      <div className="text-[14px] font-medium text-stone-600 mb-1">{title}</div>
      <div className="text-[12px] text-stone-400 mb-4">{subtitle}</div>
      {onAction && (
        <button
          onClick={onAction}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-[12px] font-medium hover:bg-indigo-700 transition-colors shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
