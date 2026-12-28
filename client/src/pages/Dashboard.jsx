import { useState, useEffect } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { Loader2, Sparkles, X } from 'lucide-react';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import { useProject } from '../context/ProjectContext';
import { aiService } from '../services/aiService';
import { actionLabel, timeAgo, statusToPercent } from '../utils/helpers';
import { PRIORITY } from '../utils/constants';
import Avatar from '../components/ui/Avatar';
import api from '../services/api';

const STATUS_META = {
  backlog:       { label: 'Backlog',     color: '#71717A' },
  todo:          { label: 'To do',       color: '#3B82F6' },
  'in-progress': { label: 'In progress', color: '#F97316' },
  review:        { label: 'Review',      color: '#8B5CF6' },
  done:          { label: 'Done',        color: '#10B981' },
};

const PRIORITY_COLORS = {
  low: '#71717A',
  medium: '#D97706',
  high: '#F97316',
  critical: '#DC2626',
};

const Dashboard = () => {
  const { issues, activeProject } = useProject();
  const [activities, setActivities] = useState([]);
  const [sprintSummary, setSprintSummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  useEffect(() => {
    if (!activeProject?._id) return;
    api.get(`/projects/${activeProject._id}/activity`)
      .then((r) => setActivities(r.data.activities))
      .catch(() => {});
  }, [activeProject?._id]);

  const stats = {
    total: issues.length,
    done: issues.filter((i) => i.status === 'done').length,
    inProgress: issues.filter((i) => i.status === 'in-progress').length,
    critical: issues.filter((i) => i.priority === 'critical').length,
    progress: statusToPercent(issues),
  };

  const statusData = Object.entries(
    issues.reduce((acc, i) => {
      acc[i.status] = (acc[i.status] || 0) + 1;
      return acc;
    }, {})
  ).map(([key, value]) => ({
    key,
    name: STATUS_META[key]?.label || key,
    value,
    fill: STATUS_META[key]?.color || '#71717A',
  }));

  const priorityData = ['low', 'medium', 'high', 'critical'].map((p) => ({
    name: PRIORITY[p].label,
    count: issues.filter((i) => i.priority === p).length,
    fill: PRIORITY_COLORS[p],
  }));

  const generateSprintSummary = async () => {
    if (!activeProject?._id) {
      toast.error('Select a project first.');
      return;
    }
    setSummaryLoading(true);
    setShowSummary(true);
    try {
      const res = await aiService.sprintSummary(activeProject._id);
      setSprintSummary(res.summary);
    } catch (err) {
      toast.error(err.message);
      setShowSummary(false);
    } finally {
      setSummaryLoading(false);
    }
  };

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-6 text-center">
        <p className="font-display text-lg font-medium text-[#0C0C0E] dark:text-white">
          No project selected
        </p>
        <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400 mt-1 max-w-sm">
          Choose a project from the sidebar or create one to track sprint progress and activity.
        </p>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-8 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[28px] font-medium text-[#0C0C0E] dark:text-white leading-tight">
            {activeProject.name}
          </h1>
          <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400 mt-1">
            {activeProject.currentSprint?.name || 'Active sprint'}
          </p>
        </div>

        <button
          type="button"
          onClick={generateSprintSummary}
          disabled={summaryLoading}
          className="btn-primary self-start sm:self-auto"
        >
          {summaryLoading ? (
            <><Loader2 size={14} className="animate-spin" /> Summarizing sprint...</>
          ) : (
            <><Sparkles size={14} /> Summarize sprint</>
          )}
        </button>
      </div>

      {/* Unified hairline-divided metric strip + sprint bar */}
      <section className="surface overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E4E4E7] dark:divide-[#26262B]">
          {[
            { label: 'Total issues', value: stats.total, detail: 'Across all columns' },
            { label: 'Completed', value: stats.done, detail: `${stats.progress}% of sprint` },
            { label: 'In progress', value: stats.inProgress, detail: 'Currently active' },
            { label: 'Critical', value: stats.critical, detail: stats.critical ? 'Requires attention' : 'None open', accent: stats.critical > 0 },
          ].map(({ label, value, detail, accent }) => (
            <div key={label} className="p-5">
              <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400">{label}</p>
              <p className={`font-display text-3xl font-medium tabular-nums mt-1.5 ${
                accent ? 'text-red-600 dark:text-red-400' : 'text-[#0C0C0E] dark:text-white'
              }`}>
                {value}
              </p>
              <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">{detail}</p>
            </div>
          ))}
        </div>

        <div className="px-5 py-3.5 border-t border-[#E4E4E7] dark:border-[#26262B] bg-zinc-50/70 dark:bg-[#111114]">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-zinc-600 dark:text-zinc-300 font-medium">Sprint completion</span>
            <span className="tabular-nums text-zinc-500 dark:text-zinc-400">
              {stats.done} of {stats.total} done ({stats.progress}%)
            </span>
          </div>
          <div className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#F97316] rounded-full transition-all duration-500"
              style={{ width: `${stats.progress}%` }}
            />
          </div>
        </div>
      </section>

      {/* AI Sprint Summary */}
      {showSummary && (
        <section className="surface p-5 border-l-2 border-l-[#F97316] animate-slide-up">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-[#F97316]" />
              <h2 className="font-display text-sm font-medium text-[#0C0C0E] dark:text-white">
                Sprint summary
              </h2>
              <span className="text-xs text-zinc-400">Gemini AI</span>
            </div>
            <button
              type="button"
              onClick={() => setShowSummary(false)}
              className="p-1 rounded text-zinc-400 hover:text-[#0C0C0E] dark:hover:text-white"
              aria-label="Close summary"
            >
              <X size={14} />
            </button>
          </div>
          {summaryLoading ? (
            <div className="flex items-center gap-2 text-zinc-500 py-3 text-[13.5px]">
              <Loader2 size={14} className="animate-spin text-[#F97316]" />
              <span>Analyzing sprint issues...</span>
            </div>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none text-zinc-700 dark:text-zinc-300 leading-relaxed">
              <ReactMarkdown>{sprintSummary}</ReactMarkdown>
            </div>
          )}
        </section>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="surface p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display text-[15px] font-medium text-[#0C0C0E] dark:text-white">
              Status distribution
            </h2>
            <span className="text-xs text-zinc-400 tabular-nums">{stats.total} issues</span>
          </div>

          {statusData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-zinc-400 text-[13px]">
              Create an issue on the board to see status counts.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <ResponsiveContainer width="55%" height={190}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={2}
                    dataKey="value"
                    stroke="none"
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.key} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v, n) => [v, n]}
                    contentStyle={{
                      borderRadius: '6px',
                      border: '1px solid #E4E4E7',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className="flex-1 w-full space-y-2.5">
                {statusData.map((d) => (
                  <div key={d.key} className="flex items-center justify-between text-[13px]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.fill }} />
                      <span className="text-zinc-600 dark:text-zinc-300">{d.name}</span>
                    </div>
                    <span className="font-medium tabular-nums text-[#0C0C0E] dark:text-white">
                      {d.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="surface p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display text-[15px] font-medium text-[#0C0C0E] dark:text-white">
              Priority breakdown
            </h2>
            <span className="text-xs text-zinc-400">Open and done</span>
          </div>

          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={priorityData} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(113,113,122,0.18)" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#71717A' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#71717A' }} axisLine={false} tickLine={false} allowDecimals={false} width={28} />
              <Tooltip
                cursor={{ fill: 'rgba(113,113,122,0.08)' }}
                contentStyle={{
                  borderRadius: '6px',
                  border: '1px solid #E4E4E7',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {priorityData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>

      {/* Activity ledger */}
      <section className="surface overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E4E7] dark:border-[#26262B]">
          <h2 className="font-display text-[15px] font-medium text-[#0C0C0E] dark:text-white">
            Recent activity
          </h2>
        </div>

        {activities.length === 0 ? (
          <p className="text-[13px] text-zinc-400 px-5 py-8 text-center">
            No activity recorded yet. Moves, comments, and new issues appear here.
          </p>
        ) : (
          <div className="divide-y divide-[#E4E4E7] dark:divide-[#26262B]">
            {activities.map((act) => (
              <div key={act._id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={act.user?.name} color={act.user?.avatarColor} size="sm" />
                <p className="flex-1 min-w-0 text-[13.5px] text-zinc-700 dark:text-zinc-300 truncate">
                  <span className="font-medium text-[#0C0C0E] dark:text-white">{act.user?.name}</span>{' '}
                  {actionLabel(act.action, act.meta)}
                </p>
                <span className="text-xs text-zinc-400 shrink-0 tabular-nums">
                  {timeAgo(act.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
