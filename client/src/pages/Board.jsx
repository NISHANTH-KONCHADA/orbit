import { useState, useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { Loader2, Plus, RefreshCw } from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { useSocket } from '../hooks/useSocket';
import Column from '../components/kanban/Column';
import IssueCard from '../components/kanban/IssueCard';
import IssueModal from '../components/issue/IssueModal';
import CreateIssueModal from '../components/issue/CreateIssueModal';
import { COLUMNS } from '../utils/constants';
import { groupByStatus } from '../utils/helpers';

const Board = () => {
  const { issues, loadingIssues, activeProject, moveIssue, fetchIssues } = useProject();
  const { emitDrag } = useSocket(activeProject?._id);

  const [activeIssue, setActiveIssue] = useState(null);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [createForStatus, setCreateForStatus] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const grouped = groupByStatus(issues);

  const handleDragStart = ({ active }) => {
    const issue = issues.find((i) => i._id === active.id);
    setActiveIssue(issue || null);
  };

  const handleDragEnd = useCallback(
    ({ active, over }) => {
      setActiveIssue(null);
      if (!over) return;

      const overId = over.id;
      const issue = issues.find((i) => i._id === active.id);
      if (!issue) return;

      const targetColumn = COLUMNS.find((c) => c.id === overId)
        ? overId
        : issues.find((i) => i._id === overId)?.status;

      if (!targetColumn || targetColumn === issue.status) return;

      const targetIssues = grouped[targetColumn] || [];
      moveIssue(issue._id, targetColumn, targetIssues.length);
      emitDrag(issue._id, targetColumn);
    },
    [issues, grouped, moveIssue, emitDrag]
  );

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-6 text-center">
        <p className="font-display text-lg font-medium text-[#0C0C0E] dark:text-white">
          No project selected
        </p>
        <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400 mt-1">
          Select a project from the sidebar to open its board.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header bar */}
      <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-[#E4E4E7] dark:border-[#222227] bg-white dark:bg-[#111114] shrink-0">
        <div className="flex items-baseline gap-3 min-w-0">
          <h1 className="font-display text-lg font-medium text-[#0C0C0E] dark:text-white">
            Board
          </h1>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate tabular-nums">
            {issues.length} {issues.length === 1 ? 'issue' : 'issues'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchIssues(activeProject._id)}
            className="btn-secondary btn-sm px-2"
            title="Refresh board"
            aria-label="Refresh board"
          >
            <RefreshCw size={13} />
          </button>
          <button
            type="button"
            onClick={() => setCreateForStatus('backlog')}
            className="btn-primary btn-sm"
          >
            <Plus size={14} />
            Create issue
          </button>
        </div>
      </div>

      {/* Columns */}
      {loadingIssues ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 size={24} className="animate-spin text-[#F97316]" />
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto overflow-y-hidden">
          <div className="flex gap-4 p-5 sm:p-6 h-full min-w-max">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCorners}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              {COLUMNS.map((column) => (
                <Column
                  key={column.id}
                  column={column}
                  issues={grouped[column.id] || []}
                  onCardClick={setSelectedIssue}
                  onAddIssue={setCreateForStatus}
                />
              ))}

              <DragOverlay>
                {activeIssue && (
                  <div className="w-[272px] shadow-xl">
                    <IssueCard issue={activeIssue} />
                  </div>
                )}
              </DragOverlay>
            </DndContext>
          </div>
        </div>
      )}

      {selectedIssue && (
        <IssueModal
          issue={selectedIssue}
          onClose={() => setSelectedIssue(null)}
          onUpdated={(updated) => setSelectedIssue(updated)}
        />
      )}

      {createForStatus && (
        <CreateIssueModal
          defaultStatus={createForStatus}
          onClose={() => setCreateForStatus(null)}
        />
      )}
    </div>
  );
};

export default Board;
