import React from 'react';
import { Play, Pause, Square, SkipForward, X } from 'lucide-react';
import { formatTimerDisplay } from '../utils/time';
import type { TimerPhase } from './TimerView';
import type { FlowTask } from '../types';

interface PipTimerContentProps {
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
  onClose: () => void;
}

export const PipTimerContent: React.FC<PipTimerContentProps> = ({
  phase,
  isRunning,
  elapsedFocusSeconds,
  remainingBreakSeconds,
  totalBreakSeconds,
  showPauseButton,
  onStart,
  onPause,
  onStopFocus,
  onSkipBreak,
  onClose,
}) => {
  const displaySeconds = phase === 'focus' ? elapsedFocusSeconds : remainingBreakSeconds;
  const breakProgress =
    phase === 'break' && totalBreakSeconds > 0
      ? Math.max(0, Math.min(100, (remainingBreakSeconds / totalBreakSeconds) * 100))
      : 0;

  return (
    <div
      className="h-screen w-full flex flex-col items-center justify-center relative px-3 py-2 select-none overflow-hidden gap-1.5"
      style={{
        backgroundColor: 'var(--bg-card)',
        color: 'var(--text-primary)',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* Close / Dock button */}
      <button
        type="button"
        onClick={onClose}
        title="Close pop-out window"
        aria-label="Close pop-out window"
        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-md flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface)]"
        style={{ color: 'var(--text-muted)' }}
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {/* Time */}
      <div className="text-3xl font-bold tabular-nums tracking-tight leading-none">
        {formatTimerDisplay(displaySeconds)}
      </div>

      {/* Countdown bar only during Break */}
      {phase === 'break' && (
        <div
          className="w-full max-w-[150px] h-1 rounded-full overflow-hidden"
          style={{ backgroundColor: 'var(--ring-track)' }}
        >
          <div
            className="h-full rounded-full transition-all duration-300 ease-linear"
            style={{
              width: `${breakProgress}%`,
              backgroundColor: 'var(--accent-soft)',
            }}
          />
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center justify-center gap-2">
        {phase === 'focus' ? (
          elapsedFocusSeconds === 0 && !isRunning ? (
            <button
              type="button"
              onClick={onStart}
              aria-label="Start focus timer"
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
              style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
            >
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            </button>
          ) : (
            <>
              {showPauseButton && (
                <button
                  type="button"
                  onClick={isRunning ? onPause : onStart}
                  aria-label={isRunning ? 'Pause focus timer' : 'Resume focus timer'}
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
                  style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
                >
                  {isRunning ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={onStopFocus}
                aria-label="Stop focus and start break"
                title="Stop & calculate break"
                className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
                style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
              >
                <Square className="w-3 h-3 fill-current" />
              </button>
            </>
          )
        ) : (
          <>
            <button
              type="button"
              onClick={isRunning ? onPause : onStart}
              aria-label={isRunning ? 'Pause break' : 'Start break'}
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
              style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
            >
              {isRunning ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onSkipBreak}
              aria-label="Skip break"
              title="Skip break"
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
              style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
            >
              <SkipForward className="w-3 h-3 fill-current" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
