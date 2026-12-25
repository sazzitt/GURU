import { useCallback, useEffect, useState } from 'react';
import {
  BookMarked,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { collegeApi } from '../lib/learningApi.js';
import { useGamificationToast } from '../context/GamificationToastContext.jsx';
import { getLocalTodayIso } from '../lib/habitConstants.js';

const TABS = [
  { id: 'subjects', label: 'Semesters & Topics' },
  { id: 'study', label: 'Study Timer & Logs' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'deadlines', label: 'Assignments & Exams' },
  { id: 'revision', label: 'Revision Checklist' },
];

export function CollegeSemesterPage() {
  const today = getLocalTodayIso('Asia/Kolkata');
  const { notifyGamification } = useGamificationToast();

  const [tab, setTab] = useState('subjects');
  const [data, setData] = useState({
    semesters: [],
    subjects: [],
    attendance: [],
    studySessions: [],
    assignments: [],
    exams: [],
    summary: {
      totalTopics: 0,
      completedTopics: 0,
      overallProgressPct: 0,
      totalStudyMins: 0,
      upcomingExamsCount: 0,
      pendingAssignmentsCount: 0,
    },
  });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Forms
  const [semForm, setSemForm] = useState({ name: '', targetGpa: '9.0' });
  const [subForm, setSubForm] = useState({ semesterId: '', code: '', title: '', credits: 4 });
  const [chapterInput, setChapterInput] = useState({});
  const [topicInput, setTopicInput] = useState({});
  const [attForm, setAttForm] = useState({ subjectId: '', date: today, status: 'PRESENT' });
  const [assignForm, setAssignForm] = useState({ subjectId: '', title: '', dueDate: today, priority: 'Medium' });
  const [examForm, setExamForm] = useState({ subjectId: '', title: '', examDate: today, examTime: '09:30 AM', room: '' });

  // Live study timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSecs, setTimerSecs] = useState(0);
  const [timerSubjectId, setTimerSubjectId] = useState('');
  const [timerNotes, setTimerNotes] = useState('');
  const [manualMins, setManualMins] = useState(45);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  };

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await collegeApi.getOverview();
      setData(res);
      if (res.semesters?.[0] && !subForm.semesterId) {
        setSubForm((p) => ({ ...p, semesterId: res.semesters[0].id }));
      }
      if (res.subjects?.[0]) {
        const firstId = res.subjects[0].id;
        setAttForm((p) => (p.subjectId ? p : { ...p, subjectId: firstId }));
        setAssignForm((p) => (p.subjectId ? p : { ...p, subjectId: firstId }));
        setExamForm((p) => (p.subjectId ? p : { ...p, subjectId: firstId }));
        setTimerSubjectId((p) => p || firstId);
      }
    } catch (err) {
      setError(err.message || 'Could not load college overview.');
    } finally {
      setLoading(false);
    }
  }, [subForm.semesterId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = setInterval(() => setTimerSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const formatTimer = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
  };

  const revisionTopics = data.subjects.flatMap((subj) =>
    (subj.chapters || []).flatMap((ch) =>
      (ch.topics || [])
        .filter((t) => t.needsRevision)
        .map((t) => ({ ...t, subjectCode: subj.code, chapterTitle: ch.title }))
    )
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pillar 03 · Academic Progress"
        title="College & Semester"
        description="Task-based syllabus progress, lecture attendance, live study timer (+15 XP per session), assignments, exams, and revision tracking."
        badge={<Badge variant="lavender">MySQL &amp; XP Connected</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={GraduationCap}
          label="Syllabus Progress"
          value={`${data.summary.overallProgressPct}%`}
          meta={`${data.summary.completedTopics}/${data.summary.totalTopics} topics completed`}
          accent="lavender"
        />
        <StatCard
          icon={Clock}
          label="Total Study Time"
          value={`${(data.summary.totalStudyMins / 60).toFixed(1)} hrs`}
          meta={`${data.studySessions.length} sessions logged`}
          accent="skysoft"
        />
        <StatCard
          icon={BookMarked}
          label="Pending Assignments"
          value={data.summary.pendingAssignmentsCount}
          meta="Across enrolled subjects"
          accent="sage"
        />
        <StatCard
          icon={CalendarClock}
          label="Exams Scheduled"
          value={data.summary.upcomingExamsCount}
          meta={`${revisionTopics.filter((t) => !t.revised).length} topic(s) need revision`}
          accent="neutral"
        />
      </div>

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
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#3D8E66]" /> Loading semester data…
        </Card>
      ) : (
        <>
          {/* TAB 1: Semesters, Subjects, Chapters & Topics */}
          {tab === 'subjects' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card>
                  <SectionHeader title="Create Semester" subtitle="Manage your active term" />
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await collegeApi.createSemester({
                        name: semForm.name,
                        targetGpa: semForm.targetGpa ? Number(semForm.targetGpa) : null,
                      });
                      setSemForm({ name: '', targetGpa: '9.0' });
                      flash('Semester created.');
                      await loadOverview();
                    }}
                    className="flex flex-wrap gap-2"
                  >
                    <input
                      required
                      placeholder="e.g., Semester IV · 2026"
                      value={semForm.name}
                      onChange={(e) => setSemForm((p) => ({ ...p, name: e.target.value }))}
                      className="flex-1 rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Target GPA"
                      value={semForm.targetGpa}
                      onChange={(e) => setSemForm((p) => ({ ...p, targetGpa: e.target.value }))}
                      className="w-24 rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs tabular-nums"
                    />
                    <Button type="submit" size="sm">
                      <Plus className="h-3.5 w-3.5" /> Add
                    </Button>
                  </form>
                </Card>

                <Card>
                  <SectionHeader title="Add Subject" subtitle="Attach to a semester" />
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!subForm.semesterId) return;
                      await collegeApi.createSubject({
                        semesterId: subForm.semesterId,
                        code: subForm.code,
                        title: subForm.title,
                        credits: Number(subForm.credits) || 4,
                      });
                      setSubForm((p) => ({ ...p, code: '', title: '' }));
                      flash('Subject added.');
                      await loadOverview();
                    }}
                    className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                  >
                    <select
                      value={subForm.semesterId}
                      onChange={(e) => setSubForm((p) => ({ ...p, semesterId: e.target.value }))}
                      className="rounded-xl border border-white/44 bg-white/14 px-2 py-2 text-xs"
                    >
                      <option value="">Semester</option>
                      {data.semesters.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                    <input
                      required
                      placeholder="Code (CS 204)"
                      value={subForm.code}
                      onChange={(e) => setSubForm((p) => ({ ...p, code: e.target.value }))}
                      className="rounded-xl border border-white/44 bg-white/14 px-2.5 py-2 text-xs"
                    />
                    <input
                      required
                      placeholder="Subject title"
                      value={subForm.title}
                      onChange={(e) => setSubForm((p) => ({ ...p, title: e.target.value }))}
                      className="rounded-xl border border-white/44 bg-white/14 px-2.5 py-2 text-xs"
                    />
                    <Button type="submit" size="sm">Add Subject</Button>
                  </form>
                </Card>
              </div>

              {data.subjects.length === 0 ? (
                <Card className="py-10 text-center text-xs text-[#78877F]">
                  Create a semester and add subjects to begin tracking chapters, topics, and study sessions.
                </Card>
              ) : (
                <div className="space-y-4">
                  {data.subjects.map((subject) => (
                    <Card key={subject.id} className="space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={subject.accent || 'sage'}>{subject.code}</Badge>
                            <h3 className="font-display text-base font-bold text-[#18211C]">{subject.title}</h3>
                            <span className="text-xs text-[#78877F]">{subject.credits} credits</span>
                          </div>
                          <p className="mt-1 text-xs text-[#607067] tabular-nums">
                            {subject.stats.completedTopics}/{subject.stats.totalTopics} topics completed ·
                            Attendance: {subject.stats.attendancePct !== null ? `${subject.stats.attendancePct}%` : '—'} ·
                            Study: {subject.stats.studyMinutes} min
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await collegeApi.deleteSubject(subject.id);
                            await loadOverview();
                          }}
                          className="text-xs text-[#9A3A3A] hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>

                      <ProgressBar value={subject.stats.progressPct} variant={subject.accent || 'sage'} />

                      {/* Chapters */}
                      <div className="space-y-3">
                        {(subject.chapters || []).map((ch) => (
                          <div key={ch.id} className="rounded-xl border border-white/38 bg-white/12 backdrop-blur-md p-3.5 space-y-2">
                            <p className="text-xs font-bold text-[#18211C]">{ch.title}</p>
                            <ul className="space-y-1.5">
                              {(ch.topics || []).map((topic) => (
                                <li key={topic.id} className="flex items-center justify-between gap-2 text-xs">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await collegeApi.updateTopic(topic.id, { completed: !topic.completed });
                                      await loadOverview();
                                    }}
                                    className="flex flex-1 items-center gap-2 text-left cursor-pointer"
                                  >
                                    <span
                                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                        topic.completed
                                          ? 'border-[#3D8E66] bg-[#3D8E66] text-white'
                                          : 'border-white/55 bg-white/22'
                                      }`}
                                    >
                                      {topic.completed && <Check className="h-3 w-3" />}
                                    </span>
                                    <span className={topic.completed ? 'line-through text-[#78877F]' : 'text-[#18211C]'}>
                                      {topic.title}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await collegeApi.updateTopic(topic.id, { needsRevision: !topic.needsRevision });
                                      await loadOverview();
                                    }}
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                      topic.needsRevision
                                        ? 'border-[#CFC1F5]/60 bg-[#F0EBFE]/30 text-[#34216F] backdrop-blur-md'
                                        : 'border-white/40 bg-white/14 text-[#202E26]'
                                    }`}
                                  >
                                    {topic.needsRevision ? 'Revise' : 'Flag rev'}
                                  </button>
                                </li>
                              ))}
                            </ul>
                            <form
                              onSubmit={async (e) => {
                                e.preventDefault();
                                const title = topicInput[ch.id]?.trim();
                                if (!title) return;
                                await collegeApi.createTopic(ch.id, { title });
                                setTopicInput((p) => ({ ...p, [ch.id]: '' }));
                                await loadOverview();
                              }}
                              className="flex gap-2 pt-1"
                            >
                              <input
                                placeholder="Add topic..."
                                value={topicInput[ch.id] || ''}
                                onChange={(e) => setTopicInput((p) => ({ ...p, [ch.id]: e.target.value }))}
                                className="flex-1 rounded-lg border border-white/44 bg-white/14 px-2.5 py-1 text-xs"
                              />
                              <Button size="sm" variant="secondary" type="submit">Add</Button>
                            </form>
                          </div>
                        ))}

                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const title = chapterInput[subject.id]?.trim();
                            if (!title) return;
                            await collegeApi.createChapter(subject.id, { title });
                            setChapterInput((p) => ({ ...p, [subject.id]: '' }));
                            await loadOverview();
                          }}
                          className="flex gap-2"
                        >
                          <input
                            placeholder="New chapter name..."
                            value={chapterInput[subject.id] || ''}
                            onChange={(e) => setChapterInput((p) => ({ ...p, [subject.id]: e.target.value }))}
                            className="flex-1 rounded-xl border border-white/44 bg-white/14 px-3 py-1.5 text-xs"
                          />
                          <Button size="sm" variant="soft" type="submit">+ Chapter</Button>
                        </form>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Study Timer & Logs */}
          {tab === 'study' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-5 space-y-4">
                <SectionHeader title="Live Study Timer" subtitle="Completing a session awards +15 XP" />
                <div className="rounded-2xl border border-white/46 bg-[#E5F7EC]/24 backdrop-blur-md py-8 text-center">
                  <p className="font-display text-4xl font-bold tracking-tight text-[#1F5C3F] tabular-nums">
                    {formatTimer(timerSecs)}
                  </p>
                  <div className="mt-5 flex justify-center gap-2">
                    <Button size="sm" onClick={() => setTimerRunning((r) => !r)}>
                      {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {timerRunning ? 'Pause' : 'Start'}
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => { setTimerRunning(false); setTimerSecs(0); }}>
                      <RotateCcw className="h-3.5 w-3.5" /> Reset
                    </Button>
                  </div>
                </div>
                <select
                  value={timerSubjectId}
                  onChange={(e) => setTimerSubjectId(e.target.value)}
                  className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
                >
                  <option value="">Select subject...</option>
                  {data.subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.code} — {s.title}</option>
                  ))}
                </select>
                <input
                  placeholder="Notes (what you studied)"
                  value={timerNotes}
                  onChange={(e) => setTimerNotes(e.target.value)}
                  className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
                />
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    disabled={!timerSubjectId || timerSecs < 60}
                    onClick={async () => {
                      const mins = Math.max(1, Math.round(timerSecs / 60));
                      const res = await collegeApi.createStudySession({
                        subjectId: timerSubjectId,
                        date: today,
                        durationMins: mins,
                        mode: 'TIMER',
                        notes: timerNotes || null,
                      });
                      notifyGamification(res.gamification);
                      setTimerRunning(false);
                      setTimerSecs(0);
                      setTimerNotes('');
                      flash(`Saved ${mins}m timer session.`);
                      await loadOverview();
                    }}
                  >
                    Save Timer Session
                  </Button>
                </div>

                <div className="border-t border-[#EEF2EF] pt-3 flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={600}
                    value={manualMins}
                    onChange={(e) => setManualMins(e.target.value)}
                    className="w-20 rounded-xl border border-[#DCE3DF] px-2.5 py-1.5 text-xs tabular-nums"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!timerSubjectId}
                    onClick={async () => {
                      const res = await collegeApi.createStudySession({
                        subjectId: timerSubjectId,
                        date: today,
                        durationMins: Number(manualMins) || 30,
                        mode: 'MANUAL',
                        notes: timerNotes || null,
                      });
                      notifyGamification(res.gamification);
                      flash('Manual study session logged.');
                      await loadOverview();
                    }}
                  >
                    Log Manual (min)
                  </Button>
                </div>
              </Card>

              <Card className="lg:col-span-7">
                <SectionHeader title="Recent Study Sessions" subtitle={`${data.studySessions.length} logged`} />
                <ul className="space-y-2">
                  {data.studySessions.length === 0 ? (
                    <li className="py-8 text-center text-xs text-[#78877F]">No study sessions logged yet.</li>
                  ) : (
                    data.studySessions.map((s) => {
                      const subj = data.subjects.find((x) => x.id === s.subjectId);
                      return (
                        <li key={s.id} className="flex items-center justify-between rounded-xl border border-white/38 bg-white/12 backdrop-blur-md px-3.5 py-2.5 text-xs">
                          <div>
                            <p className="font-semibold text-[#18211C]">
                              {subj ? `${subj.code} · ${subj.title}` : 'Subject'} — {s.durationMins} min
                            </p>
                            <p className="text-[#78877F]">{s.date} · {s.mode}{s.notes ? ` · ${s.notes}` : ''}</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await collegeApi.deleteStudySession(s.id);
                              await loadOverview();
                            }}
                            className="text-[#9A3A3A] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              </Card>
            </div>
          )}

          {/* TAB 3: Attendance */}
          {tab === 'attendance' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-5">
                <SectionHeader title="Mark Lecture Attendance" subtitle="Cancelled lectures are excluded from %" />
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!attForm.subjectId) return;
                    await collegeApi.createAttendance(attForm);
                    flash('Attendance recorded.');
                    await loadOverview();
                  }}
                  className="space-y-3"
                >
                  <select
                    value={attForm.subjectId}
                    onChange={(e) => setAttForm((p) => ({ ...p, subjectId: e.target.value }))}
                    className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
                  >
                    <option value="">Select subject...</option>
                    {data.subjects.map((s) => (
                      <option key={s.id} value={s.id}>{s.code} — {s.title}</option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={attForm.date}
                      onChange={(e) => setAttForm((p) => ({ ...p, date: e.target.value }))}
                      className="rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
                    />
                    <select
                      value={attForm.status}
                      onChange={(e) => setAttForm((p) => ({ ...p, status: e.target.value }))}
                      className="rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
                    >
                      <option value="PRESENT">Present</option>
                      <option value="ABSENT">Absent</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </div>
                  <Button type="submit" className="w-full">Save Attendance</Button>
                </form>
              </Card>

              <Card className="lg:col-span-7 space-y-3">
                <SectionHeader title="Subject-wise Attendance" subtitle="Live percentage per subject" />
                {data.subjects.map((s) => (
                  <div key={s.id} className="space-y-1.5 rounded-xl border border-white/38 bg-white/12 backdrop-blur-md p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#18211C]">{s.code} · {s.title}</span>
                      <span className="font-bold text-[#2F7552] tabular-nums">
                        {s.stats.attendancePct !== null ? `${s.stats.attendancePct}% (${s.stats.presentCount}/${s.stats.totalClasses})` : 'No lectures'}
                      </span>
                    </div>
                    <ProgressBar value={s.stats.attendancePct ?? 0} variant="sage" height="h-1.5" />
                  </div>
                ))}
              </Card>
            </div>
          )}

          {/* TAB 4: Assignments & Exams */}
          {tab === 'deadlines' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card className="space-y-3">
                <SectionHeader title="Assignment Deadlines" subtitle="Track submissions" />
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!assignForm.subjectId) return;
                    await collegeApi.createAssignment(assignForm);
                    setAssignForm((p) => ({ ...p, title: '' }));
                    flash('Assignment added.');
                    await loadOverview();
                  }}
                  className="grid grid-cols-2 gap-2"
                >
                  <select
                    value={assignForm.subjectId}
                    onChange={(e) => setAssignForm((p) => ({ ...p, subjectId: e.target.value }))}
                    className="rounded-xl border border-white/44 bg-white/14 px-2 py-2 text-xs"
                  >
                    <option value="">Subject</option>
                    {data.subjects.map((s) => (
                      <option key={s.id} value={s.id}>{s.code}</option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={assignForm.dueDate}
                    onChange={(e) => setAssignForm((p) => ({ ...p, dueDate: e.target.value }))}
                    className="rounded-xl border border-white/44 bg-white/14 px-2 py-2 text-xs"
                  />
                  <input
                    required
                    placeholder="Assignment title"
                    value={assignForm.title}
                    onChange={(e) => setAssignForm((p) => ({ ...p, title: e.target.value }))}
                    className="col-span-2 rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
                  />
                  <Button type="submit" size="sm" className="col-span-2">Add Assignment</Button>
                </form>

                <ul className="space-y-2 pt-2">
                  {data.assignments.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/38 bg-white/12 backdrop-blur-md px-3 py-2 text-xs">
                      <div>
                        <p className="font-semibold text-[#18211C]">{a.title}</p>
                        <p className="text-[#78877F]">Due {a.dueDate}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            const nextStatus = a.status === 'SUBMITTED' ? 'PENDING' : 'SUBMITTED';
                            await collegeApi.updateAssignment(a.id, { status: nextStatus });
                            await loadOverview();
                          }}
                          className="cursor-pointer"
                        >
                          <Badge variant={a.status === 'SUBMITTED' ? 'sage' : 'lavender'}>{a.status}</Badge>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await collegeApi.deleteAssignment(a.id);
                            await loadOverview();
                          }}
                          className="text-[#9A3A3A] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="space-y-3">
                <SectionHeader title="Exam Timetable" subtitle="Keep upcoming exam dates visible" />
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!examForm.subjectId) return;
                    await collegeApi.createExam(examForm);
                    setExamForm((p) => ({ ...p, title: '', room: '' }));
                    flash('Exam scheduled.');
                    await loadOverview();
                  }}
                  className="grid grid-cols-2 gap-2"
                >
                  <select
                    value={examForm.subjectId}
                    onChange={(e) => setExamForm((p) => ({ ...p, subjectId: e.target.value }))}
                    className="rounded-xl border border-white/44 bg-white/14 px-2 py-2 text-xs"
                  >
                    <option value="">Subject</option>
                    {data.subjects.map((s) => (
                      <option key={s.id} value={s.id}>{s.code}</option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={examForm.examDate}
                    onChange={(e) => setExamForm((p) => ({ ...p, examDate: e.target.value }))}
                    className="rounded-xl border border-white/44 bg-white/14 px-2 py-2 text-xs"
                  />
                  <input
                    required
                    placeholder="Exam title (e.g., Midterm)"
                    value={examForm.title}
                    onChange={(e) => setExamForm((p) => ({ ...p, title: e.target.value }))}
                    className="rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
                  />
                  <input
                    placeholder="Time / Room"
                    value={examForm.examTime}
                    onChange={(e) => setExamForm((p) => ({ ...p, examTime: e.target.value }))}
                    className="rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
                  />
                  <Button type="submit" size="sm" className="col-span-2">Add Exam</Button>
                </form>

                <ul className="space-y-2 pt-2">
                  {data.exams.map((ex) => (
                    <li key={ex.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/38 bg-white/12 backdrop-blur-md px-3 py-2 text-xs">
                      <div>
                        <p className="font-semibold text-[#18211C]">{ex.title}</p>
                        <p className="text-[#78877F]">{ex.examDate}{ex.examTime ? ` · ${ex.examTime}` : ''}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await collegeApi.deleteExam(ex.id);
                          await loadOverview();
                        }}
                        className="text-[#9A3A3A] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}

          {/* TAB 5: Revision Checklist */}
          {tab === 'revision' && (
            <Card>
              <SectionHeader
                title="Revision Checklist"
                subtitle="Topics flagged for review across all subjects"
              />
              {revisionTopics.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#78877F]">
                  Flag any topic inside “Semesters & Topics” with “Flag rev” to track revision here.
                </p>
              ) : (
                <ul className="space-y-2">
                  {revisionTopics.map((topic) => (
                    <li key={topic.id} className="flex items-center justify-between rounded-xl border border-white/44 bg-[#F0EBFE]/24 backdrop-blur-md px-3.5 py-2.5 text-xs">
                      <div>
                        <p className="font-semibold text-[#18211C]">{topic.title}</p>
                        <p className="text-[#6651AD]">{topic.subjectCode} · {topic.chapterTitle}</p>
                      </div>
                      <Button
                        size="sm"
                        variant={topic.revised ? 'soft' : 'lavender'}
                        onClick={async () => {
                          await collegeApi.updateTopic(topic.id, { revised: !topic.revised });
                          await loadOverview();
                        }}
                      >
                        {topic.revised ? 'Revised ✓' : 'Mark Revised'}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
