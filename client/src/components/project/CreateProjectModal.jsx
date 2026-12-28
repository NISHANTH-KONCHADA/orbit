import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import { useProject } from '../../context/ProjectContext';

const ICONS = ['🚀', '🔥', '💡', '⚡', '🎯', '🌟', '📊', '🔧', '🎨', '🛡️'];
const COLORS = ['#F97316', '#0C0C0E', '#3B82F6', '#10B981', '#8B5CF6', '#D97706', '#DC2626'];

const CreateProjectModal = ({ isOpen, onClose }) => {
  const { createProject } = useProject();
  const [form, setForm] = useState({ name: '', description: '', key: '', icon: '🚀', color: '#F97316' });
  const [loading, setLoading] = useState(false);

  const handleNameChange = (e) => {
    const name = e.target.value;
    const key = name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    setForm((f) => ({ ...f, name, key }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.key.trim()) {
      toast.error('Enter a project name and key.');
      return;
    }
    setLoading(true);
    try {
      await createProject(form);
      onClose();
      setForm({ name: '', description: '', key: '', icon: '🚀', color: '#F97316' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create project" size="md">
      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div
            className="w-12 h-12 rounded-lg flex items-center justify-center text-xl shrink-0 border border-[#E4E4E7] dark:border-[#26262B]"
            style={{ backgroundColor: form.color + '1A' }}
          >
            {form.icon}
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex gap-1 flex-wrap">
              {ICONS.map((ic) => (
                <button
                  type="button"
                  key={ic}
                  onClick={() => setForm((f) => ({ ...f, icon: ic }))}
                  className={`text-base p-1 rounded transition-colors ${
                    form.icon === ic
                      ? 'bg-zinc-200 dark:bg-zinc-700'
                      : 'hover:bg-zinc-100 dark:hover:bg-[#1E1E24]'
                  }`}
                >
                  {ic}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setForm((f) => ({ ...f, color: c }))}
                  aria-label={`Pick color ${c}`}
                  className={`w-5 h-5 rounded-full transition-transform ${
                    form.color === c ? 'ring-2 ring-offset-2 ring-zinc-400 dark:ring-offset-[#141417]' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="project-name" className="label">Project name</label>
          <input
            id="project-name"
            className="input"
            placeholder="Orbit web app"
            value={form.name}
            onChange={handleNameChange}
            required
          />
        </div>

        <div>
          <label htmlFor="project-key" className="label">Project key</label>
          <input
            id="project-key"
            className="input uppercase tabular-nums"
            placeholder="ORB"
            value={form.key}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                key: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6),
              }))
            }
            required
            maxLength={6}
          />
          <p className="text-xs text-zinc-500 mt-1">
            Issues are numbered as {form.key || 'KEY'}-1, {form.key || 'KEY'}-2, and so on.
          </p>
        </div>

        <div>
          <label htmlFor="project-desc" className="label">Description</label>
          <textarea
            id="project-desc"
            className="textarea"
            rows={3}
            placeholder="Optional summary of what this project covers"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7] dark:border-[#26262B]">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? <><Loader2 size={14} className="animate-spin" /> Creating...</> : 'Create project'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateProjectModal;
