import { useState, useEffect } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import { useProject } from '../../context/ProjectContext';
import { aiService } from '../../services/aiService';
import { PRIORITY, ISSUE_TYPE, COLUMNS } from '../../utils/constants';
import api from '../../services/api';

const CreateIssueModal = ({ defaultStatus = 'backlog', onClose }) => {
  const { createIssue, activeProject } = useProject();
  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'task',
    priority: 'medium',
    status: defaultStatus,
    assignee: '',
    labels: '',
    dueDate: '',
    acceptanceCriteria: [],
  });
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [usedAi, setUsedAi] = useState(false);

  useEffect(() => {
    if (!activeProject?._id) return;
    api.get(`/projects/${activeProject._id}`)
      .then((r) => setMembers(r.data.project?.members?.map((m) => m.user).filter(Boolean) || []))
      .catch(() => {});
  }, [activeProject]);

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
        acceptanceCriteria: d.acceptanceCriteria || [],
      }));
      setUsedAi(true);
      toast.success('Details drafted with AI');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Title is required.');
      return;
    }
    setLoading(true);
    try {
      await createIssue({
        ...form,
        labels: form.labels.split(',').map((l) => l.trim()).filter(Boolean),
        assignee: form.assignee || undefined,
        aiGenerated: usedAi,
      });
      toast.success('Issue created');
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Create issue" size="lg">
      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <div>
          <label htmlFor="issue-title" className="label">Title</label>
          <div className="flex gap-2">
            <input
              id="issue-title"
              className="input flex-1"
              placeholder="What needs to be done?"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              required
            />
            <button
              type="button"
              onClick={handleAIGenerate}
              disabled={aiLoading}
              className="btn-secondary shrink-0"
              title="Draft description, priority, and criteria with Gemini AI"
            >
              {aiLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} className="text-[#F97316]" />}
              Draft with AI
            </button>
          </div>
        </div>

        {form.acceptanceCriteria.length > 0 && (
          <div className="p-3.5 rounded-lg border border-[#E4E4E7] dark:border-[#26262B] bg-zinc-50/70 dark:bg-[#111114]">
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Acceptance criteria
            </p>
            <ul className="space-y-1">
              {form.acceptanceCriteria.map((c, i) => (
                <li key={i} className="text-xs text-zinc-600 dark:text-zinc-400">
                  {c}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="issue-type" className="label">Type</label>
            <select
              id="issue-type"
              className="select"
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
            >
              {Object.entries(ISSUE_TYPE).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="issue-priority" className="label">Priority</label>
            <select
              id="issue-priority"
              className="select"
              value={form.priority}
              onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
            >
              {Object.entries(PRIORITY).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="issue-status" className="label">Status</label>
            <select
              id="issue-status"
              className="select"
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            >
              {COLUMNS.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="issue-desc" className="label">Description</label>
          <textarea
            id="issue-desc"
            className="textarea"
            rows={4}
            placeholder="Describe context, goals, and expected behavior"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="issue-assignee" className="label">Assignee</label>
            <select
              id="issue-assignee"
              className="select"
              value={form.assignee}
              onChange={(e) => setForm((f) => ({ ...f, assignee: e.target.value }))}
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m._id} value={m._id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="issue-due" className="label">Due date</label>
            <input
              id="issue-due"
              type="date"
              className="input"
              value={form.dueDate}
              onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
            />
          </div>
        </div>

        <div>
          <label htmlFor="issue-labels" className="label">Labels</label>
          <input
            id="issue-labels"
            className="input"
            placeholder="Comma-separated, e.g. backend, auth"
            value={form.labels}
            onChange={(e) => setForm((f) => ({ ...f, labels: e.target.value }))}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7] dark:border-[#26262B]">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? <><Loader2 size={14} className="animate-spin" /> Creating...</> : 'Create issue'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateIssueModal;
