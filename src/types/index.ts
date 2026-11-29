export type ThemeMode = 'dark' | 'light';

export type NavTab = 'home' | 'statistics' | 'settings';
export type HomeSubTab = 'timer' | 'tasks';
export type AuthView = 'signin' | 'signup' | 'forgot';

export interface FlowTask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
}

export interface FocusSession {
  id: string;
  taskId: string | null;
  taskName: string; // e.g., "General Focus" or task title
  startTime: number; // epoch ms
  endTime: number;   // epoch ms
  durationSeconds: number;
  breakSeconds: number;
}

export interface UserSettings {
  breakRatio: number;
  showPauseButton: boolean;
  autoStartBreak: boolean;
  theme: ThemeMode;
}

export const DEFAULT_SETTINGS: UserSettings = {
  breakRatio: 8,
  showPauseButton: true,
  autoStartBreak: false,
  theme: 'dark',
};
