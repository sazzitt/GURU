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

export function PhysicalGlowUpPage() {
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
                ? 'border-[#34A85D]/58 bg-[#E5F7EC]/30 text-[#0F4222] backdrop-blur-md'
                : 'border-white/42 bg-white/14 text-[#1A261F] backdrop-blur-md hover:bg-white/28'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-white/46 bg-[#E5F7EC]/28 backdrop-blur-md px-4 py-2.5 text-xs font-medium text-[#0F4222]">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[#F3DADA]/65 bg-[#FCF1F1]/42 backdrop-blur-md px-4 py-2.5 text-xs font-medium text-[#6D1B1B]">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="flex items-center justify-center py-16 text-sm text-[#78877F]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#3D8E66]" /> Loading Physical Glow-up…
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
                    <label className="mb-1 block text-xs font-semibold text-[#3F4E46]">Day</label>
                    <select
                      value={planForm.dayOfWeek}
                      onChange={(e) => setPlanForm((p) => ({ ...p, dayOfWeek: Number(e.target.value) }))}
                      className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm"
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
                    className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="Focus (e.g., Chest, shoulders, triceps)"
                    value={planForm.focus}
                    onChange={(e) => setPlanForm((p) => ({ ...p, focus: e.target.value }))}
                    className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm"
                  />
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={0}
                      max={240}
                      value={planForm.targetDurationMins}
                      onChange={(e) => setPlanForm((p) => ({ ...p, targetDurationMins: e.target.value }))}
                      className="w-24 rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm tabular-nums"
                    />
                    <span className="text-xs text-[#607067]">minutes</span>
                    <label className="ml-auto flex items-center gap-2 text-xs text-[#4E5D55] cursor-pointer">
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
                            ? 'border-white/44 bg-[#F0EBFE]/24 backdrop-blur-md'
                            : 'border-white/38 bg-white/12 backdrop-blur-md'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#3D8E66]">
                            {day.full}
                          </span>
                          {saved && (
                            <Badge variant={saved.isRestDay ? 'lavender' : 'sage'}>
                              {saved.isRestDay ? 'Rest' : `${saved.targetDurationMins}m`}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1.5 font-display text-sm font-semibold text-[#18211C]">
                          {saved?.title || 'Unassigned'}
                        </p>
                        <p className="text-xs text-[#78877F]">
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
                      className="rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
                    />
                    <select
                      value={sessionForm.intensity}
                      onChange={(e) => setSessionForm((p) => ({ ...p, intensity: e.target.value }))}
                      className="rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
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
                      className="col-span-2 rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      min={1}
                      max={360}
                      placeholder="Mins"
                      value={sessionForm.durationMins}
                      onChange={(e) => setSessionForm((p) => ({ ...p, durationMins: e.target.value }))}
                      className="rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>

                  <div className="space-y-2 rounded-xl border border-white/42 bg-white/12 backdrop-blur-md p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#3F4E46]">Exercises</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSessionForm((p) => ({
                            ...p,
                            exercises: [...p.exercises, { name: '', sets: 3, reps: '10', weightKg: '' }],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2F7552] cursor-pointer"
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
                          className="col-span-5 rounded-lg border border-white/44 bg-white/14 px-2 py-1.5 text-xs"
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
                          className="col-span-2 rounded-lg border border-white/44 bg-white/14 px-2 py-1.5 text-xs tabular-nums"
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
                          className="col-span-3 rounded-lg border border-white/44 bg-white/14 px-2 py-1.5 text-xs"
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
                          className="col-span-2 rounded-lg border border-white/44 bg-white/14 px-1.5 py-1.5 text-xs tabular-nums"
                        />
                      </div>
                    ))}
                  </div>

                  <textarea
                    rows={2}
                    placeholder="Session notes (optional)"
                    value={sessionForm.notes}
                    onChange={(e) => setSessionForm((p) => ({ ...p, notes: e.target.value }))}
                    className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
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
                  <p className="py-10 text-center text-xs text-[#78877F]">No sessions logged yet.</p>
                ) : (
                  <div className="space-y-3">
                    {sessions.map((s) => (
                      <div key={s.id} className="rounded-xl border border-white/38 bg-white/12 backdrop-blur-md p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Dumbbell className="h-4 w-4 text-[#2F7552]" />
                              <span className="font-display text-sm font-bold text-[#18211C]">{s.title}</span>
                              <Badge variant="sage">{s.durationMins} min</Badge>
                              <Badge variant="neutral">{s.intensity}</Badge>
                            </div>
                            <p className="mt-0.5 text-xs text-[#78877F]">{s.date}</p>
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
                              className="rounded-lg p-1.5 text-[#1E2C24] hover:bg-white/24 cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await physicalApi.deleteSession(s.id);
                                setSessions((prev) => prev.filter((x) => x.id !== s.id));
                              }}
                              className="rounded-lg p-1.5 text-[#9A3A3A] hover:bg-[#FCF1F1] cursor-pointer"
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
                                className="rounded-lg border border-white/40 bg-white/16 backdrop-blur-md px-2.5 py-1 text-xs text-[#1A261F] tabular-nums"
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
                  right={<Scale className="h-4 w-4 text-[#2F7552]" />}
                />
                <form onSubmit={handleSaveMeasurement} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <input
                    type="date"
                    value={measForm.date}
                    onChange={(e) => setMeasForm((p) => ({ ...p, date: e.target.value }))}
                    className="col-span-2 rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs sm:col-span-1"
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
                      className="rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs tabular-nums"
                    />
                  ))}
                  <Button type="submit" className="col-span-2 sm:col-span-2">Save Measurements</Button>
                </form>

                <div className="space-y-2 border-t border-[#EEF2EF] pt-3">
                  {measurements.length === 0 ? (
                    <p className="text-xs text-[#78877F]">No body measurements logged yet.</p>
                  ) : (
                    measurements.slice(0, 6).map((m) => (
                      <div key={m.id} className="flex items-center justify-between rounded-xl border border-white/38 bg-white/12 backdrop-blur-md px-3 py-2 text-xs">
                        <div className="tabular-nums">
                          <span className="font-semibold text-[#18211C]">{m.date}</span>
                          {m.weightKg != null && <span className="ml-2 text-[#4E5D55]">{m.weightKg} kg</span>}
                          {m.waistCm != null && <span className="ml-2 text-[#78877F]">Waist {m.waistCm} cm</span>}
                          {m.chestCm != null && <span className="ml-2 text-[#78877F]">Chest {m.chestCm} cm</span>}
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await physicalApi.deleteMeasurement(m.id);
                            setMeasurements((prev) => prev.filter((x) => x.id !== m.id));
                          }}
                          className="text-[#9A3A3A] hover:underline cursor-pointer"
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
                  right={<Droplets className="h-4 w-4 text-[#467FC0]" />}
                />
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-medium tabular-nums">
                    <span>Protein: {nutritionForm.proteinGrams} / {nutritionForm.proteinGoal} g</span>
                    <span className="text-[#2F7552]">{proteinPct}%</span>
                  </div>
                  <ProgressBar value={proteinPct} variant="sage" />
                  <div className="flex justify-between pt-2 text-xs font-medium tabular-nums">
                    <span>Water: {nutritionForm.waterLiters} / {nutritionForm.waterGoal} L</span>
                    <span className="text-[#3467A3]">{waterPct}%</span>
                  </div>
                  <ProgressBar value={waterPct} variant="skysoft" />
                </div>

                <form onSubmit={handleSaveNutrition} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="text-xs text-[#4E5D55]">
                      Protein (g)
                      <input
                        type="number"
                        value={nutritionForm.proteinGrams}
                        onChange={(e) => setNutritionForm((p) => ({ ...p, proteinGrams: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm tabular-nums"
                      />
                    </label>
                    <label className="text-xs text-[#4E5D55]">
                      Water (L)
                      <input
                        type="number"
                        step="0.1"
                        value={nutritionForm.waterLiters}
                        onChange={(e) => setNutritionForm((p) => ({ ...p, waterLiters: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm tabular-nums"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-[#43524A]">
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
                  <p className="text-[11px] text-[#78877F]">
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
                    className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm"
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
                    className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-sm"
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
                  right={<Sparkles className="h-4 w-4 text-[#3D8E66]" />}
                />
                {['AM', 'PM', 'WEEKLY'].map((period) => {
                  const list = groomingItems.filter((i) => i.period === period);
                  return (
                    <div key={period} className="mb-4 last:mb-0">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#8B9891]">
                        {period}
                      </p>
                      {list.length === 0 ? (
                        <p className="text-xs text-[#78877F]">No {period} steps added yet.</p>
                      ) : (
                        <ul className="space-y-2">
                          {list.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-white/38 bg-white/12 backdrop-blur-md px-3.5 py-2.5"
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
                                    item.completed ? 'text-[#61756A] line-through' : 'text-[#18211C]'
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
                                className="text-[#9A3A3A] hover:underline cursor-pointer"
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
                    right={<Lock className="h-4 w-4 text-[#2F7552]" />}
                  />
                  <form onSubmit={handleUploadPhoto} className="space-y-3">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                      className="w-full rounded-xl border border-dashed border-white/46 bg-white/12 backdrop-blur-md p-3 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="date"
                        value={photoMeta.date}
                        onChange={(e) => setPhotoMeta((p) => ({ ...p, date: e.target.value }))}
                        className="rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
                      />
                      <select
                        value={photoMeta.pose}
                        onChange={(e) => setPhotoMeta((p) => ({ ...p, pose: e.target.value }))}
                        className="rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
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
                      className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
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
                    right={<Camera className="h-4 w-4 text-[#3D8E66]" />}
                  />
                  {photos.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#78877F]">No progress photos uploaded yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {photos.map((photo) => (
                        <div key={photo.id} className="overflow-hidden rounded-xl border border-white/38 bg-white/12 backdrop-blur-md">
                          <img
                            src={photo.url}
                            alt={photo.caption || `${photo.pose} ${photo.date}`}
                            className="h-44 w-full object-cover"
                          />
                          <div className="flex items-center justify-between gap-2 p-2.5 text-xs">
                            <div>
                              <p className="font-semibold text-[#18211C]">{photo.date} · {photo.pose}</p>
                              {photo.caption && <p className="text-[#607067]">{photo.caption}</p>}
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await physicalApi.deletePhoto(photo.id);
                                setPhotos((prev) => prev.filter((x) => x.id !== photo.id));
                              }}
                              className="rounded-lg p-1.5 text-[#9A3A3A] hover:bg-[#FCF1F1] cursor-pointer"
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
                        className="rounded-lg border border-white/44 bg-white/14 px-2 py-1 text-xs"
                      />
                      <span className="text-xs text-[#78877F]">vs</span>
                      <input
                        type="month"
                        value={monthB}
                        onChange={(e) => setMonthB(e.target.value)}
                        className="rounded-lg border border-white/44 bg-white/14 px-2 py-1 text-xs"
                      />
                    </div>
                  }
                />
                {comparison && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {[comparison.monthA, comparison.monthB].map((m) => (
                      <div key={m.month} className="rounded-xl border border-white/38 bg-white/12 backdrop-blur-md p-4 space-y-2 text-xs">
                        <p className="font-display text-sm font-bold text-[#18211C]">{m.month}</p>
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
