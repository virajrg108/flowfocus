import React, { useState } from 'react';
import { ChevronDown, Plus, Trash2, Check } from 'lucide-react';
import type { FlowTask } from '../types';

interface TasksViewProps {
  tasks: FlowTask[];
  selectedTaskId: string | null;
  onAddTask: (title: string) => Promise<void>;
  onToggleTask: (taskId: string, completed: boolean) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onSelectForFocus: (taskId: string) => void;
}

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  selectedTaskId,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onSelectForFocus,
}) => {
  const [taskInput, setTaskInput] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = taskInput.trim();
    if (!trimmed) return;
    await onAddTask(trimmed);
    setTaskInput('');
  };

  return (
    <div
      className="w-full max-w-[520px] min-h-[470px] rounded-xl p-4 flex flex-col justify-between border transition-colors"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div>
        {/* Task Source Dropdown */}
        <div
          className="w-full rounded-lg px-3.5 py-2.5 flex items-center justify-between mb-3"
          style={{ backgroundColor: 'var(--bg-surface)' }}
        >
          <div>
            <div className="text-[11px] leading-tight" style={{ color: 'var(--text-muted)' }}>
              Task Source
            </div>
            <div className="text-sm font-medium mt-0.5" style={{ color: 'var(--text-primary)' }}>
              Flowmo
            </div>
          </div>
          <ChevronDown className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
        </div>

        {/* Task List */}
        <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
          {tasks.length === 0 ? (
            <div className="py-16 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No tasks yet. Add one below to track your focus.
            </div>
          ) : (
            tasks.map((task) => {
              const isSelected = selectedTaskId === task.id;
              return (
                <div
                  key={task.id}
                  className="group flex items-center justify-between py-3.5 px-2 transition-colors rounded-lg hover:bg-[var(--bg-surface)]/40"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id, !task.completed)}
                      aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                      className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      style={{
                        borderColor: task.completed ? 'var(--accent-soft)' : 'var(--text-muted)',
                        backgroundColor: task.completed ? 'var(--accent-soft)' : 'transparent',
                      }}
                    >
                      {task.completed && (
                        <Check className="w-3 h-3" style={{ color: 'var(--accent-button-text)' }} />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectForFocus(task.id)}
                      title="Focus on this task"
                      className={`text-sm text-left truncate cursor-pointer flex-1 ${
                        task.completed ? 'line-through opacity-50' : ''
                      }`}
                      style={{
                        color: isSelected ? 'var(--accent-soft)' : 'var(--text-primary)',
                      }}
                    >
                      {task.title}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label="Delete task"
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg transition-opacity cursor-pointer hover:bg-[var(--bg-surface)]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Add Task Input */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 mt-4">
        <input
          type="text"
          value={taskInput}
          onChange={(e) => setTaskInput(e.target.value)}
          placeholder="Enter task name"
          className="flex-1 px-4 py-2.5 rounded-lg text-sm outline-none placeholder:text-[var(--text-muted)]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
          }}
        />
        <button
          type="submit"
          aria-label="Add task"
          className="w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
          }}
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
