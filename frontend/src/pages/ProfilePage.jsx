import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Award, Bell, CheckCircle2, Compass, Database, KeyRound, Palette, Trophy, User } from 'lucide-react';
import { authApi, aiApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { usePreferencesStore, EFFECTS_LEVELS } from '../store/preferencesStore';
import { useUiStore } from '../store/uiStore';
import PageHeader from '../components/ui/PageHeader';
import StatisticsCard from '../components/ui/StatisticsCard';
import ThemeSwitcher from '../components/ui/ThemeSwitcher';
import { listSnapshotKeys } from '../utils/offlineCache';

export default function ProfilePage() {
  const { user, changePassword, loading: authLoading } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    effectsLevel,
    soundEnabled,
    hapticsEnabled,
    preferredTeam,
    preferredFormat,
    setEffectsLevel,
    updatePreference,
  } = usePreferencesStore();
  const setAudioUnlocked = useUiStore((s) => s.setAudioUnlocked);
  const hapticsSupported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const [predictions, setPredictions] = useState([]);
  const [viewpoints, setViewpoints] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [position, setPosition] = useState(null);
  const [offlineKeys, setOfflineKeys] = useState([]);
  const [alertsEnabled, setAlertsEnabled] = useState(
    localStorage.getItem('krikbuzz_wicket_alerts') === 'true'
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  useEffect(() => {
    if (!user) return;
    Promise.all([
      authApi.myPredictions().catch(() => []),
      aiApi.myViewpoints().catch(() => []),
      authApi.myAchievements().catch(() => []),
      authApi.myLeaderboardPosition('demo').catch(() => null),
      listSnapshotKeys(),
    ]).then(([preds, vps, achs, pos, keys]) => {
      setPredictions(preds);
      setViewpoints(vps);
      setAchievements(achs);
      setPosition(pos?.ranked ? pos.position : null);
      setOfflineKeys(keys);
    });
  }, [user]);

  const toggleAlerts = async () => {
    if (!alertsEnabled && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return;
    }
    const next = !alertsEnabled;
    setAlertsEnabled(next);
    localStorage.setItem('krikbuzz_wicket_alerts', String(next));
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#151E2B] text-[#687386]">
          <User className="h-6 w-6" />
        </div>
        <h1 className="font-display text-xl font-bold text-[#F5F7FA]">Sign in to view your profile</h1>
        <p className="text-xs text-[#98A3B3]">Access prediction history, viewpoints, achievements, and offline cache.</p>
        <Link to="/login" className="inline-block rounded-lg bg-[#B6F23A] px-5 py-2.5 text-xs font-bold text-[#080B12]">
          Log in
        </Link>
      </div>
    );
  }

  const totalPoints = predictions.reduce((s, p) => s + (p.points || 0), 0);
  const forcePwdChange = Boolean(user.mustChangePassword) || searchParams.get('forcePasswordChange') === '1';
  const isGoogleUser = user.authProvider === 'GOOGLE';

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');
    if (newPassword.length < 10) {
      setPwdError('New password must contain at least 10 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New password and confirmation do not match.');
      return;
    }
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdSuccess('Password updated securely. Your session has been refreshed.');
      if (searchParams.get('forcePasswordChange')) {
        searchParams.delete('forcePasswordChange');
        setSearchParams(searchParams, { replace: true });
      }
    } catch (err) {
      setPwdError(err.friendlyMessage || 'Could not update password.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <PageHeader
        eyebrow="Account"
        title={user.displayName || user.name}
        description={user.email}
        badge={
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-[#F5C451]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#F5C451]">
              {user.role}
            </span>
            <span className="rounded border border-[#223044] bg-[#101722] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#98A3B3]">
              {isGoogleUser ? 'GOOGLE' : 'LOCAL'}
            </span>
          </div>
        }
      />

      {forcePwdChange && !isGoogleUser && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-[#FFB84D]/50 bg-[#FFB84D]/10 p-4 text-xs text-[#FFB84D]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-bold">Initial password rotation required</p>
            <p className="mt-0.5 text-[#F5F7FA]/85">
              Please replace your bootstrap/temporary password immediately below before continuing administrative operations.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatisticsCard label="Prediction Points" value={totalPoints} icon={Trophy} accent="gold" />
        <StatisticsCard label="Demo Rank" value={position ? `#${position.rank}` : '—'} icon={Award} accent="lime" />
        <StatisticsCard label="Viewpoints Logged" value={viewpoints.length} icon={Compass} accent="mint" />
        <StatisticsCard label="Achievements" value={achievements.length} icon={Award} accent="default" />
      </div>

      {/* Security & Password Management */}
      <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-4">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#F5F7FA]">
          <KeyRound className="h-4 w-4 text-[#B6F23A]" /> Account Security &amp; Password
        </h2>
        {isGoogleUser ? (
          <p className="text-xs text-[#98A3B3]">
            This account authenticates through <strong className="text-[#F5F7FA]">Google Sign-In</strong>. Krikbuzz Live does not store a password for your Google account — manage credentials and 2-Step Verification directly in your Google Account settings.
          </p>
        ) : (
          <form onSubmit={handlePasswordChange} className="space-y-3">
            {pwdError && (
              <div role="alert" className="rounded-lg border border-[#FF5263]/40 bg-[#FF5263]/10 px-3 py-2 text-xs text-[#FF5263]">
                {pwdError}
              </div>
            )}
            {pwdSuccess && (
              <div role="status" className="flex items-center gap-2 rounded-lg border border-[#35D0A0]/40 bg-[#35D0A0]/10 px-3 py-2 text-xs text-[#35D0A0]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> {pwdSuccess}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="kb-cur-pwd" className="mb-1 block text-[11px] font-medium text-[#98A3B3]">
                  Current password
                </label>
                <input
                  id="kb-cur-pwd"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-xs text-[#F5F7FA] placeholder-[#687386] focus:border-[#B6F23A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="kb-new-pwd" className="mb-1 block text-[11px] font-medium text-[#98A3B3]">
                  New password (min 10 chars)
                </label>
                <input
                  id="kb-new-pwd"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={10}
                  maxLength={72}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 10 characters"
                  className="w-full rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-xs text-[#F5F7FA] placeholder-[#687386] focus:border-[#B6F23A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="kb-confirm-pwd" className="mb-1 block text-[11px] font-medium text-[#98A3B3]">
                  Confirm new password
                </label>
                <input
                  id="kb-confirm-pwd"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={10}
                  maxLength={72}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-xs text-[#F5F7FA] placeholder-[#687386] focus:border-[#B6F23A] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={authLoading}
                className="rounded-lg bg-[#B6F23A] px-4 py-2 text-xs font-bold text-[#080B12] hover:opacity-90 disabled:opacity-50 transition"
              >
                {authLoading ? 'Updating…' : 'Update Password'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Theme & Accessibility Preferences */}
      <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-5">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#F5F7FA]">
          <Palette className="h-4 w-4 text-[#B6F23A]" /> Appearance Theme
        </h2>
        <ThemeSwitcher />

        <div className="space-y-3 border-t border-[#1B2534] pt-4 text-xs">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="font-semibold text-[#F5F7FA]">Match Effects Level</span>
              <span className="text-[11px] text-[#687386]">Applies to all match moments</span>
            </div>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Match effects level">
              {EFFECTS_LEVELS.map((lvl) => {
                const active = effectsLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setEffectsLevel(lvl.id)}
                    className={`rounded-lg border px-3 py-2 text-left transition ${
                      active
                        ? 'border-[#B6F23A] bg-[#B6F23A]/12 text-[#F5F7FA]'
                        : 'border-[#223044] bg-[#101722] text-[#98A3B3] hover:text-[#F5F7FA]'
                    }`}
                  >
                    <div className="font-bold">{lvl.label}</div>
                    <div className="mt-0.5 text-[10px] text-[#687386]">{lvl.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex items-center justify-between rounded-lg bg-[#101722] px-3.5 py-3">
              <span className="pr-2 font-medium text-[#F5F7FA]">
                Sound Effects
                <span className="block text-[10px] font-normal text-[#687386]">Off by default · user gesture only</span>
              </span>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => {
                  if (e.target.checked) setAudioUnlocked(true);
                  updatePreference('soundEnabled', e.target.checked);
                }}
                className="accent-[#B6F23A]"
              />
            </label>
            <label className="flex items-center justify-between rounded-lg bg-[#101722] px-3.5 py-3">
              <span className="pr-2 font-medium text-[#F5F7FA]">
                Haptic Vibration
                <span className="block text-[10px] font-normal text-[#687386]">
                  {hapticsSupported ? 'Wicket & six pulses' : 'Not supported on this device'}
                </span>
              </span>
              <input
                type="checkbox"
                disabled={!hapticsSupported}
                checked={hapticsEnabled && hapticsSupported}
                onChange={(e) => updatePreference('hapticsEnabled', e.target.checked)}
                className="accent-[#B6F23A] disabled:opacity-40"
              />
            </label>
            <label className="flex items-center justify-between gap-2 rounded-lg bg-[#101722] px-3.5 py-2.5">
              <span className="font-medium text-[#98A3B3]">Preferred Team</span>
              <select
                value={preferredTeam}
                onChange={(e) => updatePreference('preferredTeam', e.target.value)}
                className="rounded border border-[#223044] bg-[#151E2B] px-2 py-1 text-xs text-[#F5F7FA]"
              >
                <option value="">None</option>
                <option value="IND">India (IND)</option>
                <option value="AUS">Australia (AUS)</option>
                <option value="ENG">England (ENG)</option>
                <option value="SA">South Africa (SA)</option>
              </select>
            </label>
            <label className="flex items-center justify-between gap-2 rounded-lg bg-[#101722] px-3.5 py-2.5">
              <span className="font-medium text-[#98A3B3]">Preferred Format</span>
              <select
                value={preferredFormat}
                onChange={(e) => updatePreference('preferredFormat', e.target.value)}
                className="rounded border border-[#223044] bg-[#151E2B] px-2 py-1 text-xs text-[#F5F7FA]"
              >
                <option value="T20">T20</option>
                <option value="ODI">ODI</option>
                <option value="TEST">TEST</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* Preferences */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#223044] bg-[#151E2B] p-5">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#101722] text-[#35D0A0]">
            <Bell className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#F5F7FA]">Browser Wicket Notifications</h2>
            <p className="text-xs text-[#687386]">Receive an alert whenever a wicket falls on the live stream.</p>
          </div>
        </div>
        <button
          onClick={toggleAlerts}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            alertsEnabled
              ? 'bg-[#35D0A0] text-[#080B12]'
              : 'border border-[#223044] bg-[#101722] text-[#F5F7FA]'
          }`}
        >
          {alertsEnabled ? 'Enabled' : 'Enable Alerts'}
        </button>
      </section>

      {/* Achievements */}
      <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-3">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#F5F7FA]">
          <Award className="h-4 w-4 text-[#F5C451]" /> Unlocked Achievements
        </h2>
        {achievements.length === 0 ? (
          <p className="text-xs text-[#687386]">
            Submit predictions, talk to the AI Analyst, or log a viewpoint to unlock badges.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            {achievements.map((a) => (
              <div key={a.id} className="rounded-lg border border-[#F5C451]/35 bg-[#F5C451]/8 p-3.5">
                <div className="text-sm font-bold text-[#F5C451]">{a.title}</div>
                <p className="mt-1 text-xs text-[#98A3B3]">{a.description}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Viewpoint History */}
      <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-3">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#F5F7FA]">
          <Compass className="h-4 w-4 text-[#35D0A0]" /> My Viewpoint Predictions
        </h2>
        {viewpoints.length === 0 ? (
          <p className="text-xs text-[#687386]">No viewpoints recorded yet. Log one in AI Analyst.</p>
        ) : (
          <div className="space-y-2.5">
            {viewpoints.map((v) => (
              <div key={v.id} className="rounded-lg border border-[#223044] bg-[#101722] p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#F5F7FA]">
                    {v.matchTitle} · <span className="text-[#B6F23A]">{v.subjectType}</span>
                  </span>
                  <div className="flex items-center gap-2 font-mono-num text-[11px]">
                    <span className="text-[#35D0A0]">Alignment {v.alignmentScore}/100</span>
                    <span className="rounded bg-[#1B2635] px-2 py-0.5 text-[#98A3B3]">{v.outcomeStatus}</span>
                  </div>
                </div>
                <p className="text-sm font-medium text-[#F5F7FA]">{v.predictedViewpoint}</p>
                <p className="text-xs text-[#98A3B3]">{v.aiHistoricalAssessment}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#F5F7FA]">Over Prediction History</h2>
          {predictions.length === 0 ? (
            <p className="text-xs text-[#687386]">No over predictions submitted yet.</p>
          ) : (
            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {predictions.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg bg-[#101722] px-3 py-2 text-xs">
                  <span className="text-[#F5F7FA]">
                    Inn {p.innings} · Over {p.over} · <strong className="text-[#B6F23A]">{p.bucket}</strong>
                  </span>
                  <span className="font-mono-num text-[#35D0A0]">
                    {p.status === 'SCORED' ? `${p.actualRuns} runs (+${p.points})` : p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-3">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#F5F7FA]">
            <Database className="h-4 w-4 text-[#98A3B3]" /> PWA Offline Cache
          </h2>
          <p className="text-xs text-[#687386]">
            Snapshots stored locally in IndexedDB keep scorecards readable when offline.
          </p>
          <div className="flex flex-wrap gap-2">
            {offlineKeys.length === 0 ? (
              <span className="text-xs text-[#687386]">No snapshots cached yet.</span>
            ) : (
              offlineKeys.map((k) => (
                <span key={String(k)} className="rounded border border-[#223044] bg-[#101722] px-2.5 py-1 font-mono-num text-[11px] text-[#35D0A0]">
                  {String(k)}
                </span>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
