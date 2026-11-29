import React, { useState } from 'react';
import type { ThemeMode, UserSettings } from '../types';

interface SettingsViewProps {
  settings: UserSettings;
  userEmail: string | null;
  onUpdateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onClearGuestData: () => void;
}

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, label }) => (
  <label className="flex items-center gap-3.5 cursor-pointer select-none">
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer relative shrink-0"
      style={{
        backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-surface)',
      }}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
    <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
      {label}
    </span>
  </label>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  userEmail,
  onUpdateSettings,
  onDeleteAccount,
  onClearGuestData,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      if (userEmail) {
        await onDeleteAccount();
      } else {
        onClearGuestData();
      }
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full max-w-[460px] mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold mb-8">Settings</h1>

      {/* Options */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold mb-4">Options</h2>

        <div className="mb-5">
          <label
            htmlFor="break-ratio"
            className="block text-sm font-medium mb-2"
            style={{ color: 'var(--text-secondary)' }}
          >
            Break Ratio
          </label>
          <input
            id="break-ratio"
            type="number"
            min={1}
            max={60}
            value={settings.breakRatio}
            onChange={(e) => {
              const val = Math.max(1, Math.min(60, Number(e.target.value) || 1));
              onUpdateSettings({ breakRatio: val });
            }}
            className="w-full px-3.5 py-2.5 rounded-lg text-sm outline-none border transition-colors focus:border-[var(--accent-soft)]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          />
          <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
            Your break time will be your focus time divided by this number.
          </p>
        </div>

        <div className="space-y-4">
          <ToggleSwitch
            checked={settings.showPauseButton}
            onChange={(val) => onUpdateSettings({ showPauseButton: val })}
            label="Show pause button"
          />

          <ToggleSwitch
            checked={settings.autoStartBreak}
            onChange={(val) => onUpdateSettings({ autoStartBreak: val })}
            label="Auto start break session"
          />

          <ToggleSwitch
            checked={settings.theme === 'light'}
            onChange={(isLight) =>
              onUpdateSettings({ theme: (isLight ? 'light' : 'dark') as ThemeMode })
            }
            label="Light theme"
          />
        </div>
      </section>

      {/* Delete Account / Data */}
      <section>
        <h2 className="text-lg font-semibold mb-2">
          {userEmail ? 'Delete account' : 'Reset local data'}
        </h2>
        <p className="text-xs leading-relaxed mb-4" style={{ color: 'var(--text-muted)' }}>
          {userEmail
            ? 'This will permanently delete your account and all of its data. You will not be able to reactivate this account.'
            : 'This will clear your locally saved guest tasks, focus history, and preferences from this browser.'}
        </p>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="px-4 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer hover:bg-[var(--danger-hover)]"
            style={{
              borderColor: 'var(--danger)',
              color: 'var(--danger)',
            }}
          >
            {userEmail ? 'Delete my account' : 'Clear local data'}
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: 'var(--danger)' }}
            >
              {deleting ? 'Deleting...' : 'Confirm delete'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
