import React from 'react';
import { Play, Pause, Square, SkipForward, ChevronRight, PictureInPicture2 } from 'lucide-react';
import { formatTimerDisplay } from '../utils/time';
import type { FlowTask } from '../types';

export type TimerPhase = 'focus' | 'break';

interface TimerViewProps {
  phase: TimerPhase;
  isRunning: boolean;
  elapsedFocusSeconds: number;
  remainingBreakSeconds: number;
  totalBreakSeconds: number;
  showPauseButton: boolean;
  selectedTask: FlowTask | null;
  isPipOpen: boolean;
  onStart: () => void;
  onPause: () => void;
  onStopFocus: () => void;
  onSkipBreak: () => void;
  onOpenTaskPicker: () => void;
  onTogglePip: () => void;
}

export const TimerView: React.FC<TimerViewProps> = ({
  phase,
  isRunning,
  elapsedFocusSeconds,
  remainingBreakSeconds,
  totalBreakSeconds,
  showPauseButton,
  selectedTask,
  isPipOpen,
  onStart,
  onPause,
  onStopFocus,
  onSkipBreak,
  onOpenTaskPicker,
  onTogglePip,
}) => {
  const size = 290;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Ring progress calculation (only shown during break countdown)
  const breakRatio =
    phase === 'break' && totalBreakSeconds > 0
      ? Math.max(0, Math.min(1, remainingBreakSeconds / totalBreakSeconds))
      : 0;
  const dashOffset = circumference * (1 - breakRatio);

  const displaySeconds = phase === 'focus' ? elapsedFocusSeconds : remainingBreakSeconds;

  return (
    <div
      className="relative w-full max-w-[520px] rounded-xl py-10 px-6 flex flex-col items-center justify-center border transition-colors"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Pop-out / PiP Toggle Button */}
      <button
        type="button"
        onClick={onTogglePip}
        title={isPipOpen ? 'Close pop-out timer' : 'Open pop-out timer'}
        aria-label={isPipOpen ? 'Close pop-out timer' : 'Open pop-out timer'}
        className="absolute top-3.5 right-3.5 w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface)]"
        style={{
          backgroundColor: isPipOpen ? 'var(--bg-surface)' : 'transparent',
          color: isPipOpen ? 'var(--accent-soft)' : 'var(--text-muted)',
        }}
      >
        <PictureInPicture2 className="w-4 h-4" />
      </button>

      {/* Circular Timer Ring */}
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--ring-track)"
            strokeWidth={strokeWidth}
          />
          {phase === 'break' && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--accent-soft)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.35s linear' }}
            />
          )}
        </svg>

        {/* Center Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8">
          <span
            className="text-base font-semibold tracking-wide mb-1"
            style={{ color: 'var(--text-primary)' }}
          >
            {phase === 'focus' ? 'Focus' : 'Break'}
          </span>

          <div
            className="text-5xl font-bold tabular-nums tracking-tight mb-2"
            style={{ color: 'var(--text-primary)' }}
          >
            {formatTimerDisplay(displaySeconds)}
          </div>

          {phase === 'focus' ? (
            <button
              type="button"
              onClick={onOpenTaskPicker}
              className="flex items-center gap-1 text-sm transition-colors cursor-pointer hover:opacity-80 max-w-[180px]"
              style={{ color: 'var(--text-muted)' }}
            >
              <span className="truncate">
                {selectedTask ? selectedTask.title : 'Select a task'}
              </span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          ) : (
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Earned rest time
            </span>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="mt-8 flex items-center justify-center gap-3">
        {phase === 'focus' ? (
          elapsedFocusSeconds === 0 && !isRunning ? (
            <button
              onClick={onStart}
              aria-label="Start focus timer"
              className="w-12 h-12 rounded-xl flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              <Play className="w-5 h-5 fill-current ml-0.5" />
            </button>
          ) : (
            <>
              {showPauseButton && (
                <button
                  onClick={isRunning ? onPause : onStart}
                  aria-label={isRunning ? 'Pause focus timer' : 'Resume focus timer'}
                  className="w-12 h-12 rounded-xl flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {isRunning ? (
                    <Pause className="w-5 h-5 fill-current" />
                  ) : (
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  )}
                </button>
              )}
              <button
                onClick={onStopFocus}
                aria-label="Stop focus and start break"
                title="Stop & calculate break"
                className="w-12 h-12 rounded-xl flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
            </>
          )
        ) : (
          <>
            <button
              onClick={isRunning ? onPause : onStart}
              aria-label={isRunning ? 'Pause break' : 'Start break'}
              className="w-12 h-12 rounded-xl flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              {isRunning ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>
            <button
              onClick={onSkipBreak}
              aria-label="Skip break"
              title="Skip break"
              className="w-12 h-12 rounded-xl flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
