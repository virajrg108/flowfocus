import React, { useState } from 'react';
import { X, Plus, Check } from 'lucide-react';
import type { FlowTask } from '../types';

interface TaskPickerModalProps {
  tasks: FlowTask[];
  selectedTaskId: string | null;
  onSelectTask: (taskId: string | null) => void;
  onAddTask: (title: string) => Promise<void>;
  onClose: () => void;
}

export const TaskPickerModal: React.FC<TaskPickerModalProps> = ({
  tasks,
  selectedTaskId,
  onSelectTask,
  onAddTask,
  onClose,
}) => {
  const [newTitle, setNewTitle] = useState('');
  const activeTasks = tasks.filter((t) => !t.completed);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    await onAddTask(trimmed);
    setNewTitle('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[400px] rounded-xl border p-5 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold">Select a task</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[var(--bg-surface)] cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5 max-h-60 overflow-y-auto mb-4">
          <button
            onClick={() => {
              onSelectTask(null);
              onClose();
            }}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer hover:bg-[var(--bg-surface)]"
            style={{
              backgroundColor: selectedTaskId === null ? 'var(--bg-surface)' : 'transparent',
            }}
          >
            <span>General Focus</span>
            {selectedTaskId === null && (
              <Check className="w-4 h-4" style={{ color: 'var(--accent-soft)' }} />
            )}
          </button>

          {activeTasks.map((task) => {
            const isSelected = selectedTaskId === task.id;
            return (
              <button
                key={task.id}
                onClick={() => {
                  onSelectTask(task.id);
                  onClose();
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer hover:bg-[var(--bg-surface)] text-left"
                style={{
                  backgroundColor: isSelected ? 'var(--bg-surface)' : 'transparent',
                }}
              >
                <span className="truncate">{task.title}</span>
                {isSelected && (
                  <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-soft)' }} />
                )}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Quick add task..."
            className="flex-1 px-3 py-2 rounded-lg text-sm outline-none"
            style={{
              backgroundColor: 'var(--bg-input)',
              color: 'var(--text-primary)',
            }}
          />
          <button
            type="submit"
            className="p-2 rounded-lg cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
            }}
            aria-label="Add task"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
