import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Database,
  LogOut,
  RotateCcw,
  Save,
  Shield,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { usePreviewState } from '../context/PreviewStateContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function ToggleRow({ title, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-[#18211C]">{title}</p>
        <p className="mt-0.5 text-xs text-[#78877F]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`relative h-6 w-11 shrink-0 rounded-full border border-white/60 transition-all cursor-pointer ${
          checked
            ? 'bg-gradient-to-r from-[#36B260] to-[#27894A] shadow-[0_0_12px_rgba(52,178,96,0.45)]'
            : 'bg-white/22 backdrop-blur-md'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

function getInitials(name, email) {
  const src = name || email || 'LU';
  const parts = src.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

export function SettingsPage() {
  const { resetPreviewData } = usePreviewState();
  const { user, serverSettings, updateProfile, updateServerSettings, logout } = useAuth();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    role: user?.role || '',
    timezone: user?.timezone || 'UTC',
    vision: user?.vision || '',
  });

  const [targetsForm, setTargetsForm] = useState({
    dailyWorkoutMins: serverSettings?.dailyWorkoutMins ?? 45,
    dailyStudyHours: serverSettings?.dailyStudyHours ?? 3.5,
    dailyAimlMins: serverSettings?.dailyAimlMins ?? 60,
    dailyWaterLiters: serverSettings?.dailyWaterLiters ?? 3.0,
    remindersEnabled: serverSettings?.remindersEnabled ?? true,
    weeklyDigest: serverSettings?.weeklyDigest ?? true,
    focusMode: serverSettings?.focusMode ?? false,
  });

  const [saveMessage, setSaveMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({
        fullName: user.fullName || '',
        role: user.role || '',
        timezone: user.timezone || 'UTC',
        vision: user.vision || '',
      });
    }
  }, [user]);

  useEffect(() => {
    if (serverSettings) {
      setTargetsForm({
        dailyWorkoutMins: serverSettings.dailyWorkoutMins,
        dailyStudyHours: serverSettings.dailyStudyHours,
        dailyAimlMins: serverSettings.dailyAimlMins,
        dailyWaterLiters: serverSettings.dailyWaterLiters,
        remindersEnabled: serverSettings.remindersEnabled,
        weeklyDigest: serverSettings.weeklyDigest,
        focusMode: serverSettings.focusMode,
      });
    }
  }, [serverSettings]);

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage('');
    setErrorMessage('');
    try {
      await Promise.all([
        updateProfile({
          fullName: profileForm.fullName,
          role: profileForm.role,
          timezone: profileForm.timezone,
          vision: profileForm.vision || null,
        }),
        updateServerSettings(targetsForm),
      ]);
      setSaveMessage('Profile and preferences saved to your account.');
      setTimeout(() => setSaveMessage(''), 3500);
    } catch (err) {
      setErrorMessage(err.message || 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleReset = () => {
    resetPreviewData();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 3000);
  };

  const initials = getInitials(profileForm.fullName, user?.email);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account & Workspace"
        title="Settings"
        description="Manage your authenticated profile, daily transformation targets, and session security."
        badge={<Badge variant="sage">Authenticated Session</Badge>}
        actions={
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving…' : 'Save Changes'}
          </Button>
        }
      />

      {saveMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-white/46 bg-[#E5F7EC]/28 backdrop-blur-md px-4 py-2.5 text-xs font-medium text-[#0F4222]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl border border-[#F3DADA]/65 bg-[#FCF1F1]/42 backdrop-blur-md px-4 py-2.5 text-xs font-medium text-[#6D1B1B]">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-4 lg:col-span-7">
          {/* Authenticated Profile */}
          <Card>
            <SectionHeader
              title="Account Profile"
              subtitle="Scoped strictly to your authenticated user ID"
              right={<User className="h-4 w-4 text-[#3D8E66]" />}
            />
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#DCEFE4] font-display text-lg font-bold text-[#265D42]">
                {initials}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-base font-bold text-[#18211C]">
                    {user?.fullName}
                  </p>
                  <Badge variant="sage" className="shrink-0">Owner</Badge>
                </div>
                <p className="truncate text-xs text-[#607067]">{user?.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#3F4E46]">Full name</label>
                <input
                  type="text"
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm text-[#0E1812] focus:border-[#34A85D]/70 focus:bg-white/34 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#3F4E46]">Timezone</label>
                <input
                  type="text"
                  value={profileForm.timezone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, timezone: e.target.value }))}
                  className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm text-[#0E1812] focus:border-[#34A85D]/70 focus:bg-white/34 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#3F4E46]">Role / Track</label>
                <input
                  type="text"
                  value={profileForm.role}
                  onChange={(e) => setProfileForm((p) => ({ ...p, role: e.target.value }))}
                  className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm text-[#0E1812] focus:border-[#34A85D]/70 focus:bg-white/34 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#3F4E46]">2027 Vision</label>
                <textarea
                  rows={2}
                  value={profileForm.vision}
                  onChange={(e) => setProfileForm((p) => ({ ...p, vision: e.target.value }))}
                  placeholder="Write your core 2027 direction…"
                  className="w-full resize-none rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm text-[#0E1812] focus:border-[#34A85D]/70 focus:bg-white/34 focus:outline-none"
                />
              </div>
            </div>
          </Card>

          {/* Daily Target Sliders */}
          <Card>
            <SectionHeader
              title="Daily Target Benchmarks"
              subtitle="Persisted via PATCH /api/v1/settings"
              right={<SlidersHorizontal className="h-4 w-4 text-[#7C67C4]" />}
            />
            <div className="space-y-5">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#3F4E46]">Workout duration target</span>
                  <span className="font-semibold text-[#2F7552] tabular-nums">
                    {targetsForm.dailyWorkoutMins} min
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={180}
                  step={5}
                  value={targetsForm.dailyWorkoutMins}
                  onChange={(e) =>
                    setTargetsForm((s) => ({ ...s, dailyWorkoutMins: Number(e.target.value) }))
                  }
                  className="w-full accent-[#3D8E66]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#3F4E46]">College study block</span>
                  <span className="font-semibold text-[#6651AD] tabular-nums">
                    {targetsForm.dailyStudyHours} hrs
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={targetsForm.dailyStudyHours}
                  onChange={(e) =>
                    setTargetsForm((s) => ({ ...s, dailyStudyHours: Number(e.target.value) }))
                  }
                  className="w-full accent-[#7C67C4]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#3F4E46]">AI/ML challenge daily block</span>
                  <span className="font-semibold text-[#3467A3] tabular-nums">
                    {targetsForm.dailyAimlMins} min
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={240}
                  step={15}
                  value={targetsForm.dailyAimlMins}
                  onChange={(e) =>
                    setTargetsForm((s) => ({ ...s, dailyAimlMins: Number(e.target.value) }))
                  }
                  className="w-full accent-[#467FC0]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#3F4E46]">Hydration target</span>
                  <span className="font-semibold text-[#3467A3] tabular-nums">
                    {Number(targetsForm.dailyWaterLiters).toFixed(1)} L
                  </span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={5.0}
                  step={0.5}
                  value={targetsForm.dailyWaterLiters}
                  onChange={(e) =>
                    setTargetsForm((s) => ({ ...s, dailyWaterLiters: Number(e.target.value) }))
                  }
                  className="w-full accent-[#467FC0]"
                />
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-4 lg:col-span-5">
          <Card>
            <SectionHeader
              title="Notifications & Focus"
              subtitle="Saved with your account preferences"
              right={<Bell className="h-4 w-4 text-[#467FC0]" />}
            />
            <div className="divide-y divide-[#EEF2EF]">
              <ToggleRow
                title="Daily check-in reminders"
                description="Morning and evening check-in preferences"
                checked={targetsForm.remindersEnabled}
                onChange={() =>
                  setTargetsForm((s) => ({ ...s, remindersEnabled: !s.remindersEnabled }))
                }
              />
              <ToggleRow
                title="Weekly transformation digest"
                description="Sunday summary of streaks and hours"
                checked={targetsForm.weeklyDigest}
                onChange={() =>
                  setTargetsForm((s) => ({ ...s, weeklyDigest: !s.weeklyDigest }))
                }
              />
              <ToggleRow
                title="Quiet focus mode"
                description="Minimize secondary comparison hints"
                checked={targetsForm.focusMode}
                onChange={() =>
                  setTargetsForm((s) => ({ ...s, focusMode: !s.focusMode }))
                }
              />
            </div>
          </Card>

          <Card>
            <SectionHeader
              title="Session & Data Security"
              subtitle="HTTP-only JWT cookie authentication"
              right={<Database className="h-4 w-4 text-[#3D8E66]" />}
            />
            <div className="space-y-3 text-xs leading-relaxed text-[#526259]">
              <div className="flex items-start gap-2.5 rounded-xl border border-[#DCEFE4] bg-[#F5FBF7] p-3">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#2F7552]" />
                <span>
                  Your session cookie is HTTP-only and verified server-side. Auth, profile,
                  and settings persist in MySQL via Prisma; sample charts remain preview data
                  until Phase 3.
                </span>
              </div>
              <Button variant="secondary" className="w-full" onClick={handleReset}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Preview Checklists
              </Button>
              {resetDone && (
                <p className="text-center text-xs font-medium text-[#2F7552]">
                  Sample checklists restored.
                </p>
              )}
              <Button variant="ghost" className="w-full text-[#9A3A3A] hover:bg-[#FCF1F1]" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                Sign out of session
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
