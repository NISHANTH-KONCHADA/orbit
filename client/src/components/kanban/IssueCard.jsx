import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, MessageSquare, Sparkles } from 'lucide-react';
import { PriorityBadge, TypeBadge } from '../ui/Badge';
import Avatar from '../ui/Avatar';
import { formatDate } from '../../utils/helpers';

const IssueCard = ({ issue, onClick }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: issue._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`kanban-card group ${isDragging ? 'dragging' : ''}`}
      onClick={() => {
        if (!isDragging) onClick?.(issue);
      }}
    >
      {/* Top row: key + AI marker */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11.5px] text-zinc-400 tabular-nums">{issue.issueId}</span>
        {issue.aiGenerated && (
          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            <Sparkles size={11} className="text-[#F97316]" />
            AI
          </span>
        )}
      </div>

      {/* Title */}
      <h3 className="font-landing text-[13.5px] font-medium text-[#0C0C0E] dark:text-zinc-100 leading-snug mb-2.5 line-clamp-2">
        {issue.title}
      </h3>

      {/* Type + priority */}
      <div className="flex items-center gap-3 mb-3">
        <TypeBadge type={issue.type} />
        <PriorityBadge priority={issue.priority} />
      </div>

      {/* Footer: date/comments + assignee */}
      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#E4E4E7] dark:border-[#242429]">
        <div className="flex items-center gap-2.5 text-[11.5px] text-zinc-400">
          {issue.dueDate && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar size={11} />
              {formatDate(issue.dueDate)}
            </span>
          )}
          {issue.comments?.length > 0 && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <MessageSquare size={11} />
              {issue.comments.length}
            </span>
          )}
        </div>

        {issue.assignee ? (
          <Avatar
            name={issue.assignee.name}
            color={issue.assignee.avatarColor}
            size="xs"
            title={`Assigned to ${issue.assignee.name}`}
          />
        ) : (
          <span
            className="w-6 h-6 rounded-full border border-dashed border-zinc-300 dark:border-zinc-700"
            title="Unassigned"
          />
        )}
      </div>
    </div>
  );
};

export default IssueCard;
