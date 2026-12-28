import { useState, useEffect } from 'react';
import {
  Loader2,
  Trash2,
  Edit3,
  Save,
  X,
  MessageSquare,
  Calendar,
  User,
  Tag,
  Clock,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import Modal from '../ui/Modal';
import { useProject } from '../../context/ProjectContext';
import { useAuth } from '../../context/AuthContext';
import { PriorityBadge, TypeBadge, StatusBadge } from '../ui/Badge';
import Avatar from '../ui/Avatar';
import { aiService } from '../../services/aiService';
import api from '../../services/api';
import { PRIORITY, ISSUE_TYPE, COLUMNS } from '../../utils/constants';
import { timeAgo, formatDate } from '../../utils/helpers';

const toDateInput = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

const IssueModal = ({ issue: initialIssue, onClose, onUpdated }) => {
  const { updateIssue, deleteIssue, activeProject } = useProject();
  const { user } = useAuth();

  const [issue, setIssue] = useState(initialIssue);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    title: initialIssue.title,
    description: initialIssue.description || '',
    type: initialIssue.type,
    priority: initialIssue.priority,
    status: initialIssue.status,
    assignee: initialIssue.assignee?._id || '',
    dueDate: toDateInput(initialIssue.dueDate),
    labels: initialIssue.labels?.join(', ') || '',
  });
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [commenting, setCommenting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [members, setMembers] = useState([]);

  useEffect(() => {
    if (!activeProject?._id) return;
    api.get(`/projects/${activeProject._id}`)
      .then((r) => setMembers(r.data.project?.members?.map((m) => m.user).filter(Boolean) || []))
      .catch(() => {});
  }, [activeProject]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateIssue(issue._id, {
        ...form,
        assignee: form.assignee || null,
        dueDate: form.dueDate || null,
        labels: form.labels.split(',').map((l) => l.trim()).filter(Boolean),
      });
      setIssue(updated);
      onUpdated?.(updated);
      setEditing(false);
      toast.success('Issue updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this issue? This action cannot be undone.')) return;
    setDeleting(true);
    try {
      await deleteIssue(issue._id);
      onClose();
    } catch (err) {
      toast.error(err.message);
      setDeleting(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setCommenting(true);
    try {
      const res = await api.post(`/issues/${issue._id}/comments`, { text: comment });
      setIssue((prev) => ({ ...prev, comments: res.data.comments }));
      setComment('');
      toast.success('Comment posted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCommenting(false);
    }
  };

  const handleAIGenerate = async () => {
    if (!form.title.trim()) {
      toast.error('Enter a title before drafting with AI.');
      return;
    }
    setAiLoading(true);
    try {
      const res = await aiService.generateTask(form.title, activeProject?._id);
      const d = res.data;
      setForm((f) => ({
        ...f,
        description: d.description || f.description,
        priority: d.suggestedPriority || f.priority,
        labels: d.suggestedLabels?.join(', ') || f.labels,
      }));
      toast.success('Details drafted with AI');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} size="xl">
      <div className="flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-[#E4E4E7] dark:divide-[#26262B] max-h-[85vh]">
        {/* Left: issue content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-400 tabular-nums">{issue.issueId}</span>
            <TypeBadge type={issue.type} />
            {issue.aiGenerated && (
              <span className="inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                <Sparkles size={12} className="text-[#F97316]" />
                AI drafted
              </span>
            )}
          </div>

          {editing ? (
            <input
              className="input font-display text-lg font-medium"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          ) : (
            <h2 className="font-display text-xl font-medium text-[#0C0C0E] dark:text-white leading-snug">
              {issue.title}
            </h2>
          )}

          {editing && (
            <button
              type="button"
              onClick={handleAIGenerate}
              disabled={aiLoading}
              className="btn-secondary btn-sm"
            >
              {aiLoading ? (
                <><Loader2 size={13} className="animate-spin" /> Drafting...</>
              ) : (
                <><Sparkles size={13} className="text-[#F97316]" /> Draft with AI</>
              )}
            </button>
          )}

          {/* Description */}
          <div>
            <label className="label">Description</label>
            {editing ? (
              <textarea
                className="textarea"
                rows={5}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Describe context, goals, and expected behavior"
              />
            ) : (
              <div className="prose prose-sm dark:prose-invert max-w-none text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#242429] rounded-lg p-3.5 min-h-[64px]">
                {issue.description ? (
                  <ReactMarkdown>{issue.description}</ReactMarkdown>
                ) : (
                  <span className="text-zinc-400 text-[13px]">No description added yet.</span>
                )}
              </div>
            )}
          </div>

          {/* Acceptance criteria */}
          {issue.acceptanceCriteria?.length > 0 && (
            <div>
              <label className="label">Acceptance criteria</label>
              <ul className="space-y-1.5 border border-[#E4E4E7] dark:border-[#242429] rounded-lg p-3.5 bg-zinc-50/50 dark:bg-[#111114]">
                {issue.acceptanceCriteria.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 text-[13px] text-zinc-700 dark:text-zinc-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Comments */}
          <div>
            <label className="label flex items-center gap-1.5">
              <MessageSquare size={13} className="text-zinc-400" />
              Comments ({issue.comments?.length || 0})
            </label>

            <div className="space-y-3 mb-4">
              {(issue.comments || []).map((c) => (
                <div key={c._id} className="flex gap-2.5">
                  <Avatar name={c.user?.name} color={c.user?.avatarColor} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-0.5">
                      <span className="text-[13px] font-medium text-[#0C0C0E] dark:text-white">
                        {c.user?.name}
                      </span>
                      <span className="text-[11px] text-zinc-400 tabular-nums">
                        {timeAgo(c.createdAt)}
                      </span>
                    </div>
                    <p className="text-[13px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      {c.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleComment} className="flex items-center gap-2.5">
              <Avatar name={user?.name} color={user?.avatarColor} size="sm" />
              <input
                className="input flex-1"
                placeholder="Write a comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <button type="submit" disabled={commenting || !comment.trim()} className="btn-primary btn-sm px-3.5">
                {commenting ? <Loader2 size={13} className="animate-spin" /> : 'Post'}
              </button>
            </form>
          </div>
        </div>

        {/* Right: metadata */}
        <div className="w-full lg:w-64 p-5 space-y-4 shrink-0 overflow-y-auto bg-zinc-50/50 dark:bg-[#111114]">
          <div className="flex gap-2">
            {editing ? (
              <>
                <button type="button" onClick={handleSave} disabled={saving} className="btn-primary btn-sm flex-1">
                  {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                  Save changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="btn-secondary btn-sm px-2"
                  aria-label="Cancel editing"
                >
                  <X size={13} />
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => setEditing(true)} className="btn-secondary btn-sm flex-1">
                  <Edit3 size={13} />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="btn-secondary btn-sm px-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                  aria-label="Delete issue"
                  title="Delete issue"
                >
                  {deleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                </button>
              </>
            )}
          </div>

          <div className="divider" />

          <div>
            <label className="label text-xs text-zinc-500">Status</label>
            {editing ? (
              <select
                className="select text-[13px]"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                {COLUMNS.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            ) : (
              <StatusBadge status={issue.status} />
            )}
          </div>

          <div>
            <label className="label text-xs text-zinc-500">Priority</label>
            {editing ? (
              <select
                className="select text-[13px]"
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
              >
                {Object.keys(PRIORITY).map((p) => (
                  <option key={p} value={p}>{PRIORITY[p].label}</option>
                ))}
              </select>
            ) : (
              <PriorityBadge priority={issue.priority} />
            )}
          </div>

          <div>
            <label className="label text-xs text-zinc-500">Type</label>
            {editing ? (
              <select
                className="select text-[13px]"
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              >
                {Object.keys(ISSUE_TYPE).map((t) => (
                  <option key={t} value={t}>{ISSUE_TYPE[t].label}</option>
                ))}
              </select>
            ) : (
              <TypeBadge type={issue.type} />
            )}
          </div>

          <div>
            <label className="label text-xs text-zinc-500 flex items-center gap-1">
              <User size={11} />
              Assignee
            </label>
            {editing ? (
              <select
                className="select text-[13px]"
                value={form.assignee}
                onChange={(e) => setForm((f) => ({ ...f, assignee: e.target.value }))}
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id}>{m.name}</option>
                ))}
              </select>
            ) : issue.assignee ? (
              <div className="flex items-center gap-2">
                <Avatar name={issue.assignee.name} color={issue.assignee.avatarColor} size="xs" />
                <span className="text-[13px] text-zinc-700 dark:text-zinc-300">
                  {issue.assignee.name}
                </span>
              </div>
            ) : (
              <span className="text-[13px] text-zinc-400">Unassigned</span>
            )}
          </div>

          <div>
            <label className="label text-xs text-zinc-500">Reporter</label>
            <div className="flex items-center gap-2">
              <Avatar name={issue.reporter?.name} color={issue.reporter?.avatarColor} size="xs" />
              <span className="text-[13px] text-zinc-700 dark:text-zinc-300">
                {issue.reporter?.name || 'Unknown'}
              </span>
            </div>
          </div>

          <div>
            <label className="label text-xs text-zinc-500 flex items-center gap-1">
              <Calendar size={11} />
              Due date
            </label>
            {editing ? (
              <input
                type="date"
                className="input text-[13px]"
                value={form.dueDate}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
              />
            ) : (
              <span className="text-[13px] text-zinc-700 dark:text-zinc-300 tabular-nums">
                {issue.dueDate ? formatDate(issue.dueDate) : 'Not set'}
              </span>
            )}
          </div>

          <div>
            <label className="label text-xs text-zinc-500 flex items-center gap-1">
              <Tag size={11} />
              Labels
            </label>
            {editing ? (
              <input
                className="input text-[13px]"
                placeholder="backend, auth"
                value={form.labels}
                onChange={(e) => setForm((f) => ({ ...f, labels: e.target.value }))}
              />
            ) : issue.labels?.length ? (
              <div className="flex flex-wrap gap-1.5">
                {issue.labels.map((l) => (
                  <span
                    key={l}
                    className="text-[11px] px-2 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                  >
                    {l}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-[13px] text-zinc-400">None</span>
            )}
          </div>

          <div className="divider" />

          <div className="space-y-1.5 text-xs text-zinc-400">
            <div className="flex items-center gap-1.5 tabular-nums">
              <Clock size={11} />
              <span>Created {timeAgo(issue.createdAt)}</span>
            </div>
            <div className="flex items-center gap-1.5 tabular-nums">
              <Clock size={11} />
              <span>Updated {timeAgo(issue.updatedAt)}</span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default IssueModal;
