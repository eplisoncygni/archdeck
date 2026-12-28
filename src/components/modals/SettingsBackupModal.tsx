import { useRef, useState } from 'react';
import { X, Download, Upload, Trash2, Moon, Sun, Cloud, RefreshCw } from 'lucide-react';
import { ACTIVE_MAX_MODULE, useArchDeck } from '../../context/ArchDeckContext';
import { ALL_TOPICS } from '../../data/content';
import { DEFAULT_SYNC_ENDPOINT } from '../../lib/cloudSync';
import { validateImportedBackup } from '../../lib/storage';
import { LEVEL_LABELS, LEVEL_ORDER, type Level } from '../../types/archdeck';

export function SettingsBackupModal() {
  const {
    state,
    focusLevel,
    setFocusLevel,
    getTopicProgress,
    settingsOpen,
    setSettingsOpen,
    updateSettings,
    setTheme,
    importFullState,
    resetAllProgress,
    syncConfig,
    syncStatus,
    syncMessage,
    connectCloudSync,
    disconnectCloudSync,
    syncNow,
  } = useArchDeck();
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [workerUrl, setWorkerUrl] = useState(syncConfig?.endpoint || DEFAULT_SYNC_ENDPOINT);
  const [showCustomUrl, setShowCustomUrl] = useState(false);
  const [syncEmail, setSyncEmail] = useState(syncConfig?.email || '');
  const [syncPin, setSyncPin] = useState(syncConfig?.pin || '');
  const [syncFormError, setSyncFormError] = useState<string | null>(null);

  if (!settingsOpen) return null;

  const activeTopics = ALL_TOPICS.filter((t) => t.moduleId <= ACTIVE_MAX_MODULE);
  const masteredAt = (lvl: Level) =>
    activeTopics.filter((t) => getTopicProgress(t.id).levelMastery[lvl].mastered).length;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `archdeck-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Backup exported cleanly.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const valid = validateImportedBackup(parsed);
      if (!valid) {
        setStatus('Invalid ArchDeck backup file.');
      } else {
        importFullState(valid);
        setStatus('Backup restored!');
      }
    } catch {
      setStatus('Could not parse JSON backup.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--backdrop)]"
      role="dialog"
      aria-modal="true"
      aria-label="Settings and Offline Backup"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        className="w-full max-w-md max-h-[88dvh] overflow-y-auto arch-scroll rounded-2xl arch-card p-5 space-y-4 anim-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--text-primary)]">Settings &amp; Offline Backup</h3>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Study Level (L0–L4) */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Study Level</div>
          <p className="text-xs text-[var(--text-muted)]">
            Feed, Deep Dive, Quiz, and Progress focus strictly on this level.
          </p>
          <div className="space-y-1.5 pt-0.5">
            {LEVEL_ORDER.map((lvl: Level) => {
              const m = LEVEL_LABELS[lvl];
              const isActive = focusLevel === lvl;
              const done = masteredAt(lvl);
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setFocusLevel(lvl)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                    isActive
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                      : 'bg-[var(--bg-subtle)] border-[var(--border)] hover:border-[var(--accent)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: m.colorVar }} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        {m.short} {isActive && <span className="text-[var(--accent-text)] ml-1">· Active</span>}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] truncate">{m.tagline}</div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold shrink-0 tabular-nums text-[var(--text-muted)]">
                    {done}/{activeTopics.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Theme */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Theme</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                state.settings.theme === 'dark'
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                  : 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--text-secondary)]'
              }`}
            >
              <Moon className="w-4 h-4" /> Dark Mode
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                state.settings.theme === 'light'
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                  : 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--text-secondary)]'
              }`}
            >
              <Sun className="w-4 h-4" /> Light Mode
            </button>
          </div>
        </div>

        {/* Interview Prep Tab Toggle */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[var(--text-primary)]">Interview Prep Tab</div>
            <div className="text-xs text-[var(--text-muted)]">
              Show FAANG Lab: Reflexes, 45m Boss Clock &amp; Napkin Math
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.settings.showInterviewTab}
            aria-label="Toggle Interview Prep Tab"
            onClick={() => updateSettings({ showInterviewTab: !state.settings.showInterviewTab })}
            className={`relative shrink-0 w-11 h-6 rounded-full border transition-colors cursor-pointer ${
              state.settings.showInterviewTab
                ? 'bg-[var(--accent)] border-[var(--accent)]'
                : 'bg-[var(--bg-subtle)] border-[var(--border)]'
            }`}
          >
            <span
              className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                state.settings.showInterviewTab ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Cloud Sync (Cloudflare Worker + KV) */}
        <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <Cloud className="w-4 h-4 text-[var(--accent-text)]" /> Cloud Sync (Phone ↔ Laptop)
            </div>
            {syncConfig && (
              <span className="text-xs font-semibold text-[var(--emerald-text)]">
                {syncStatus === 'syncing' ? 'Syncing…' : syncStatus === 'offline' ? 'Offline' : 'Connected'}
              </span>
            )}
          </div>

          {!syncConfig ? (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="email"
                  value={syncEmail}
                  onChange={(e) => setSyncEmail(e.target.value)}
                  placeholder="you@email.com"
                  className="col-span-2 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
                <input
                  type="password"
                  value={syncPin}
                  onChange={(e) => setSyncPin(e.target.value)}
                  placeholder="PIN (4+)"
                  className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              {showCustomUrl && (
                <input
                  type="url"
                  value={workerUrl}
                  onChange={(e) => setWorkerUrl(e.target.value)}
                  placeholder={DEFAULT_SYNC_ENDPOINT}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
              )}
              <button
                type="button"
                disabled={syncStatus === 'syncing'}
                onClick={() => {
                  setSyncFormError(null);
                  void connectCloudSync(workerUrl, syncEmail, syncPin).then((res) => {
                    if (!res.ok) setSyncFormError(res.message);
                  });
                }}
                className="w-full py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer transition-colors disabled:opacity-60"
              >
                {syncStatus === 'syncing' ? 'Connecting…' : 'Connect & Sync'}
              </button>
              {syncFormError && <div className="text-xs text-[var(--amber-text)]">{syncFormError}</div>}
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span>Hashed locally — raw email &amp; PIN never stored.</span>
                <button
                  type="button"
                  onClick={() => setShowCustomUrl((v) => !v)}
                  className="shrink-0 underline hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showCustomUrl ? 'Hide URL' : 'Custom server URL'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
              <div className="text-xs text-[var(--text-secondary)] truncate">
                <strong className="text-[var(--text-primary)]">{syncConfig.email}</strong>
                {syncMessage && <span className="text-[var(--text-muted)]"> · {syncMessage}</span>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={syncStatus === 'syncing'}
                  onClick={() => void syncNow()}
                  className="py-2 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5 cursor-pointer hover:border-[var(--accent)] disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} /> Sync Now
                </button>
                <button
                  type="button"
                  onClick={disconnectCloudSync}
                  className="py-2 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--rose-text)] cursor-pointer"
                >
                  Disconnect
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Offline JSON Backup */}
        <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Local IndexedDB Backup</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="py-2.5 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5 cursor-pointer hover:border-[var(--accent)]"
            >
              <Download className="w-4 h-4" /> Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="py-2.5 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5 cursor-pointer hover:border-[var(--accent)]"
            >
              <Upload className="w-4 h-4" /> Import JSON
            </button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={handleImport} />
          </div>
          {status && <div className="text-xs font-medium text-[var(--emerald-text)]">{status}</div>}
        </div>

        {/* Danger Zone */}
        <div className="pt-2 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all local progress, bookmarks, and SM-2 schedules?')) {
                resetAllProgress();
                setSettingsOpen(false);
              }
            }}
            className="w-full py-2 rounded-xl border border-[var(--rose-border)] bg-[var(--rose-soft)] text-[var(--rose-text)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Reset All Progress
          </button>
        </div>
      </div>
    </div>
  );
}
