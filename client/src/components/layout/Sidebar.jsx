import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Kanban,
  ListTodo,
  Settings,
  LogOut,
  Plus,
  ChevronDown,
  ChevronRight,
  Loader2,
  Folder,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useProject } from '../../context/ProjectContext';
import Avatar from '../ui/Avatar';
import OrbitLogo from '../ui/OrbitLogo';
import CreateProjectModal from '../project/CreateProjectModal';

const NAV = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/board',     icon: Kanban,          label: 'Board'     },
  { to: '/issues',    icon: ListTodo,        label: 'Issues'    },
  { to: '/settings',  icon: Settings,        label: 'Settings'  },
];

const Sidebar = ({ collapsed = false, onNavigate }) => {
  const { user, logout } = useAuth();
  const { projects, activeProject, setActiveProject, loadingProjects } = useProject();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [showCreateProject, setShowCreateProject] = useState(false);
  const navigate = useNavigate();

  const handleSelectProject = (project) => {
    setActiveProject(project);
    navigate('/board');
    onNavigate?.();
  };

  return (
    <>
      <aside
        className={`
          flex flex-col h-screen bg-white dark:bg-[#111114]
          border-r border-[#E4E4E7] dark:border-[#222227]
          transition-all duration-200 shrink-0
          ${collapsed ? 'w-[64px]' : 'w-[244px]'}
        `}
      >
        {/* Brand */}
        <div
          className={`flex items-center gap-2.5 h-[52px] border-b border-[#E4E4E7] dark:border-[#222227] shrink-0 ${
            collapsed ? 'justify-center px-0' : 'px-4'
          }`}
        >
          <OrbitLogo size={24} />
          {!collapsed && (
            <span className="font-display font-semibold text-[15px] tracking-[-0.02em] text-[#0C0C0E] dark:text-white">
              Orbit
            </span>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5" aria-label="Workspace navigation">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => onNavigate?.()}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''} ${collapsed ? 'justify-center px-0' : ''}`
              }
              title={collapsed ? label : undefined}
            >
              <Icon size={16} strokeWidth={1.8} className="shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}

          {/* Projects */}
          {!collapsed && (
            <div className="pt-5 mt-3 border-t border-[#E4E4E7] dark:border-[#222227]">
              <div className="flex items-center justify-between px-2.5 pb-1.5">
                <button
                  type="button"
                  onClick={() => setProjectsOpen((o) => !o)}
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-[#0C0C0E] dark:hover:text-zinc-200 transition-colors"
                >
                  {projectsOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  <span>Projects</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateProject(true)}
                  className="p-1 rounded text-zinc-400 hover:text-[#0C0C0E] dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#1C1C21] transition-colors"
                  aria-label="Create project"
                  title="New project"
                >
                  <Plus size={13} />
                </button>
              </div>

              {projectsOpen && (
                <div className="mt-0.5 space-y-0.5">
                  {loadingProjects ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 size={14} className="animate-spin text-zinc-400" />
                    </div>
                  ) : projects.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowCreateProject(true)}
                      className="w-full text-left px-3 py-2 rounded-md text-xs text-zinc-500 hover:text-[#0C0C0E] dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1B1B20] transition-colors"
                    >
                      Create your first project
                    </button>
                  ) : (
                    projects.map((project) => {
                      const isActive = activeProject?._id === project._id;
                      return (
                        <button
                          key={project._id}
                          type="button"
                          onClick={() => handleSelectProject(project)}
                          className={`
                            w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px]
                            transition-colors text-left
                            ${isActive
                              ? 'bg-zinc-100 dark:bg-[#1C1C21] text-[#0C0C0E] dark:text-white font-medium'
                              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1B1B20] hover:text-[#0C0C0E] dark:hover:text-zinc-200'
                            }
                          `}
                        >
                          <span className="shrink-0 flex items-center justify-center w-4 h-4">
                            {project.icon ? (
                              <span className="text-sm leading-none">{project.icon}</span>
                            ) : (
                              <Folder size={14} className="text-zinc-400" />
                            )}
                          </span>
                          <span className="truncate flex-1">{project.name}</span>
                          <span className="text-[11px] text-zinc-400 tabular-nums">{project.key}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}
        </nav>

        {/* Account footer */}
        <div className="p-2.5 border-t border-[#E4E4E7] dark:border-[#222227]">
          <div className={`flex items-center gap-2.5 px-1.5 py-1 ${collapsed ? 'justify-center px-0' : ''}`}>
            <Avatar name={user?.name} color={user?.avatarColor} size="sm" />
            {!collapsed && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-[#0C0C0E] dark:text-white truncate">
                    {user?.name}
                  </p>
                  <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400 truncate">
                    {user?.role}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="p-1.5 rounded-md text-zinc-400 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-[#1C1C21] transition-colors"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut size={15} />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      <CreateProjectModal isOpen={showCreateProject} onClose={() => setShowCreateProject(false)} />
    </>
  );
};

export default Sidebar;
