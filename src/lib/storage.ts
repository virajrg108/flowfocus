import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import {
  DEFAULT_SETTINGS,
  type FlowTask,
  type FocusSession,
  type UserSettings,
} from '../types';

const LOCAL_KEYS = {
  tasks: 'flowmo_guest_tasks',
  sessions: 'flowmo_guest_sessions',
  settings: 'flowmo_guest_settings',
};

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function canUseFirestore(uid: string | null): uid is string {
  return Boolean(uid && isFirebaseConfigured && db);
}

// ---------- Settings ----------

export async function loadSettings(uid: string | null): Promise<UserSettings> {
  if (!canUseFirestore(uid) || !db) {
    return { ...DEFAULT_SETTINGS, ...readLocal<Partial<UserSettings>>(LOCAL_KEYS.settings, {}) };
  }
  const snap = await getDoc(doc(db, 'users', uid, 'meta', 'settings'));
  if (!snap.exists()) {
    return DEFAULT_SETTINGS;
  }
  return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<UserSettings>) };
}

export async function saveSettings(uid: string | null, settings: UserSettings): Promise<void> {
  if (!canUseFirestore(uid) || !db) {
    writeLocal(LOCAL_KEYS.settings, settings);
    return;
  }
  await setDoc(doc(db, 'users', uid, 'meta', 'settings'), settings, { merge: true });
}

// ---------- Tasks ----------

export async function loadTasks(uid: string | null): Promise<FlowTask[]> {
  if (!canUseFirestore(uid) || !db) {
    return readLocal<FlowTask[]>(LOCAL_KEYS.tasks, []);
  }
  const q = query(collection(db, 'users', uid, 'tasks'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as Omit<FlowTask, 'id'>), id: d.id }));
}

export async function createTask(uid: string | null, task: FlowTask): Promise<void> {
  if (!canUseFirestore(uid) || !db) {
    const tasks = readLocal<FlowTask[]>(LOCAL_KEYS.tasks, []);
    writeLocal(LOCAL_KEYS.tasks, [task, ...tasks]);
    return;
  }
  await setDoc(doc(db, 'users', uid, 'tasks', task.id), {
    title: task.title,
    completed: task.completed,
    createdAt: task.createdAt,
  });
}

export async function toggleTaskComplete(
  uid: string | null,
  taskId: string,
  completed: boolean
): Promise<void> {
  if (!canUseFirestore(uid) || !db) {
    const tasks = readLocal<FlowTask[]>(LOCAL_KEYS.tasks, []);
    writeLocal(
      LOCAL_KEYS.tasks,
      tasks.map((t) => (t.id === taskId ? { ...t, completed } : t))
    );
    return;
  }
  await updateDoc(doc(db, 'users', uid, 'tasks', taskId), { completed });
}

export async function deleteTaskById(uid: string | null, taskId: string): Promise<void> {
  if (!canUseFirestore(uid) || !db) {
    const tasks = readLocal<FlowTask[]>(LOCAL_KEYS.tasks, []);
    writeLocal(
      LOCAL_KEYS.tasks,
      tasks.filter((t) => t.id !== taskId)
    );
    return;
  }
  await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
}

// ---------- Focus Sessions ----------

export async function loadSessions(uid: string | null): Promise<FocusSession[]> {
  if (!canUseFirestore(uid) || !db) {
    return readLocal<FocusSession[]>(LOCAL_KEYS.sessions, []);
  }
  const q = query(collection(db, 'users', uid, 'sessions'), orderBy('startTime', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as Omit<FocusSession, 'id'>), id: d.id }));
}

export async function createSession(uid: string | null, session: FocusSession): Promise<void> {
  if (!canUseFirestore(uid) || !db) {
    const sessions = readLocal<FocusSession[]>(LOCAL_KEYS.sessions, []);
    writeLocal(LOCAL_KEYS.sessions, [session, ...sessions]);
    return;
  }
  await setDoc(doc(db, 'users', uid, 'sessions', session.id), {
    taskId: session.taskId,
    taskName: session.taskName,
    startTime: session.startTime,
    endTime: session.endTime,
    durationSeconds: session.durationSeconds,
    breakSeconds: session.breakSeconds,
  });
}

// ---------- Account Cleanup ----------

export async function deleteAllUserData(uid: string): Promise<void> {
  if (!db) return;
  const batch = writeBatch(db);

  const tasksSnap = await getDocs(collection(db, 'users', uid, 'tasks'));
  tasksSnap.forEach((d) => batch.delete(d.ref));

  const sessionsSnap = await getDocs(collection(db, 'users', uid, 'sessions'));
  sessionsSnap.forEach((d) => batch.delete(d.ref));

  batch.delete(doc(db, 'users', uid, 'meta', 'settings'));
  await batch.commit();
}
