import { useState, useMemo } from 'react';
import { Loader2, Plus, Search, X } from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { PriorityBadge, TypeBadge, StatusBadge } from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import IssueModal from '../components/issue/IssueModal';
import CreateIssueModal from '../components/issue/CreateIssueModal';
import { PRIORITY, ISSUE_TYPE, COLUMNS } from '../utils/constants';
import { timeAgo } from '../utils/helpers';

const INITIAL_FILTERS = { search: '', type: '', priority: '', status: '' };

const Issues = () => {
  const { issues, loadingIssues, activeProject } = useProject();
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [sort, setSort] = useState('createdAt');

  const hasFilters = Boolean(filters.search || filters.type || filters.priority || filters.status);

  const filtered = useMemo(() => {
    let list = [...issues];

    if (filters.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (i) => i.title.toLowerCase().includes(q) || i.issueId?.toLowerCase().includes(q)
      );
    }
    if (filters.type) list = list.filter((i) => i.type === filters.type);
    if (filters.priority) list = list.filter((i) => i.priority === filters.priority);
    if (filters.status) list = list.filter((i) => i.status === filters.status);

    list.sort((a, b) => {
      if (sort === 'priority') {
        const order = { critical: 0, high: 1, medium: 2, low: 3 };
        return order[a.priority] - order[b.priority];
      }
      if (sort === 'status') return a.status.localeCompare(b.status);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return list;
  }, [issues, filters, sort]);

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-6 text-center">
        <p className="font-display text-lg font-medium text-[#0C0C0E] dark:text-white">
          No project selected
        </p>
        <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400 mt-1">
          Choose a project from the sidebar to browse its issues.
        </p>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-8 space-y-5 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[28px] font-medium text-[#0C0C0E] dark:text-white leading-tight">
            Issues
          </h1>
          <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
            Showing {filtered.length} of {issues.length}
          </p>
        </div>
        <button type="button" onClick={() => setShowCreate(true)} className="btn-primary self-start sm:self-auto">
          <Plus size={15} />
          Create issue
        </button>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            className="input pl-9"
            placeholder="Search by title or key"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
        </div>

        <select
          className="select w-auto min-w-[116px]"
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="">All statuses</option>
          {COLUMNS.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>

        <select
          className="select w-auto min-w-[112px]"
          aria-label="Filter by type"
          value={filters.type}
          onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
        >
          <option value="">All types</option>
          {Object.entries(ISSUE_TYPE).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>

        <select
          className="select w-auto min-w-[120px]"
          aria-label="Filter by priority"
          value={filters.priority}
          onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}
        >
          <option value="">All priorities</option>
          {Object.entries(PRIORITY).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>

        <select
          className="select w-auto min-w-[116px]"
          aria-label="Sort issues"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="createdAt">Newest first</option>
          <option value="priority">By priority</option>
          <option value="status">By status</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={() => setFilters(INITIAL_FILTERS)}
            className="btn-ghost btn-sm text-zinc-500"
          >
            <X size={13} />
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      {loadingIssues ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={24} className="animate-spin text-[#F97316]" />
        </div>
      ) : (
        <div className="surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead>
                <tr className="border-b border-[#E4E4E7] dark:border-[#26262B] bg-zinc-50/70 dark:bg-[#111114]">
                  {['Key', 'Title', 'Type', 'Priority', 'Status', 'Assignee', 'Created'].map((h) => (
                    <th
                      key={h}
                      className="text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 px-4 py-3"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7] dark:divide-[#222227]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-14 px-4">
                      <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400">
                        {hasFilters
                          ? 'No issues match your current filters.'
                          : 'No issues yet in this project.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => (hasFilters ? setFilters(INITIAL_FILTERS) : setShowCreate(true))}
                        className="btn-secondary btn-sm mt-3"
                      >
                        {hasFilters ? 'Clear filters' : 'Create first issue'}
                      </button>
                    </td>
                  </tr>
                ) : (
                  filtered.map((issue) => (
                    <tr
                      key={issue._id}
                      onClick={() => setSelectedIssue(issue)}
                      className="hover:bg-zinc-50 dark:hover:bg-[#19191D] cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 text-xs text-zinc-400 tabular-nums whitespace-nowrap">
                        {issue.issueId}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="text-[13.5px] font-medium text-[#0C0C0E] dark:text-zinc-100 truncate">
                          {issue.title}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <TypeBadge type={issue.type} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <PriorityBadge priority={issue.priority} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={issue.status} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {issue.assignee ? (
                          <div className="flex items-center gap-2">
                            <Avatar name={issue.assignee.name} color={issue.assignee.avatarColor} size="xs" />
                            <span className="text-xs text-zinc-600 dark:text-zinc-300">
                              {issue.assignee.name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-400 whitespace-nowrap tabular-nums">
                        {timeAgo(issue.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedIssue && (
        <IssueModal
          issue={selectedIssue}
          onClose={() => setSelectedIssue(null)}
          onUpdated={(u) => setSelectedIssue(u)}
        />
      )}
      {showCreate && <CreateIssueModal onClose={() => setShowCreate(false)} />}
    </div>
  );
};

export default Issues;
