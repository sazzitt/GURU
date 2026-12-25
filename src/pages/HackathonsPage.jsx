import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Flag,
  Loader2,
  Medal,
  Plus,
  Rocket,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { HackathonModal } from '../components/hackathons/HackathonModal.jsx';
import { hackathonsApi } from '../lib/hackathonsApi.js';
import { getLocalTodayIso } from '../lib/habitConstants.js';

const FILTER_TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'UPCOMING', label: 'Upcoming' },
  { id: 'REGISTERED', label: 'Registered' },
  { id: 'IN_PROGRESS', label: 'In Progress' },
  { id: 'WON', label: 'Won' },
  { id: 'FINALIST', label: 'Finalist' },
  { id: 'ELIMINATED', label: 'Out / Eliminated' },
];

const STATUS_BADGE = {
  UPCOMING: { variant: 'skysoft', label: 'Upcoming' },
  REGISTERED: { variant: 'lavender', label: 'Registered' },
  IN_PROGRESS: { variant: 'amber', label: 'In Progress' },
  WON: { variant: 'sage', label: 'Won' },
  FINALIST: { variant: 'lavender', label: 'Finalist' },
  ELIMINATED: { variant: 'rose', label: 'Eliminated' },
  WITHDRAWN: { variant: 'neutral', label: 'Withdrawn' },
};

function getDeadlineLabel(deadlineIso, todayIso, status) {
  if (status === 'WON' || status === 'FINALIST' || status === 'ELIMINATED' || status === 'WITHDRAWN') {
    return null;
  }
  const d1 = new Date(`${todayIso}T00:00:00Z`);
  const d2 = new Date(`${deadlineIso}T00:00:00Z`);
  const diff = Math.round((d2 - d1) / 86400000);
  if (diff < 0) return { text: `Deadline passed (${Math.abs(diff)}d ago)`, variant: 'neutral' };
  if (diff === 0) return { text: 'Due Today!', variant: 'rose' };
  if (diff === 1) return { text: '1 day left', variant: 'amber' };
  if (diff <= 5) return { text: `${diff} days left`, variant: 'amber' };
  return { text: `${diff} days left`, variant: 'sage' };
}

export function HackathonsPage() {
  const todayIso = getLocalTodayIso('Asia/Kolkata');

  const [hackathons, setHackathons] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    upcoming: 0,
    registered: 0,
    won: 0,
    finalist: 0,
    eliminated: 0,
    openDeadlines: 0,
  });
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const loadHackathons = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await hackathonsApi.list(filter === 'ALL' ? undefined : filter);
      setHackathons(res.hackathons || []);
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      setError(err.message || 'Could not load hackathons.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadHackathons();
  }, [loadHackathons]);

  const handleSave = async (payload) => {
    if (editing) {
      await hackathonsApi.update(editing.id, payload);
    } else {
      await hackathonsApi.create(payload);
    }
    setEditing(null);
    await loadHackathons();
  };

  const handleDelete = async (id) => {
    await hackathonsApi.remove(id);
    await loadHackathons();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Competitions & Build Log"
        title="Hackathons"
        description="Track hackathon names, registration deadlines, round-by-round progress, and final outcomes — win rank or exit round."
        badge={<Badge variant="sage">Synced with Calendar</Badge>}
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Hackathon
          </Button>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <StatCard
          icon={Rocket}
          label="Total Tracked"
          value={summary.total}
          meta={`${summary.registered} active / registered`}
          accent="skysoft"
        />
        <StatCard
          icon={CalendarClock}
          label="Open Deadlines"
          value={summary.openDeadlines}
          meta={`${summary.upcoming} upcoming`}
          accent="lavender"
        />
        <StatCard
          icon={Trophy}
          label="Wins"
          value={summary.won}
          meta={`${summary.finalist} finalist(s)`}
          accent="sage"
        />
        <StatCard
          icon={Flag}
          label="Out / Eliminated"
          value={summary.eliminated}
          meta="Tracked for learnings"
          accent="neutral"
        />
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {FILTER_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              filter === t.id
                ? 'glass-pill-active'
                : 'border-white/44 bg-white/16 text-[#1A261F] backdrop-blur-md hover:bg-white/32'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-2xl border border-[#F3DADA]/65 bg-[#FCF1F1]/45 backdrop-blur-md px-4 py-2.5 text-xs text-[#6D1B1B]">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="flex items-center justify-center py-20 text-sm text-[#57675E]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#27894A]" /> Loading hackathons…
        </Card>
      ) : hackathons.length === 0 ? (
        <Card className="py-14 text-center space-y-3">
          <Trophy className="mx-auto h-8 w-8 text-[#57675E] opacity-70" />
          <p className="font-display text-base font-bold text-[#16201B]">
            No hackathons tracked yet
          </p>
          <p className="mx-auto max-w-md text-xs text-[#57675E]">
            Add any hackathon with its registration deadline — and later update your final result like &ldquo;Won · 1st Place&rdquo; or &ldquo;Out in Round 1&rdquo;.
          </p>
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" /> Add your first hackathon
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {hackathons.map((h) => {
            const st = STATUS_BADGE[h.status] || STATUS_BADGE.UPCOMING;
            const deadlineInfo = getDeadlineLabel(h.registrationDeadline, todayIso, h.status);
            const tint =
              h.status === 'WON'
                ? 'sage'
                : h.status === 'FINALIST'
                ? 'lavender'
                : h.status === 'ELIMINATED'
                ? 'default'
                : 'skysoft';

            return (
              <Card key={h.id} hover tint={tint} className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  {/* Top Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={st.variant} dot>
                          {st.label}
                        </Badge>
                        <Badge variant="neutral">{h.mode}</Badge>
                        {deadlineInfo && (
                          <Badge variant={deadlineInfo.variant}>{deadlineInfo.text}</Badge>
                        )}
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-[#16201B] leading-snug">
                        {h.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#526259]">
                        {[h.organizer, h.teamName ? `Team: ${h.teamName}` : null]
                          .filter(Boolean)
                          .join(' · ') || 'Personal entry'}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(h);
                          setModalOpen(true);
                        }}
                        title="Edit / Update Result"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/18 border border-white/46 backdrop-blur-md text-[#1E2C24] hover:bg-white/38 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(h.id)}
                        title="Delete hackathon"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/18 border border-white/46 backdrop-blur-md text-[#7F1D1D] hover:bg-[#FCF1F1]/45 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Prominent Final Result Banner */}
                  {(h.status === 'WON' || h.status === 'FINALIST' || h.status === 'ELIMINATED') && (
                    <div
                      className={`glass-tile rounded-2xl p-3 text-xs ${
                        h.status === 'WON'
                          ? 'bg-[#E2F7E9]/32 text-[#0F4222]'
                          : h.status === 'FINALIST'
                          ? 'bg-[#EFE9FE]/32 text-[#34216F]'
                          : 'bg-[#FDECEC]/36 text-[#6D1B1B]'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold">
                        {h.status === 'WON' ? (
                          <Trophy className="h-4 w-4 shrink-0" />
                        ) : h.status === 'FINALIST' ? (
                          <Medal className="h-4 w-4 shrink-0" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0" />
                        )}
                        <span>
                          {h.status === 'WON'
                            ? `Winner${h.resultRank ? ` · ${h.resultRank}` : ''}${h.prize ? ` (${h.prize})` : ''}`
                            : h.status === 'FINALIST'
                            ? `Finalist${h.resultRank ? ` · ${h.resultRank}` : ''}`
                            : `Out${h.eliminatedRound ? ` in ${h.eliminatedRound}` : ''}`}
                        </span>
                      </div>
                      {h.resultNote && (
                        <p className="mt-1 opacity-90">{h.resultNote}</p>
                      )}
                    </div>
                  )}

                  {/* Deadlines */}
                  <div className="flex flex-wrap gap-4 text-xs text-[#3E4E45] tabular-nums">
                    <span>
                      <strong className="text-[#16201B]">Reg Deadline:</strong>{' '}
                      {h.registrationDeadline}
                      {h.registrationTime ? ` · ${h.registrationTime}` : ''}
                    </span>
                    {h.eventDate && (
                      <span>
                        <strong className="text-[#16201B]">Event:</strong> {h.eventDate}
                      </span>
                    )}
                  </div>

                  {/* Round-by-Round Pills */}
                  {Array.isArray(h.rounds) && h.rounds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {h.rounds.map((r) => (
                        <span
                          key={r.id}
                          className={`inline-flex items-center gap-1 rounded-full border border-white/70 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-sm ${
                            r.status === 'CLEARED'
                              ? 'bg-[#E2F7E9]/36 text-[#0F4222]'
                              : r.status === 'OUT'
                              ? 'bg-[#FDECEC]/40 text-[#6D1B1B]'
                              : 'bg-white/18 text-[#1E2C24]'
                          }`}
                        >
                          {r.status === 'CLEARED' && <CheckCircle2 className="h-3 w-3" />}
                          {r.status === 'OUT' && <XCircle className="h-3 w-3" />}
                          {r.name}
                        </span>
                      ))}
                    </div>
                  )}

                  {h.notes && (
                    <p className="text-xs leading-relaxed text-[#4F6057]">{h.notes}</p>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/50 pt-3">
                  {h.registrationUrl ? (
                    <a
                      href={h.registrationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#255A94] hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Registration Link
                    </a>
                  ) : (
                    <span className="text-[11px] text-[#5E6E65]">No link added</span>
                  )}

                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditing(h);
                      setModalOpen(true);
                    }}
                  >
                    Update Final Status
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <HackathonModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
        initial={editing}
        defaultDate={todayIso}
      />
    </div>
  );
}
