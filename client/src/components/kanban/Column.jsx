import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import IssueCard from './IssueCard';

const COLUMN_COLORS = {
  backlog:       'bg-zinc-400',
  todo:          'bg-blue-500',
  'in-progress': 'bg-[#F97316]',
  review:        'bg-violet-500',
  done:          'bg-emerald-500',
};

const Column = ({ column, issues, onCardClick, onAddIssue }) => {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const issueIds = issues.map((i) => i._id);

  return (
    <div className="flex flex-col w-[276px] shrink-0 h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-2.5 px-1">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${COLUMN_COLORS[column.id] || 'bg-zinc-400'}`} />
          <h2 className="font-display text-[13.5px] font-medium text-[#0C0C0E] dark:text-zinc-200">
            {column.label}
          </h2>
          <span className="text-xs text-zinc-400 tabular-nums">{issues.length}</span>
        </div>
        <button
          type="button"
          onClick={() => onAddIssue(column.id)}
          className="p-1 rounded text-zinc-400 hover:text-[#0C0C0E] dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-[#1C1C21] transition-colors"
          aria-label={`Add issue to ${column.label}`}
          title={`Add issue to ${column.label}`}
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={`
          flex-1 min-h-[160px] overflow-y-auto rounded-lg p-1.5 space-y-2 transition-colors duration-150
          ${isOver
            ? 'bg-orange-50/80 dark:bg-orange-500/10 ring-1 ring-[#F97316]/50'
            : 'bg-zinc-100/70 dark:bg-[#111114]/80'
          }
        `}
      >
        <SortableContext items={issueIds} strategy={verticalListSortingStrategy}>
          {issues.map((issue) => (
            <IssueCard key={issue._id} issue={issue} onClick={onCardClick} />
          ))}
        </SortableContext>

        {issues.length === 0 && (
          <button
            type="button"
            onClick={() => onAddIssue(column.id)}
            className="w-full flex items-center justify-center gap-1.5 py-6 rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 text-xs text-zinc-400 hover:text-[#0C0C0E] dark:hover:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-500 transition-colors"
          >
            <Plus size={13} />
            Add issue
          </button>
        )}
      </div>
    </div>
  );
};

export default Column;
