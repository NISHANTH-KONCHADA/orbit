import { Link } from 'react-router-dom';
import { Moon, Sun, Search, PanelLeftClose, PanelLeft, Menu } from 'lucide-react';
import { useProject } from '../../context/ProjectContext';

const Navbar = ({ darkMode, toggleDark, onToggleSidebar, sidebarCollapsed, onOpenMobileMenu }) => {
  const { activeProject } = useProject();

  return (
    <header className="h-[52px] bg-white dark:bg-[#111114] border-b border-[#E4E4E7] dark:border-[#222227] flex items-center justify-between px-4 sm:px-5 shrink-0 z-10">
      {/* Left: toggles + active project context */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="md:hidden btn-icon p-1.5 text-zinc-500 hover:text-[#0C0C0E] dark:hover:text-white"
          aria-label="Open menu"
        >
          <Menu size={17} />
        </button>

        <button
          type="button"
          onClick={onToggleSidebar}
          className="hidden md:inline-flex btn-icon p-1.5 text-zinc-500 hover:text-[#0C0C0E] dark:text-zinc-400 dark:hover:text-white"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? <PanelLeft size={16} /> : <PanelLeftClose size={16} />}
        </button>

        {activeProject && (
          <div className="flex items-center gap-2 min-w-0 text-[13.5px]">
            <span className="h-4 w-px bg-[#E4E4E7] dark:bg-[#26262B] hidden sm:block" />
            <span className="font-medium text-[#0C0C0E] dark:text-white truncate">
              {activeProject.name}
            </span>
            <span className="text-xs text-zinc-400 tabular-nums shrink-0">
              {activeProject.key}
            </span>
          </div>
        )}
      </div>

      {/* Right: search link, sprint name, theme switch */}
      <div className="flex items-center gap-2">
        {activeProject?.currentSprint?.name && (
          <span className="hidden lg:inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 px-2.5 py-1 rounded-md border border-[#E4E4E7] dark:border-[#26262B]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F97316]" />
            {activeProject.currentSprint.name}
          </span>
        )}

        <Link
          to="/issues"
          className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-zinc-500 dark:text-zinc-400 border border-[#E4E4E7] dark:border-[#26262B] hover:border-zinc-300 dark:hover:border-zinc-600 hover:text-[#0C0C0E] dark:hover:text-white transition-colors"
        >
          <Search size={13} />
          <span>Search issues</span>
        </Link>

        <button
          type="button"
          onClick={toggleDark}
          className="btn-icon p-1.5 text-zinc-500 hover:text-[#0C0C0E] dark:text-zinc-400 dark:hover:text-white"
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {darkMode ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
};

export default Navbar;
