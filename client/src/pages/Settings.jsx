import { useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useProject } from '../context/ProjectContext';
import Avatar from '../components/ui/Avatar';
import api from '../services/api';

const SettingsRow = ({ title, description, children }) => (
  <section className="grid grid-cols-1 md:grid-cols-12 gap-6 py-8 border-b border-[#E4E4E7] dark:border-[#26262B] last:border-b-0">
    <div className="md:col-span-4">
      <h2 className="font-display text-[15px] font-medium text-[#0C0C0E] dark:text-white">
        {title}
      </h2>
      <p className="text-[13px] text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
        {description}
      </p>
    </div>
    <div className="md:col-span-8">
      <div className="surface p-5 sm:p-6">{children}</div>
    </div>
  </section>
);

const Settings = () => {
  const { user, updateUser } = useAuth();
  const { activeProject, setActiveProject, fetchProjects } = useProject();
  const [profileForm, setProfileForm] = useState({ name: user?.name || '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('Developer');
  const [profileLoading, setProfileLoading] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [memberLoading, setMemberLoading] = useState(false);
  const members = activeProject?.members || [];

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      await updateUser(profileForm);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    setPwLoading(true);
    try {
      await api.put('/auth/change-password', pwForm);
      toast.success('Password updated');
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPwLoading(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!activeProject) {
      toast.error('Select a project first.');
      return;
    }
    setMemberLoading(true);
    try {
      const res = await api.post(`/projects/${activeProject._id}/members`, {
        email: memberEmail,
        role: memberRole,
      });
      setActiveProject(res.data.project);
      setMemberEmail('');
      toast.success('Member added');
      fetchProjects();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setMemberLoading(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!activeProject) return;
    try {
      await api.delete(`/projects/${activeProject._id}/members/${userId}`);
      setActiveProject({
        ...activeProject,
        members: members.filter((m) => m.user?._id !== userId),
      });
      toast.success('Member removed');
      fetchProjects();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="p-5 sm:p-8 max-w-5xl mx-auto">
      <div className="pb-6 border-b border-[#E4E4E7] dark:border-[#26262B]">
        <h1 className="font-display text-2xl sm:text-[28px] font-medium text-[#0C0C0E] dark:text-white leading-tight">
          Settings
        </h1>
        <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400 mt-1">
          Manage your account details, password, and project members.
        </p>
      </div>

      <SettingsRow
        title="Profile"
        description="Your display name and role appear on issues, comments, and the activity feed."
      >
        <div className="flex items-center gap-3.5 mb-5">
          <Avatar name={user?.name} color={user?.avatarColor} size="lg" />
          <div>
            <p className="text-[14px] font-medium text-[#0C0C0E] dark:text-white">{user?.name}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{user?.email}</p>
          </div>
          <span className="ml-auto text-xs font-medium text-zinc-600 dark:text-zinc-300 px-2.5 py-1 rounded border border-[#E4E4E7] dark:border-[#26262B]">
            {user?.role}
          </span>
        </div>

        <form onSubmit={handleProfileSave} className="space-y-4">
          <div>
            <label htmlFor="settings-name" className="label">Display name</label>
            <input
              id="settings-name"
              className="input"
              value={profileForm.name}
              onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <button type="submit" disabled={profileLoading} className="btn-primary">
            {profileLoading ? (
              <><Loader2 size={14} className="animate-spin" /> Saving...</>
            ) : (
              'Save profile'
            )}
          </button>
        </form>
      </SettingsRow>

      <SettingsRow
        title="Password"
        description="Use at least 6 characters. Changes take effect immediately on your next sign-in."
      >
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label htmlFor="settings-current-pw" className="label">Current password</label>
            <input
              id="settings-current-pw"
              className="input"
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))}
              required
            />
          </div>
          <div>
            <label htmlFor="settings-new-pw" className="label">New password</label>
            <input
              id="settings-new-pw"
              className="input"
              type="password"
              placeholder="At least 6 characters"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
              required
            />
          </div>
          <button type="submit" disabled={pwLoading} className="btn-primary">
            {pwLoading ? (
              <><Loader2 size={14} className="animate-spin" /> Updating...</>
            ) : (
              'Update password'
            )}
          </button>
        </form>
      </SettingsRow>

      {activeProject && (
        <SettingsRow
          title="Project team"
          description={`Members with access to ${activeProject.name}.`}
        >
          <div className="divide-y divide-[#E4E4E7] dark:divide-[#26262B] mb-5">
            {members.map(
              (m) =>
                m.user && (
                  <div key={m.user._id} className="flex items-center justify-between py-3 first:pt-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={m.user.name} color={m.user.avatarColor} size="sm" />
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium text-[#0C0C0E] dark:text-white truncate">
                          {m.user.name}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                          {m.user.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">{m.role}</span>
                      {m.user._id !== user?._id && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.user._id)}
                          className="p-1.5 rounded text-zinc-400 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-[#1C1C21] transition-colors"
                          aria-label={`Remove ${m.user.name}`}
                          title="Remove member"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                )
            )}
          </div>

          <form onSubmit={handleAddMember} className="pt-4 border-t border-[#E4E4E7] dark:border-[#26262B]">
            <label htmlFor="invite-email" className="label">Add member by email</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="invite-email"
                className="input flex-1"
                type="email"
                placeholder="colleague@company.com"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                required
              />
              <select
                className="select sm:w-40"
                aria-label="Member role"
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value)}
              >
                {['Admin', 'Project Manager', 'Developer'].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              <button type="submit" disabled={memberLoading} className="btn-primary shrink-0">
                {memberLoading ? <Loader2 size={14} className="animate-spin" /> : 'Add member'}
              </button>
            </div>
          </form>
        </SettingsRow>
      )}
    </div>
  );
};

export default Settings;
