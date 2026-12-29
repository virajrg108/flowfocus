import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { deleteUser, onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './lib/firebase';
import {
  createSession,
  createTask,
  deleteAllUserData,
  deleteTaskById,
  loadSessions,
  loadSettings,
  loadTasks,
  saveSettings,
  toggleTaskComplete,
} from './lib/storage';
import {
  DEFAULT_SETTINGS,
  type FlowTask,
  type FocusSession,
  type HomeSubTab,
  type NavTab,
  type UserSettings,
} from './types';
import { formatTimerDisplay } from './utils/time';
import {
  playBreakEndChime,
  requestNotificationPermission,
  sendBreakFinishedNotification,
} from './utils/sound';
import { Sidebar } from './components/Sidebar';
import { TimerView, type TimerPhase } from './components/TimerView';
import { TasksView } from './components/TasksView';
import { TaskPickerModal } from './components/TaskPickerModal';
import { StatisticsView } from './components/StatisticsView';
import { SettingsView } from './components/SettingsView';
import { AuthPages } from './components/AuthPages';
import { PipTimerContent } from './components/PipTimerContent';

interface DocumentPictureInPictureAPI {
  requestWindow: (options?: { width?: number; height?: number }) => Promise<Window>;
}

function copyStylesToWindow(sourceDoc: Document, targetDoc: Document) {
  targetDoc.head.innerHTML = '';
  for (const sheet of Array.from(sourceDoc.styleSheets)) {
    try {
      const rules = Array.from(sheet.cssRules)
        .map((rule) => rule.cssText)
        .join('\n');
      const styleEl = targetDoc.createElement('style');
      styleEl.textContent = rules;
      targetDoc.head.appendChild(styleEl);
    } catch {
      if (sheet.href) {
        const link = targetDoc.createElement('link');
        link.rel = 'stylesheet';
        link.href = sheet.href;
        targetDoc.head.appendChild(link);
      }
    }
  }
}

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [showAuthScreen, setShowAuthScreen] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [homeSubTab, setHomeSubTab] = useState<HomeSubTab>('timer');

  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [tasks, setTasks] = useState<FlowTask[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [taskPickerOpen, setTaskPickerOpen] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [pipWindow, setPipWindow] = useState<Window | null>(null);

  // Timer state
  const [phase, setPhase] = useState<TimerPhase>('focus');
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedFocusSeconds, setElapsedFocusSeconds] = useState(0);
  const [totalBreakSeconds, setTotalBreakSeconds] = useState(0);
  const [remainingBreakSeconds, setRemainingBreakSeconds] = useState(0);

  // Refs for drift-free timing
  const focusStartedAtRef = useRef<number | null>(null);
  const focusBaseSecondsRef = useRef<number>(0);
  const sessionStartEpochRef = useRef<number | null>(null);
  const breakEndEpochRef = useRef<number | null>(null);

  // Listen to Firebase Auth
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load user/guest data whenever auth state changes
  useEffect(() => {
    if (!authReady) return;
    const uid = user?.uid ?? null;
    let cancelled = false;

    Promise.all([loadSettings(uid), loadTasks(uid), loadSessions(uid)])
      .then(([loadedSettings, loadedTasks, loadedSessions]) => {
        if (cancelled) return;
        setSettings(loadedSettings);
        setTasks(loadedTasks);
        setSessions(loadedSessions);
        setSyncError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Failed to load data from Firestore.';
        setSyncError(msg);
      });

    return () => {
      cancelled = true;
    };
  }, [user, authReady]);

  // Apply theme class to <html> and update mobile theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#12111d' : '#f5f5fa');
    }
    if (pipWindow && !pipWindow.closed) {
      if (settings.theme === 'dark') {
        pipWindow.document.documentElement.classList.add('dark');
      } else {
        pipWindow.document.documentElement.classList.remove('dark');
      }
    }
  }, [settings.theme, pipWindow]);

  // Monitor PiP / popup window closure and clean up on unmount
  useEffect(() => {
    if (!pipWindow) return;
    const handleClose = () => setPipWindow(null);
    pipWindow.addEventListener('pagehide', handleClose);
    const interval = window.setInterval(() => {
      if (pipWindow.closed) {
        setPipWindow(null);
      }
    }, 500);
    return () => {
      pipWindow.removeEventListener('pagehide', handleClose);
      window.clearInterval(interval);
    };
  }, [pipWindow]);

  useEffect(() => {
    return () => {
      if (pipWindow && !pipWindow.closed) {
        pipWindow.close();
      }
    };
  }, [pipWindow]);

  const handleTogglePip = async () => {
    if (pipWindow && !pipWindow.closed) {
      pipWindow.close();
      setPipWindow(null);
      return;
    }

    let win: Window | null = null;
    const docPip = (window as unknown as { documentPictureInPicture?: DocumentPictureInPictureAPI })
      .documentPictureInPicture;

    try {
      if (docPip) {
        win = await docPip.requestWindow({ width: 210, height: 105 });
      }
    } catch {
      win = null;
    }

    if (!win) {
      win = window.open(
        '',
        'flowfocus-pip',
        'popup=yes,width=210,height=105,menubar=no,toolbar=no,location=no,status=no,resizable=yes'
      );
    }

    if (!win) return;

    win.document.title = 'Flowmo Timer';
    copyStylesToWindow(document, win.document);
    win.document.body.innerHTML = '';
    win.document.body.style.margin = '0';
    win.document.body.style.overflow = 'hidden';
    if (settings.theme === 'dark') {
      win.document.documentElement.classList.add('dark');
    } else {
      win.document.documentElement.classList.remove('dark');
    }
    setPipWindow(win);
  };

  // Update browser tab title with live timer
  useEffect(() => {
    if (phase === 'focus' && (isRunning || elapsedFocusSeconds > 0)) {
      document.title = `${formatTimerDisplay(elapsedFocusSeconds)} • Focus — Flowmo`;
    } else if (phase === 'break') {
      document.title = `${formatTimerDisplay(remainingBreakSeconds)} • Break — Flowmo`;
    } else {
      document.title = 'Flowmo — Flow Focus Timer';
    }
  }, [phase, isRunning, elapsedFocusSeconds, remainingBreakSeconds]);

  // Timer tick interval
  useEffect(() => {
    if (!isRunning) return;

    const interval = window.setInterval(() => {
      const now = Date.now();
      if (phase === 'focus' && focusStartedAtRef.current !== null) {
        const elapsed =
          focusBaseSecondsRef.current + Math.floor((now - focusStartedAtRef.current) / 1000);
        setElapsedFocusSeconds(elapsed);
      } else if (phase === 'break' && breakEndEpochRef.current !== null) {
        const left = Math.max(0, Math.ceil((breakEndEpochRef.current - now) / 1000));
        setRemainingBreakSeconds(left);
        if (left <= 0) {
          setIsRunning(false);
          breakEndEpochRef.current = null;
          setPhase('focus');
          setElapsedFocusSeconds(0);
          focusBaseSecondsRef.current = 0;
          focusStartedAtRef.current = null;
          sessionStartEpochRef.current = null;
          playBreakEndChime();
          sendBreakFinishedNotification();
        }
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [isRunning, phase]);

  // Timer Actions
  const handleStart = () => {
    requestNotificationPermission();
    const now = Date.now();
    if (phase === 'focus') {
      if (sessionStartEpochRef.current === null) {
        sessionStartEpochRef.current = now;
      }
      focusStartedAtRef.current = now;
      setIsRunning(true);
    } else {
      breakEndEpochRef.current = now + remainingBreakSeconds * 1000;
      setIsRunning(true);
    }
  };

  const handlePause = () => {
    const now = Date.now();
    if (phase === 'focus' && focusStartedAtRef.current !== null) {
      const elapsed =
        focusBaseSecondsRef.current + Math.floor((now - focusStartedAtRef.current) / 1000);
      focusBaseSecondsRef.current = elapsed;
      focusStartedAtRef.current = null;
      setElapsedFocusSeconds(elapsed);
    } else if (phase === 'break' && breakEndEpochRef.current !== null) {
      const left = Math.max(0, Math.ceil((breakEndEpochRef.current - now) / 1000));
      setRemainingBreakSeconds(left);
      breakEndEpochRef.current = null;
    }
    setIsRunning(false);
  };

  const handleStopFocus = async () => {
    const now = Date.now();
    const finalFocusSeconds =
      focusStartedAtRef.current !== null
        ? focusBaseSecondsRef.current + Math.floor((now - focusStartedAtRef.current) / 1000)
        : focusBaseSecondsRef.current;

    setIsRunning(false);
    focusStartedAtRef.current = null;
    focusBaseSecondsRef.current = 0;

    const startTime = sessionStartEpochRef.current ?? now - finalFocusSeconds * 1000;
    sessionStartEpochRef.current = null;

    const calculatedBreak = Math.round(finalFocusSeconds / Math.max(1, settings.breakRatio));

    if (finalFocusSeconds > 0) {
      const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;
      const newSession: FocusSession = {
        id: crypto.randomUUID(),
        taskId: selectedTask?.id ?? null,
        taskName: selectedTask?.title ?? 'General Focus',
        startTime,
        endTime: now,
        durationSeconds: finalFocusSeconds,
        breakSeconds: calculatedBreak,
      };
      setSessions((prev) => [newSession, ...prev]);
      try {
        await createSession(user?.uid ?? null, newSession);
        setSyncError(null);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to save focus session.';
        setSyncError(msg);
      }
    }

    setElapsedFocusSeconds(0);

    if (calculatedBreak >= 1) {
      setPhase('break');
      setTotalBreakSeconds(calculatedBreak);
      setRemainingBreakSeconds(calculatedBreak);
      if (settings.autoStartBreak) {
        breakEndEpochRef.current = Date.now() + calculatedBreak * 1000;
        setIsRunning(true);
      } else {
        breakEndEpochRef.current = null;
      }
    } else {
      setPhase('focus');
    }
  };

  const handleSkipBreak = () => {
    setIsRunning(false);
    breakEndEpochRef.current = null;
    setPhase('focus');
    setTotalBreakSeconds(0);
    setRemainingBreakSeconds(0);
    setElapsedFocusSeconds(0);
    focusBaseSecondsRef.current = 0;
  };

  // Tasks Actions
  const handleAddTask = async (title: string) => {
    const newTask: FlowTask = {
      id: crypto.randomUUID(),
      title,
      completed: false,
      createdAt: Date.now(),
    };
    setTasks((prev) => [newTask, ...prev]);
    await createTask(user?.uid ?? null, newTask);
  };

  const handleToggleTask = async (taskId: string, completed: boolean) => {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, completed } : t)));
    await toggleTaskComplete(user?.uid ?? null, taskId, completed);
  };

  const handleDeleteTask = async (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (selectedTaskId === taskId) setSelectedTaskId(null);
    await deleteTaskById(user?.uid ?? null, taskId);
  };

  // Settings Actions
  const handleUpdateSettings = async (patch: Partial<UserSettings>) => {
    const updated = { ...settings, ...patch };
    setSettings(updated);
    await saveSettings(user?.uid ?? null, updated);
  };

  const handleSignOut = async () => {
    if (auth) {
      await signOut(auth);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    await deleteAllUserData(user.uid);
    await deleteUser(user);
    setTasks([]);
    setSessions([]);
    setSettings(DEFAULT_SETTINGS);
    setActiveTab('home');
  };

  const handleClearGuestData = () => {
    localStorage.removeItem('flowmo_guest_tasks');
    localStorage.removeItem('flowmo_guest_sessions');
    localStorage.removeItem('flowmo_guest_settings');
    setTasks([]);
    setSessions([]);
    setSettings(DEFAULT_SETTINGS);
  };

  if (showAuthScreen) {
    return (
      <AuthPages
        onClose={() => setShowAuthScreen(false)}
        onSuccess={() => setShowAuthScreen(false)}
      />
    );
  }

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-primary)' }}>
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={settings.theme}
        onToggleTheme={() =>
          handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
        }
        userEmail={user?.email ?? null}
        onOpenAuth={() => setShowAuthScreen(true)}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {syncError && (
          <div
            className="mx-auto mt-3 px-4 py-2 rounded-lg text-xs border flex items-center gap-3 max-w-[560px]"
            style={{
              backgroundColor: 'var(--danger-hover)',
              borderColor: 'var(--danger)',
              color: 'var(--danger)',
            }}
          >
            <span className="flex-1">
              Sync error: {syncError} (Check your Firestore security rules or ad blocker.)
            </span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
        {activeTab === 'home' && (
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
            {/* Guest Sign-In Banner */}
            {!user && (
              <p className="text-sm mb-5 text-center" style={{ color: 'var(--text-primary)' }}>
                <button
                  type="button"
                  onClick={() => setShowAuthScreen(true)}
                  className="underline underline-offset-4 cursor-pointer hover:opacity-80"
                >
                  Sign in
                </button>{' '}
                to save focus history and tasks.
              </p>
            )}

            {/* Segmented Timer | Tasks Switcher */}
            <div
              className="w-full max-w-[520px] p-1 rounded-xl grid grid-cols-2 mb-4 border"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => setHomeSubTab('timer')}
                className="py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: homeSubTab === 'timer' ? 'var(--bg-surface)' : 'transparent',
                  color: homeSubTab === 'timer' ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                Timer
              </button>
              <button
                type="button"
                onClick={() => setHomeSubTab('tasks')}
                className="py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: homeSubTab === 'tasks' ? 'var(--bg-surface)' : 'transparent',
                  color: homeSubTab === 'tasks' ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                Tasks
              </button>
            </div>

            {homeSubTab === 'timer' ? (
              <TimerView
                phase={phase}
                isRunning={isRunning}
                elapsedFocusSeconds={elapsedFocusSeconds}
                remainingBreakSeconds={remainingBreakSeconds}
                totalBreakSeconds={totalBreakSeconds}
                showPauseButton={settings.showPauseButton}
                selectedTask={selectedTask}
                isPipOpen={Boolean(pipWindow && !pipWindow.closed)}
                onStart={handleStart}
                onPause={handlePause}
                onStopFocus={handleStopFocus}
                onSkipBreak={handleSkipBreak}
                onOpenTaskPicker={() => setTaskPickerOpen(true)}
                onTogglePip={handleTogglePip}
              />
            ) : (
              <TasksView
                tasks={tasks}
                selectedTaskId={selectedTaskId}
                onAddTask={handleAddTask}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                onSelectForFocus={(id) => {
                  setSelectedTaskId(id);
                  setHomeSubTab('timer');
                }}
              />
            )}
          </div>
        )}

        {activeTab === 'statistics' && <StatisticsView sessions={sessions} />}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            userEmail={user?.email ?? null}
            onUpdateSettings={handleUpdateSettings}
            onDeleteAccount={handleDeleteAccount}
            onClearGuestData={handleClearGuestData}
          />
        )}
      </main>

      {taskPickerOpen && (
        <TaskPickerModal
          tasks={tasks}
          selectedTaskId={selectedTaskId}
          onSelectTask={setSelectedTaskId}
          onAddTask={handleAddTask}
          onClose={() => setTaskPickerOpen(false)}
        />
      )}

      {pipWindow &&
        !pipWindow.closed &&
        createPortal(
          <PipTimerContent
            phase={phase}
            isRunning={isRunning}
            elapsedFocusSeconds={elapsedFocusSeconds}
            remainingBreakSeconds={remainingBreakSeconds}
            totalBreakSeconds={totalBreakSeconds}
            showPauseButton={settings.showPauseButton}
            selectedTask={selectedTask}
            onStart={handleStart}
            onPause={handlePause}
            onStopFocus={handleStopFocus}
            onSkipBreak={handleSkipBreak}
            onClose={() => {
              if (!pipWindow.closed) pipWindow.close();
              setPipWindow(null);
            }}
          />,
          pipWindow.document.body
        )}
    </div>
  );
}

export default App;
