import { Bug, Sparkles, CheckSquare, BookOpen } from 'lucide-react';
import { PRIORITY, ISSUE_TYPE } from '../../utils/constants';

const STATUS_META = {
  backlog:       { label: 'Backlog',     dot: 'bg-zinc-400',    text: 'text-zinc-600 dark:text-zinc-400' },
  todo:          { label: 'To do',       dot: 'bg-blue-500',    text: 'text-blue-700 dark:text-blue-400' },
  'in-progress': { label: 'In progress', dot: 'bg-[#F97316]',   text: 'text-orange-700 dark:text-orange-400' },
  review:        { label: 'Review',      dot: 'bg-violet-500',  text: 'text-violet-700 dark:text-violet-400' },
  done:          { label: 'Done',        dot: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-400' },
};

const TYPE_ICONS = {
  bug:     { Icon: Bug,         tone: 'text-red-500' },
  feature: { Icon: Sparkles,    tone: 'text-violet-500' },
  task:    { Icon: CheckSquare, tone: 'text-blue-500' },
  story:   { Icon: BookOpen,    tone: 'text-emerald-500' },
};

const PRIORITY_TEXT = {
  low:      'text-zinc-600 dark:text-zinc-400',
  medium:   'text-amber-700 dark:text-amber-400',
  high:     'text-orange-700 dark:text-orange-400',
  critical: 'text-red-600 dark:text-red-400',
};

export const PriorityBadge = ({ priority }) => {
  const cfg = PRIORITY[priority] || PRIORITY.medium;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${PRIORITY_TEXT[priority] || PRIORITY_TEXT.medium}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

export const TypeBadge = ({ type }) => {
  const cfg = ISSUE_TYPE[type] || ISSUE_TYPE.task;
  const { Icon, tone } = TYPE_ICONS[type] || TYPE_ICONS.task;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
      <Icon size={13} className={`shrink-0 ${tone}`} />
      {cfg.label}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const cfg = STATUS_META[status] || STATUS_META.backlog;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

const Badge = ({ children, className = '' }) => (
  <span className={`badge ${className}`}>{children}</span>
);

export default Badge;
