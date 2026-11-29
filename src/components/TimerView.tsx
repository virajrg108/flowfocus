import React from 'react';
import { Play, Pause, Square, SkipForward, ChevronRight } from 'lucide-react';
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
  onStart: () => void;
  onPause: () => void;
  onStopFocus: () => void;
  onSkipBreak: () => void;
  onOpenTaskPicker: () => void;
}

export const TimerView: React.FC<TimerViewProps> = ({
  phase,
  isRunning,
  elapsedFocusSeconds,
  remainingBreakSeconds,
  totalBreakSeconds,
  showPauseButton,
  selectedTask,
  onStart,
  onPause,
  onStopFocus,
  onSkipBreak,
  onOpenTaskPicker,
}) => {
  const size = 290;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Ring progress calculation
  let dashOffset = circumference;
  if (phase === 'focus') {
    if (elapsedFocusSeconds > 0) {
      const minuteProgress = (elapsedFocusSeconds % 60) / 60;
      const ratio = minuteProgress === 0 ? 1 : minuteProgress;
      dashOffset = circumference * (1 - ratio);
    }
  } else {
    const ratio = totalBreakSeconds > 0 ? remainingBreakSeconds / totalBreakSeconds : 0;
    dashOffset = circumference * (1 - Math.max(0, Math.min(1, ratio)));
  }

  const displaySeconds = phase === 'focus' ? elapsedFocusSeconds : remainingBreakSeconds;

  return (
    <div
      className="w-full max-w-[520px] rounded-xl py-10 px-6 flex flex-col items-center justify-center border transition-colors"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-subtle)',
      }}
    >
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
            style={{
              transition: 'stroke-dashoffset 0.35s linear',
              opacity: phase === 'focus' && elapsedFocusSeconds === 0 ? 0 : 1,
            }}
          />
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
