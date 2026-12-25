import { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Edit3,
  Loader2,
  Lock,
  Plus,
  Scale,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { CheckboxRow } from '../components/ui/CheckboxRow.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { physicalApi } from '../lib/growthApi.js';
import { getLocalTodayIso, WEEKDAY_LABELS } from '../lib/habitConstants.js';

const TABS = [
  { id: 'planner', label: 'Weekly Planner' },
  { id: 'sessions', label: 'Workouts & Sets' },
  { id: 'body', label: 'Body & Nutrition' },
  { id: 'grooming', label: 'Skincare & Grooming' },
  { id: 'photos', label: 'Photos & Compare' },
];

const SIMPLE_WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

function createEmptyWeekPlan() {
  return SIMPLE_WEEKDAYS.map((day_name, idx) => ({
    day_of_week: idx,
    day_name,
    title: '',
    is_rest: false,
  }));
}

function formatReadableKolkataDate(isoDate) {
  if (!isoDate) return '';
  const dt = new Date(`${isoDate}T12:00:00Z`);
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

export function PhysicalGlowUpPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingPlan, setEditingPlan] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [stateData, setStateData] = useState(null);

  // Setup form state
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [proteinTargetG, setProteinTargetG] = useState('120');
  const [waterTargetL, setWaterTargetL] = useState('3');
  const [weekPlan, setWeekPlan] = useState(createEmptyWeekPlan);

  // Today checklist state
  const [workoutDone, setWorkoutDone] = useState(false);
  const [proteinDone, setProteinDone] = useState(false);
  const [waterDone, setWaterDone] = useState(false);

  const applyServerState = useCallback((data) => {
    setStateData(data);
    if (data.profile) {
      setHeightCm(String(data.profile.height_cm ?? ''));
      setWeightKg(String(data.profile.weight_kg ?? ''));
      setProteinTargetG(String(data.profile.protein_target_g ?? 120));
      setWaterTargetL(String(data.profile.water_target_l ?? 3));
    }
    if (Array.isArray(data.weekly_plan) && data.weekly_plan.length === 7) {
      setWeekPlan(
        data.weekly_plan.map((d) => ({
          day_of_week: d.day_of_week,
          day_name: d.day_name || SIMPLE_WEEKDAYS[d.day_of_week],
          title: d.is_rest ? '' : d.title || '',
          is_rest: Boolean(d.is_rest),
        }))
      );
    }
    if (data.today_checks) {
      setWorkoutDone(Boolean(data.today_checks.workout_done));
      setProteinDone(Boolean(data.today_checks.protein_done));
      setWaterDone(Boolean(data.today_checks.water_done));
    }
  }, []);

  const loadState = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await physicalApi.getState();
      applyServerState(data);
    } catch (err) {
      setError(err.message || 'Could not load Physical Glow-up state.');
    } finally {
      setLoading(false);
    }
  }, [applyServerState]);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const handleDayChange = (dayIndex, patch) => {
    setWeekPlan((prev) =>
      prev.map((row) =>
        row.day_of_week === dayIndex ? { ...row, ...patch } : row
      )
    );
  };

  const handleSaveSetup = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    const h = Number(heightCm);
    const w = Number(weightKg);
    const p = Number(proteinTargetG);
    const wa = Number(waterTargetL);

    if (!Number.isFinite(h) || h <= 0) {
      setError('Height (cm) must be a positive number.');
      return;
    }
    if (!Number.isFinite(w) || w <= 0) {
      setError('Weight (kg) must be a positive number.');
      return;
    }
    if (!Number.isFinite(p) || p <= 0) {
      setError('Daily protein target (g) must be a positive number.');
      return;
    }
    if (!Number.isFinite(wa) || wa <= 0) {
      setError('Daily water target (L) must be a positive number.');
      return;
    }

    for (const day of weekPlan) {
      if (!day.is_rest && !day.title.trim()) {
        setError(`Please enter a workout title for ${day.day_name} or tick Rest.`);
        return;
      }
    }

    setSaving(true);
    try {
      const updated = await physicalApi.saveSetup({
        height_cm: h,
        weight_kg: w,
        protein_target_g: Math.round(p),
        water_target_l: wa,
        weekly_plan: weekPlan.map((d) => ({
          day_of_week: d.day_of_week,
          title: d.is_rest ? '' : d.title.trim(),
          is_rest: d.is_rest,
        })),
      });
      applyServerState(updated);
      setEditingPlan(false);
    } catch (err) {
      setError(err.message || 'Could not save your plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveToday = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const updated = await physicalApi.saveToday({
        workout_done: workoutDone,
        protein_done: proteinDone,
        water_done: waterDone,
      });
      applyServerState(updated);
      setNotice('Saved for today.');
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err.message || 'Could not save today’s checklist.');
    } finally {
      setSaving(false);
    }
  };

  const showSetup = !stateData?.setup_complete || editingPlan;
  const todayInfo = stateData?.today;
  const todayPlan =
    stateData?.weekly_plan?.find((d) => d.day_of_week === todayInfo?.day_of_week) || null;
  const savedProtein = stateData?.profile?.protein_target_g ?? 120;
  const savedWater = stateData?.profile?.water_target_l ?? 3;
  const streak = stateData?.streak ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pillar 01 · Body, Nutrition & Consistency"
        title="Physical Glow-up"
        description="Simple setup and daily checklist for your workouts, protein, and hydration (not medical advice)."
        badge={<Badge variant="sage">MySQL Connected</Badge>}
      />

      {loading ? (
        <Card className="flex items-center justify-center py-16 text-sm text-white/70">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#7CF0A6]" /> Loading Physical Glow-up…
        </Card>
      ) : showSetup ? (
        <Card>
          <SectionHeader
            title="Set Up Your Plan"
            subtitle="Enter your targets and 7-day exercise plan once (not medical advice)."
          />

          <form onSubmit={handleSaveSetup} className="space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5 text-xs font-semibold text-white/88">
                <span>Height (cm)</span>
                <input
                  type="number"
                  step="any"
                  min="1"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="e.g., 175"
                  className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm tabular-nums"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-semibold text-white/88">
                <span>Weight (kg)</span>
                <input
                  type="number"
                  step="any"
                  min="1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="e.g., 70"
                  className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm tabular-nums"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-semibold text-white/88">
                <span>Daily protein target (g)</span>
                <input
                  type="number"
                  step="any"
                  min="1"
                  value={proteinTargetG}
                  onChange={(e) => setProteinTargetG(e.target.value)}
                  className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm tabular-nums"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-semibold text-white/88">
                <span>Daily water target (L)</span>
                <input
                  type="number"
                  step="any"
                  min="0.1"
                  value={waterTargetL}
                  onChange={(e) => setWaterTargetL(e.target.value)}
                  className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm tabular-nums"
                />
              </label>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-white/88">7-day exercise plan</p>
              <div className="space-y-2">
                {weekPlan.map((day) => (
                  <div
                    key={day.day_of_week}
                    className="flex flex-col gap-2 rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm p-3 sm:flex-row sm:items-center"
                  >
                    <span className="w-24 shrink-0 text-xs font-semibold text-white">
                      {day.day_name}
                    </span>
                    <input
                      type="text"
                      disabled={day.is_rest}
                      value={day.title}
                      onChange={(e) =>
                        handleDayChange(day.day_of_week, { title: e.target.value })
                      }
                      placeholder={
                        day.is_rest
                          ? 'Rest day'
                          : 'e.g., Push: chest, shoulders, triceps'
                      }
                      className="flex-1 rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm disabled:opacity-50"
                    />
                    <label className="flex shrink-0 items-center gap-2 text-xs text-white/84 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={day.is_rest}
                        onChange={(e) =>
                          handleDayChange(day.day_of_week, {
                            is_rest: e.target.checked,
                            ...(e.target.checked ? { title: '' } : {}),
                          })
                        }
                        className="accent-[#3D8E66]"
                      />
                      <span>Rest</span>
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 px-4 py-2.5 text-xs font-medium text-[#FFA3A3]">
                {error}
              </div>
            )}

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save My Plan'}
            </Button>
          </form>
        </Card>
      ) : (
        <Card>
          <SectionHeader
            title="Today"
            subtitle={
              todayInfo
                ? `${todayInfo.day_name} · ${formatReadableKolkataDate(todayInfo.date)}`
                : ''
            }
            right={
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setNotice('');
                  setEditingPlan(true);
                }}
                className="text-xs font-semibold text-[#8CF5B2] hover:underline cursor-pointer"
              >
                Edit plan
              </button>
            }
          />

          <form onSubmit={handleSaveToday} className="space-y-4">
            <div className="space-y-2.5">
              <CheckboxRow
                checked={workoutDone}
                onToggle={() => setWorkoutDone((prev) => !prev)}
                label={
                  todayPlan?.is_rest
                    ? 'Rested well'
                    : todayPlan?.title || "Today's workout"
                }
                sublabel={todayPlan?.is_rest ? 'Rest day' : undefined}
              />
              <CheckboxRow
                checked={proteinDone}
                onToggle={() => setProteinDone((prev) => !prev)}
                label={`Hit protein target (${savedProtein} g)`}
              />
              <CheckboxRow
                checked={waterDone}
                onToggle={() => setWaterDone((prev) => !prev)}
                label={`Hit water target (${savedWater} L)`}
              />
            </div>

            {error && (
              <div className="rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 px-4 py-2.5 text-xs font-medium text-[#FFA3A3]">
                {error}
              </div>
            )}

            {notice && (
              <div className="flex items-center gap-2 rounded-xl border border-white/46 bg-[#289652]/24 backdrop-blur-sm px-4 py-2.5 text-xs font-medium text-[#8CF5B2]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save Today'}
            </Button>

            <p className="text-xs text-white/76">
              Streak: {streak} {streak === 1 ? 'day' : 'days'}
            </p>
            <p className="text-xs text-white/65">
              For personal tracking only (not medical advice).
            </p>
          </form>
        </Card>
      )}
    </div>
  );
}

// Preserved legacy 5-tab view (intentionally not rendered in the simplified two-state flow)
export function LegacyPhysicalGlowUpTabs() {
  const today = getLocalTodayIso('Asia/Kolkata');
  const currentMonth = today.slice(0, 7);
  const prevMonthDate = new Date(`${currentMonth}-01T00:00:00Z`);
  prevMonthDate.setUTCMonth(prevMonthDate.getUTCMonth() - 1);
  const prevMonth = prevMonthDate.toISOString().slice(0, 7);

  const [tab, setTab] = useState('planner');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // State across tabs
  const [plans, setPlans] = useState([]);
  const [planForm, setPlanForm] = useState({
    dayOfWeek: 1,
    title: '',
    focus: '',
    targetDurationMins: 45,
    isRestDay: false,
  });

  const [sessions, setSessions] = useState([]);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [sessionForm, setSessionForm] = useState({
    date: today,
    title: '',
    durationMins: 45,
    intensity: 'Moderate',
    notes: '',
    exercises: [{ name: '', sets: 3, reps: '10', weightKg: '' }],
  });

  const [measurements, setMeasurements] = useState([]);
  const [measForm, setMeasForm] = useState({
    date: today,
    weightKg: '',
    waistCm: '',
    chestCm: '',
    armCm: '',
    hipsCm: '',
    thighCm: '',
    notes: '',
  });

  const [nutritionForm, setNutritionForm] = useState({
    proteinGrams: 0,
    proteinGoal: 120,
    waterLiters: 0,
    waterGoal: 3.0,
    calories: '',
    wholeFoods: false,
    veggiesFruits: false,
    lowSugar: false,
    notes: '',
  });
  const [recentNutrition, setRecentNutrition] = useState([]);

  const [groomingItems, setGroomingItems] = useState([]);
  const [groomingForm, setGroomingForm] = useState({ period: 'AM', label: '', category: 'Skincare' });

  const [photos, setPhotos] = useState([]);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoMeta, setPhotoMeta] = useState({ date: today, pose: 'Front', caption: '', weightKg: '' });
  const [uploading, setUploading] = useState(false);

  const [monthA, setMonthA] = useState(prevMonth);
  const [monthB, setMonthB] = useState(currentMonth);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, sRes, mRes, nRes, gRes, phRes, cRes] = await Promise.all([
        physicalApi.getPlans(),
        physicalApi.getSessions(),
        physicalApi.getMeasurements(),
        physicalApi.getNutrition(today),
        physicalApi.getGrooming(today),
        physicalApi.getPhotos(),
        physicalApi.getComparison(monthA, monthB),
      ]);
      setPlans(pRes.plans || []);
      setSessions(sRes.sessions || []);
      setMeasurements(mRes.measurements || []);
      setRecentNutrition(nRes.recentLogs || []);
      if (nRes.log) {
        setNutritionForm({
          proteinGrams: nRes.log.proteinGrams ?? 0,
          proteinGoal: nRes.log.proteinGoal ?? 120,
          waterLiters: nRes.log.waterLiters ?? 0,
          waterGoal: nRes.log.waterGoal ?? 3.0,
          calories: nRes.log.calories ?? '',
          wholeFoods: Boolean(nRes.log.wholeFoods),
          veggiesFruits: Boolean(nRes.log.veggiesFruits),
          lowSugar: Boolean(nRes.log.lowSugar),
          notes: nRes.log.notes || '',
        });
      }
      setGroomingItems(gRes.items || []);
      setPhotos(phRes.photos || []);
      setComparison(cRes);
    } catch (err) {
      setError(err.message || 'Could not load Physical Glow-up data.');
    } finally {
      setLoading(false);
    }
  }, [today, monthA, monthB]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Handlers
  const handleSavePlan = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await physicalApi.savePlan(planForm.dayOfWeek, {
        title: planForm.title,
        focus: planForm.focus,
        targetDurationMins: Number(planForm.targetDurationMins) || 45,
        isRestDay: Boolean(planForm.isRestDay),
        exercises: [],
      });
      flash('Weekly workout plan saved.');
      setPlanForm({ ...planForm, title: '', focus: '' });
      const res = await physicalApi.getPlans();
      setPlans(res.plans || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveSession = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        date: sessionForm.date,
        title: sessionForm.title,
        durationMins: Number(sessionForm.durationMins) || 45,
        intensity: sessionForm.intensity,
        notes: sessionForm.notes || null,
        exercises: sessionForm.exercises
          .filter((ex) => ex.name.trim())
          .map((ex) => ({
            name: ex.name.trim(),
            sets: Number(ex.sets) || 1,
            reps: String(ex.reps || '10'),
            weightKg: ex.weightKg === '' || ex.weightKg === null ? null : Number(ex.weightKg),
          })),
      };
      if (editingSessionId) {
        await physicalApi.updateSession(editingSessionId, payload);
        flash('Workout session updated.');
      } else {
        await physicalApi.createSession(payload);
        flash('Workout session logged.');
      }
      setEditingSessionId(null);
      setSessionForm({
        date: today,
        title: '',
        durationMins: 45,
        intensity: 'Moderate',
        notes: '',
        exercises: [{ name: '', sets: 3, reps: '10', weightKg: '' }],
      });
      const res = await physicalApi.getSessions();
      setSessions(res.sessions || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveMeasurement = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const toNumOrNull = (v) => (v === '' || v === null ? null : Number(v));
      await physicalApi.saveMeasurement({
        date: measForm.date,
        weightKg: toNumOrNull(measForm.weightKg),
        waistCm: toNumOrNull(measForm.waistCm),
        chestCm: toNumOrNull(measForm.chestCm),
        armCm: toNumOrNull(measForm.armCm),
        hipsCm: toNumOrNull(measForm.hipsCm),
        thighCm: toNumOrNull(measForm.thighCm),
        notes: measForm.notes || null,
      });
      flash('Body measurements saved.');
      const res = await physicalApi.getMeasurements();
      setMeasurements(res.measurements || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveNutrition = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await physicalApi.saveNutrition(today, {
        proteinGrams: Number(nutritionForm.proteinGrams) || 0,
        proteinGoal: Number(nutritionForm.proteinGoal) || 120,
        waterLiters: Number(nutritionForm.waterLiters) || 0,
        waterGoal: Number(nutritionForm.waterGoal) || 3,
        calories: nutritionForm.calories === '' ? null : Number(nutritionForm.calories),
        wholeFoods: Boolean(nutritionForm.wholeFoods),
        veggiesFruits: Boolean(nutritionForm.veggiesFruits),
        lowSugar: Boolean(nutritionForm.lowSugar),
        notes: nutritionForm.notes || null,
      });
      flash('Nutrition & hydration log saved.');
      const res = await physicalApi.getNutrition(today);
      setRecentNutrition(res.recentLogs || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddGrooming = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await physicalApi.createGroomingItem(groomingForm);
      setGroomingForm({ ...groomingForm, label: '' });
      const res = await physicalApi.getGrooming(today);
      setGroomingItems(res.items || []);
      flash('Routine step added.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUploadPhoto = async (e) => {
    e.preventDefault();
    if (!photoFile) {
      setError('Select a JPEG, PNG, or WebP image first.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('photo', photoFile);
      fd.append('date', photoMeta.date);
      fd.append('pose', photoMeta.pose);
      if (photoMeta.caption) fd.append('caption', photoMeta.caption);
      if (photoMeta.weightKg) fd.append('weightKg', photoMeta.weightKg);
      await physicalApi.uploadPhoto(fd);
      setPhotoFile(null);
      setPhotoMeta({ date: today, pose: 'Front', caption: '', weightKg: '' });
      const [phRes, cRes] = await Promise.all([
        physicalApi.getPhotos(),
        physicalApi.getComparison(monthA, monthB),
      ]);
      setPhotos(phRes.photos || []);
      setComparison(cRes);
      flash('Private progress photo uploaded.');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const proteinPct = Math.min(
    100,
    Math.round(((nutritionForm.proteinGrams || 0) / (nutritionForm.proteinGoal || 120)) * 100)
  );
  const waterPct = Math.min(
    100,
    Math.round(((nutritionForm.waterLiters || 0) / (nutritionForm.waterGoal || 3)) * 100)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pillar 01 · Body, Nutrition & Consistency"
        title="Physical Glow-up"
        description="Log workouts with sets & reps, measurements, nutrition, skincare routines, and private authenticated progress photos."
        badge={<Badge variant="sage">MySQL Connected</Badge>}
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === t.id
                ? 'border-[#34A85D]/50 bg-[#289652]/26 text-[#8CF5B2] backdrop-blur-sm'
                : 'border-white/32 bg-white/12 text-white backdrop-blur-sm hover:bg-white/18'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-white/46 bg-[#289652]/24 backdrop-blur-sm px-4 py-2.5 text-xs font-medium text-[#8CF5B2]">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 backdrop-blur-sm px-4 py-2.5 text-xs font-medium text-[#FFC9C9]">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="flex items-center justify-center py-16 text-sm text-white/70">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#7CF0A6]" /> Loading Physical Glow-up…
        </Card>
      ) : (
        <>
          {/* TAB 1: Weekly Workout Planner */}
          {tab === 'planner' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-5">
                <SectionHeader title="Plan a Day" subtitle="Assign or update your weekly split" />
                <form onSubmit={handleSavePlan} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-white/88">Day</label>
                    <select
                      value={planForm.dayOfWeek}
                      onChange={(e) => setPlanForm((p) => ({ ...p, dayOfWeek: Number(e.target.value) }))}
                      className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm"
                    >
                      {WEEKDAY_LABELS.map((d) => (
                        <option key={d.value} value={d.value}>{d.full}</option>
                      ))}
                    </select>
                  </div>
                  <input
                    required
                    placeholder="Title (e.g., Push Hypertrophy)"
                    value={planForm.title}
                    onChange={(e) => setPlanForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="Focus (e.g., Chest, shoulders, triceps)"
                    value={planForm.focus}
                    onChange={(e) => setPlanForm((p) => ({ ...p, focus: e.target.value }))}
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm"
                  />
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={0}
                      max={240}
                      value={planForm.targetDurationMins}
                      onChange={(e) => setPlanForm((p) => ({ ...p, targetDurationMins: e.target.value }))}
                      className="w-24 rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm tabular-nums"
                    />
                    <span className="text-xs text-white/76">minutes</span>
                    <label className="ml-auto flex items-center gap-2 text-xs text-white/84 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={planForm.isRestDay}
                        onChange={(e) => setPlanForm((p) => ({ ...p, isRestDay: e.target.checked }))}
                        className="accent-[#7C67C4]"
                      />
                      Rest Day
                    </label>
                  </div>
                  <Button type="submit" className="w-full">Save Day Plan</Button>
                </form>
              </Card>

              <Card className="lg:col-span-7">
                <SectionHeader title="Weekly Split Overview" subtitle="7-day structured training rhythm" />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {WEEKDAY_LABELS.map((day) => {
                    const saved = plans.find((p) => p.dayOfWeek === day.value);
                    return (
                      <div
                        key={day.value}
                        className={`rounded-xl border p-3.5 ${
                          saved?.isRestDay
                            ? 'border-white/34 bg-[#7C63D1]/22 backdrop-blur-sm'
                            : 'border-white/28 bg-white/10 backdrop-blur-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#7CF0A6]">
                            {day.full}
                          </span>
                          {saved && (
                            <Badge variant={saved.isRestDay ? 'lavender' : 'sage'}>
                              {saved.isRestDay ? 'Rest' : `${saved.targetDurationMins}m`}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1.5 font-display text-sm font-semibold text-white">
                          {saved?.title || 'Unassigned'}
                        </p>
                        <p className="text-xs text-white/70">
                          {saved?.focus || 'Select this day on the left to plan it.'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          )}

          {/* TAB 2: Workouts & Sets */}
          {tab === 'sessions' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-5">
                <SectionHeader
                  title={editingSessionId ? 'Edit Workout Session' : 'Log Workout Session'}
                  subtitle="Track exercises with sets, reps, and load"
                />
                <form onSubmit={handleSaveSession} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="date"
                      value={sessionForm.date}
                      onChange={(e) => setSessionForm((p) => ({ ...p, date: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                    />
                    <select
                      value={sessionForm.intensity}
                      onChange={(e) => setSessionForm((p) => ({ ...p, intensity: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                    >
                      <option>Light</option>
                      <option>Moderate</option>
                      <option>High</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <input
                      required
                      placeholder="Session title"
                      value={sessionForm.title}
                      onChange={(e) => setSessionForm((p) => ({ ...p, title: e.target.value }))}
                      className="col-span-2 rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      min={1}
                      max={360}
                      placeholder="Mins"
                      value={sessionForm.durationMins}
                      onChange={(e) => setSessionForm((p) => ({ ...p, durationMins: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>

                  <div className="space-y-2 rounded-xl border border-white/32 bg-white/10 backdrop-blur-sm p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white/88">Exercises</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSessionForm((p) => ({
                            ...p,
                            exercises: [...p.exercises, { name: '', sets: 3, reps: '10', weightKg: '' }],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7CF0A6] cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> Add Exercise
                      </button>
                    </div>
                    {sessionForm.exercises.map((ex, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5">
                        <input
                          placeholder="Exercise"
                          value={ex.name}
                          onChange={(e) =>
                            setSessionForm((p) => {
                              const next = [...p.exercises];
                              next[idx] = { ...next[idx], name: e.target.value };
                              return { ...p, exercises: next };
                            })
                          }
                          className="col-span-5 rounded-lg border border-white/34 bg-white/12 px-2 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          min={1}
                          placeholder="Sets"
                          value={ex.sets}
                          onChange={(e) =>
                            setSessionForm((p) => {
                              const next = [...p.exercises];
                              next[idx] = { ...next[idx], sets: e.target.value };
                              return { ...p, exercises: next };
                            })
                          }
                          className="col-span-2 rounded-lg border border-white/34 bg-white/12 px-2 py-1.5 text-xs tabular-nums"
                        />
                        <input
                          placeholder="Reps"
                          value={ex.reps}
                          onChange={(e) =>
                            setSessionForm((p) => {
                              const next = [...p.exercises];
                              next[idx] = { ...next[idx], reps: e.target.value };
                              return { ...p, exercises: next };
                            })
                          }
                          className="col-span-3 rounded-lg border border-white/34 bg-white/12 px-2 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          step="0.5"
                          placeholder="kg"
                          value={ex.weightKg}
                          onChange={(e) =>
                            setSessionForm((p) => {
                              const next = [...p.exercises];
                              next[idx] = { ...next[idx], weightKg: e.target.value };
                              return { ...p, exercises: next };
                            })
                          }
                          className="col-span-2 rounded-lg border border-white/34 bg-white/12 px-1.5 py-1.5 text-xs tabular-nums"
                        />
                      </div>
                    ))}
                  </div>

                  <textarea
                    rows={2}
                    placeholder="Session notes (optional)"
                    value={sessionForm.notes}
                    onChange={(e) => setSessionForm((p) => ({ ...p, notes: e.target.value }))}
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <Button type="submit" className="flex-1">
                      {editingSessionId ? 'Update Session' : 'Save Session'}
                    </Button>
                    {editingSessionId && (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setEditingSessionId(null);
                          setSessionForm({
                            date: today,
                            title: '',
                            durationMins: 45,
                            intensity: 'Moderate',
                            notes: '',
                            exercises: [{ name: '', sets: 3, reps: '10', weightKg: '' }],
                          });
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </Card>

              <Card className="lg:col-span-7">
                <SectionHeader title="Workout History" subtitle={`${sessions.length} logged session(s)`} />
                {sessions.length === 0 ? (
                  <p className="py-10 text-center text-xs text-white/70">No sessions logged yet.</p>
                ) : (
                  <div className="space-y-3">
                    {sessions.map((s) => (
                      <div key={s.id} className="rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Dumbbell className="h-4 w-4 text-[#7CF0A6]" />
                              <span className="font-display text-sm font-bold text-white">{s.title}</span>
                              <Badge variant="sage">{s.durationMins} min</Badge>
                              <Badge variant="neutral">{s.intensity}</Badge>
                            </div>
                            <p className="mt-0.5 text-xs text-white/70">{s.date}</p>
                          </div>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSessionId(s.id);
                                setSessionForm({
                                  date: s.date,
                                  title: s.title,
                                  durationMins: s.durationMins,
                                  intensity: s.intensity,
                                  notes: s.notes || '',
                                  exercises: s.exercises?.length
                                    ? s.exercises.map((e) => ({
                                        name: e.name,
                                        sets: e.sets,
                                        reps: e.reps,
                                        weightKg: e.weightKg ?? '',
                                      }))
                                    : [{ name: '', sets: 3, reps: '10', weightKg: '' }],
                                });
                              }}
                              className="rounded-lg p-1.5 text-white/90 hover:bg-white/14 cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await physicalApi.deleteSession(s.id);
                                setSessions((prev) => prev.filter((x) => x.id !== s.id));
                              }}
                              className="rounded-lg p-1.5 text-[#FFA3A3] hover:bg-[#C84A4A]/28 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        {s.exercises?.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            {s.exercises.map((ex) => (
                              <span
                                key={ex.id}
                                className="rounded-lg border border-white/30 bg-white/12 backdrop-blur-sm px-2.5 py-1 text-xs text-white/90 tabular-nums"
                              >
                                <strong>{ex.name}</strong> · {ex.sets}×{ex.reps}
                                {ex.weightKg ? ` @ ${ex.weightKg}kg` : ''}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* TAB 3: Body & Nutrition */}
          {tab === 'body' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-6 space-y-4">
                <SectionHeader
                  title="Weight & Measurements"
                  subtitle="Personal progress log (not medical advice)"
                  right={<Scale className="h-4 w-4 text-[#7CF0A6]" />}
                />
                <form onSubmit={handleSaveMeasurement} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <input
                    type="date"
                    value={measForm.date}
                    onChange={(e) => setMeasForm((p) => ({ ...p, date: e.target.value }))}
                    className="col-span-2 rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs sm:col-span-1"
                  />
                  {[
                    ['weightKg', 'Weight (kg)'],
                    ['waistCm', 'Waist (cm)'],
                    ['chestCm', 'Chest (cm)'],
                    ['armCm', 'Arm (cm)'],
                    ['hipsCm', 'Hips (cm)'],
                    ['thighCm', 'Thigh (cm)'],
                  ].map(([key, label]) => (
                    <input
                      key={key}
                      type="number"
                      step="0.1"
                      placeholder={label}
                      value={measForm[key]}
                      onChange={(e) => setMeasForm((p) => ({ ...p, [key]: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs tabular-nums"
                    />
                  ))}
                  <Button type="submit" className="col-span-2 sm:col-span-2">Save Measurements</Button>
                </form>

                <div className="space-y-2 border-t border-white/18 pt-3">
                  {measurements.length === 0 ? (
                    <p className="text-xs text-white/70">No body measurements logged yet.</p>
                  ) : (
                    measurements.slice(0, 6).map((m) => (
                      <div key={m.id} className="flex items-center justify-between rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm px-3 py-2 text-xs">
                        <div className="tabular-nums">
                          <span className="font-semibold text-white">{m.date}</span>
                          {m.weightKg != null && <span className="ml-2 text-white/84">{m.weightKg} kg</span>}
                          {m.waistCm != null && <span className="ml-2 text-white/70">Waist {m.waistCm} cm</span>}
                          {m.chestCm != null && <span className="ml-2 text-white/70">Chest {m.chestCm} cm</span>}
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await physicalApi.deleteMeasurement(m.id);
                            setMeasurements((prev) => prev.filter((x) => x.id !== m.id));
                          }}
                          className="text-[#FFA3A3] hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </Card>

              <Card className="lg:col-span-6 space-y-4">
                <SectionHeader
                  title="Nutrition, Protein & Water"
                  subtitle={`Daily log for ${today}`}
                  right={<Droplets className="h-4 w-4 text-[#8CC8FF]" />}
                />
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-medium tabular-nums">
                    <span>Protein: {nutritionForm.proteinGrams} / {nutritionForm.proteinGoal} g</span>
                    <span className="text-[#7CF0A6]">{proteinPct}%</span>
                  </div>
                  <ProgressBar value={proteinPct} variant="sage" />
                  <div className="flex justify-between pt-2 text-xs font-medium tabular-nums">
                    <span>Water: {nutritionForm.waterLiters} / {nutritionForm.waterGoal} L</span>
                    <span className="text-[#8CC8FF]">{waterPct}%</span>
                  </div>
                  <ProgressBar value={waterPct} variant="skysoft" />
                </div>

                <form onSubmit={handleSaveNutrition} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="text-xs text-white/84">
                      Protein (g)
                      <input
                        type="number"
                        value={nutritionForm.proteinGrams}
                        onChange={(e) => setNutritionForm((p) => ({ ...p, proteinGrams: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm tabular-nums"
                      />
                    </label>
                    <label className="text-xs text-white/84">
                      Water (L)
                      <input
                        type="number"
                        step="0.1"
                        value={nutritionForm.waterLiters}
                        onChange={(e) => setNutritionForm((p) => ({ ...p, waterLiters: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm tabular-nums"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-white/86">
                    {[
                      ['wholeFoods', 'Whole foods'],
                      ['veggiesFruits', 'Veggies & fruit'],
                      ['lowSugar', 'Low added sugar'],
                    ].map(([k, lbl]) => (
                      <label key={k} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={nutritionForm[k]}
                          onChange={(e) => setNutritionForm((p) => ({ ...p, [k]: e.target.checked }))}
                          className="accent-[#3D8E66]"
                        />
                        {lbl}
                      </label>
                    ))}
                  </div>
                  <Button type="submit" className="w-full">Save Nutrition Log</Button>
                </form>
                {recentNutrition.length > 0 && (
                  <p className="text-[11px] text-white/70">
                    {recentNutrition.length} day(s) of nutrition history stored in MySQL.
                  </p>
                )}
              </Card>
            </div>
          )}

          {/* TAB 4: Skincare & Grooming */}
          {tab === 'grooming' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-4">
                <SectionHeader title="Add Routine Step" subtitle="AM, PM, or weekly grooming" />
                <form onSubmit={handleAddGrooming} className="space-y-3">
                  <select
                    value={groomingForm.period}
                    onChange={(e) => setGroomingForm((p) => ({ ...p, period: e.target.value }))}
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm"
                  >
                    <option value="AM">Morning (AM)</option>
                    <option value="PM">Evening (PM)</option>
                    <option value="WEEKLY">Weekly</option>
                  </select>
                  <input
                    required
                    placeholder="Step label (e.g., Broad-spectrum SPF 50)"
                    value={groomingForm.label}
                    onChange={(e) => setGroomingForm((p) => ({ ...p, label: e.target.value }))}
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm"
                  />
                  <Button type="submit" className="w-full">
                    <Plus className="h-4 w-4" /> Add Step
                  </Button>
                </form>
              </Card>

              <Card className="lg:col-span-8">
                <SectionHeader
                  title="Daily Skincare & Grooming Checklist"
                  subtitle={`Date: ${today}`}
                  right={<Sparkles className="h-4 w-4 text-[#7CF0A6]" />}
                />
                {['AM', 'PM', 'WEEKLY'].map((period) => {
                  const list = groomingItems.filter((i) => i.period === period);
                  return (
                    <div key={period} className="mb-4 last:mb-0">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/68">
                        {period}
                      </p>
                      {list.length === 0 ? (
                        <p className="text-xs text-white/70">No {period} steps added yet.</p>
                      ) : (
                        <ul className="space-y-2">
                          {list.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm px-3.5 py-2.5"
                            >
                              <button
                                type="button"
                                onClick={async () => {
                                  await physicalApi.toggleGroomingLog(item.id, {
                                    date: today,
                                    completed: !item.completed,
                                  });
                                  setGroomingItems((prev) =>
                                    prev.map((x) =>
                                      x.id === item.id ? { ...x, completed: !x.completed } : x
                                    )
                                  );
                                }}
                                className="flex flex-1 items-center gap-3 text-left cursor-pointer"
                              >
                                <span
                                  className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                                    item.completed
                                      ? 'border-[#3D8E66] bg-[#3D8E66] text-white'
                                      : 'border-[#CBD5CF]'
                                  }`}
                                >
                                  {item.completed && <Check className="h-3.5 w-3.5" />}
                                </span>
                                <span
                                  className={`text-sm ${
                                    item.completed ? 'text-white/62 line-through' : 'text-white'
                                  }`}
                                >
                                  {item.label}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await physicalApi.deleteGroomingItem(item.id);
                                  setGroomingItems((prev) => prev.filter((x) => x.id !== item.id));
                                }}
                                className="text-[#FFA3A3] hover:underline cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </Card>
            </div>
          )}

          {/* TAB 5: Private Progress Photos & Monthly Comparison */}
          {tab === 'photos' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <Card className="lg:col-span-5">
                  <SectionHeader
                    title="Upload Private Photo"
                    subtitle="JPEG, PNG, or WebP · Max 5 MB · Authenticated storage"
                    right={<Lock className="h-4 w-4 text-[#7CF0A6]" />}
                  />
                  <form onSubmit={handleUploadPhoto} className="space-y-3">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                      className="w-full rounded-xl border border-dashed border-white/36 bg-white/10 backdrop-blur-sm p-3 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="date"
                        value={photoMeta.date}
                        onChange={(e) => setPhotoMeta((p) => ({ ...p, date: e.target.value }))}
                        className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                      />
                      <select
                        value={photoMeta.pose}
                        onChange={(e) => setPhotoMeta((p) => ({ ...p, pose: e.target.value }))}
                        className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                      >
                        <option>Front</option>
                        <option>Side</option>
                        <option>Back</option>
                        <option>Check-in</option>
                      </select>
                    </div>
                    <input
                      placeholder="Caption (optional)"
                      value={photoMeta.caption}
                      onChange={(e) => setPhotoMeta((p) => ({ ...p, caption: e.target.value }))}
                      className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                    />
                    <Button type="submit" disabled={uploading} className="w-full">
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                      Upload Privately
                    </Button>
                  </form>
                </Card>

                <Card className="lg:col-span-7">
                  <SectionHeader
                    title="Private Gallery"
                    subtitle="Images are streamed only after server session verification"
                    right={<Camera className="h-4 w-4 text-[#7CF0A6]" />}
                  />
                  {photos.length === 0 ? (
                    <p className="py-10 text-center text-xs text-white/70">No progress photos uploaded yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {photos.map((photo) => (
                        <div key={photo.id} className="overflow-hidden rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm">
                          <img
                            src={photo.url}
                            alt={photo.caption || `${photo.pose} ${photo.date}`}
                            className="h-44 w-full object-cover"
                          />
                          <div className="flex items-center justify-between gap-2 p-2.5 text-xs">
                            <div>
                              <p className="font-semibold text-white">{photo.date} · {photo.pose}</p>
                              {photo.caption && <p className="text-white/76">{photo.caption}</p>}
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await physicalApi.deletePhoto(photo.id);
                                setPhotos((prev) => prev.filter((x) => x.id !== photo.id));
                              }}
                              className="rounded-lg p-1.5 text-[#FFA3A3] hover:bg-[#C84A4A]/28 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>

              {/* Monthly Progress Comparison */}
              <Card>
                <SectionHeader
                  title="Monthly Progress Comparison"
                  subtitle="Compare training volume, weight, waist, and nutrition averages"
                  right={
                    <div className="flex items-center gap-2">
                      <input
                        type="month"
                        value={monthA}
                        onChange={(e) => setMonthA(e.target.value)}
                        className="rounded-lg border border-white/34 bg-white/12 px-2 py-1 text-xs"
                      />
                      <span className="text-xs text-white/70">vs</span>
                      <input
                        type="month"
                        value={monthB}
                        onChange={(e) => setMonthB(e.target.value)}
                        className="rounded-lg border border-white/34 bg-white/12 px-2 py-1 text-xs"
                      />
                    </div>
                  }
                />
                {comparison && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {[comparison.monthA, comparison.monthB].map((m) => (
                      <div key={m.month} className="rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm p-4 space-y-2 text-xs">
                        <p className="font-display text-sm font-bold text-white">{m.month}</p>
                        <p>Workouts: <strong>{m.workoutCount}</strong> ({m.totalWorkoutMins} min)</p>
                        <p>Avg. Weight: <strong>{m.avgWeightKg ?? '—'} kg</strong></p>
                        <p>Avg. Waist: <strong>{m.avgWaistCm ?? '—'} cm</strong></p>
                        <p>Avg. Protein: <strong>{m.avgProteinGrams ?? '—'} g</strong></p>
                        <p>Avg. Water: <strong>{m.avgWaterLiters ?? '—'} L</strong></p>
                        <p>Photos logged: <strong>{m.photos?.length ?? 0}</strong></p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
