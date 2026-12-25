import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Plus, Trash2, X } from 'lucide-react';
import { Button } from '../ui/Button.jsx';

const STATUS_OPTIONS = [
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'REGISTERED', label: 'Registered' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'WON', label: 'Won 🏆' },
  { value: 'FINALIST', label: 'Finalist' },
  { value: 'ELIMINATED', label: 'Out / Eliminated' },
  { value: 'WITHDRAWN', label: 'Skipped / Withdrawn' },
];

export function HackathonModal({ open, onClose, onSave, initial = null, defaultDate }) {
  const isEdit = Boolean(initial);

  const [form, setForm] = useState({
    name: '',
    organizer: '',
    mode: 'ONLINE',
    location: '',
    teamName: '',
    registrationDeadline: defaultDate,
    registrationTime: '23:59',
    eventDate: '',
    registrationUrl: '',
    status: 'UPCOMING',
    resultRank: '',
    eliminatedRound: '',
    prize: '',
    resultNote: '',
    notes: '',
    rounds: [],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initial) {
      setForm({
        name: initial.name || '',
        organizer: initial.organizer || '',
        mode: initial.mode || 'ONLINE',
        location: initial.location || '',
        teamName: initial.teamName || '',
        registrationDeadline: initial.registrationDeadline || defaultDate,
        registrationTime: initial.registrationTime || '',
        eventDate: initial.eventDate || '',
        registrationUrl: initial.registrationUrl || '',
        status: initial.status || 'UPCOMING',
        resultRank: initial.resultRank || '',
        eliminatedRound: initial.eliminatedRound || '',
        prize: initial.prize || '',
        resultNote: initial.resultNote || '',
        notes: initial.notes || '',
        rounds: Array.isArray(initial.rounds) ? initial.rounds : [],
      });
    } else {
      setForm({
        name: '',
        organizer: '',
        mode: 'ONLINE',
        location: '',
        teamName: '',
        registrationDeadline: defaultDate,
        registrationTime: '23:59',
        eventDate: '',
        registrationUrl: '',
        status: 'UPCOMING',
        resultRank: '',
        eliminatedRound: '',
        prize: '',
        resultNote: '',
        notes: '',
        rounds: [],
      });
    }
  }, [open, initial, defaultDate]);

  if (!open) return null;

  const addRound = () => {
    const nextNum = form.rounds.length + 1;
    setForm((p) => ({
      ...p,
      rounds: [
        ...p.rounds,
        {
          id: `r-${Date.now()}-${nextNum}`,
          name: `Round ${nextNum}`,
          date: '',
          status: 'PENDING',
          note: '',
        },
      ],
    }));
  };

  const updateRound = (idx, patch) => {
    setForm((p) => {
      const next = [...p.rounds];
      next[idx] = { ...next[idx], ...patch };
      return { ...p, rounds: next };
    });
  };

  const removeRound = (idx) => {
    setForm((p) => ({ ...p, rounds: p.rounds.filter((_, i) => i !== idx) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Hackathon name must be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        name: form.name.trim(),
        organizer: form.organizer.trim() || null,
        mode: form.mode,
        location: form.location.trim() || null,
        teamName: form.teamName.trim() || null,
        registrationDeadline: form.registrationDeadline,
        registrationTime: form.registrationTime || null,
        eventDate: form.eventDate || null,
        registrationUrl: form.registrationUrl.trim() || null,
        status: form.status,
        resultRank: form.resultRank.trim() || null,
        eliminatedRound: form.eliminatedRound.trim() || null,
        prize: form.prize.trim() || null,
        resultNote: form.resultNote.trim() || null,
        notes: form.notes.trim() || null,
        rounds: form.rounds
          .filter((r) => r.name.trim())
          .map((r) => ({
            id: r.id,
            name: r.name.trim(),
            date: r.date || null,
            status: r.status || 'PENDING',
            note: r.note?.trim() || null,
          })),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save hackathon.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#14201A]/30 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[28px] glass-modal p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#16201B]">
              {isEdit ? 'Edit Hackathon / Final Status' : 'Add Hackathon'}
            </h2>
            <p className="text-xs text-[#57675E]">
              Track registration deadline, rounds, and your final rank or exit round.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/36 bg-white/12 text-[#16231B] hover:bg-white/26 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#314138]">
                Hackathon Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., Smart India Hackathon 2026 / EY Techathon"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#16201B]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#314138]">
                Registration Deadline *
              </label>
              <input
                type="date"
                required
                value={form.registrationDeadline}
                onChange={(e) => setForm((p) => ({ ...p, registrationDeadline: e.target.value }))}
                className="w-full rounded-xl border px-3 py-2 text-xs text-[#16201B]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#314138]">
                Deadline Time (optional)
              </label>
              <input
                type="time"
                value={form.registrationTime}
                onChange={(e) => setForm((p) => ({ ...p, registrationTime: e.target.value }))}
                className="w-full rounded-xl border px-3 py-2 text-xs text-[#16201B]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#314138]">
                Organizer / Platform
              </label>
              <input
                type="text"
                value={form.organizer}
                onChange={(e) => setForm((p) => ({ ...p, organizer: e.target.value }))}
                placeholder="e.g., Unstop, Devfolio, MLH"
                className="w-full rounded-xl border px-3 py-2 text-xs text-[#16201B]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#314138]">
                Event Date (optional)
              </label>
              <input
                type="date"
                value={form.eventDate}
                onChange={(e) => setForm((p) => ({ ...p, eventDate: e.target.value }))}
                className="w-full rounded-xl border px-3 py-2 text-xs text-[#16201B]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#314138]">Mode</label>
              <select
                value={form.mode}
                onChange={(e) => setForm((p) => ({ ...p, mode: e.target.value }))}
                className="w-full rounded-xl border px-3 py-2 text-xs text-[#16201B]"
              >
                <option value="ONLINE">Online</option>
                <option value="OFFLINE">Offline</option>
                <option value="HYBRID">Hybrid</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#314138]">
                Team Name / Location
              </label>
              <input
                type="text"
                value={form.teamName}
                onChange={(e) => setForm((p) => ({ ...p, teamName: e.target.value }))}
                placeholder="Team name"
                className="w-full rounded-xl border px-3 py-2 text-xs text-[#16201B]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#314138]">
                Registration / Info Link
              </label>
              <input
                type="url"
                value={form.registrationUrl}
                onChange={(e) => setForm((p) => ({ ...p, registrationUrl: e.target.value }))}
                placeholder="https://unstop.com/..."
                className="w-full rounded-xl border px-3 py-2 text-xs text-[#16201B]"
              />
            </div>
          </div>

          {/* Final Status & Outcome Section */}
          <div className="glass-tile rounded-2xl p-4 space-y-3">
            <p className="text-xs font-bold text-[#16201B]">Status &amp; Final Result</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#4E5D55]">
                  Current / Final Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full rounded-xl border px-3 py-2 text-xs font-semibold text-[#16201B]"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {(form.status === 'WON' || form.status === 'FINALIST') && (
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#4E5D55]">
                    Rank / Position (e.g., 1st Place, Top 5)
                  </label>
                  <input
                    type="text"
                    value={form.resultRank}
                    onChange={(e) => setForm((p) => ({ ...p, resultRank: e.target.value }))}
                    placeholder="e.g., 1st Place / Best AI Track"
                    className="w-full rounded-xl border px-3 py-2 text-xs text-[#16201B]"
                  />
                </div>
              )}

              {form.status === 'ELIMINATED' && (
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#4E5D55]">
                    Out in Which Round?
                  </label>
                  <input
                    type="text"
                    value={form.eliminatedRound}
                    onChange={(e) => setForm((p) => ({ ...p, eliminatedRound: e.target.value }))}
                    placeholder="e.g., Round 1 / Idea Screening / Semi-Final"
                    className="w-full rounded-xl border px-3 py-2 text-xs text-[#16201B]"
                  />
                </div>
              )}

              {form.status === 'WON' && (
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#4E5D55]">
                    Prize / Reward (optional)
                  </label>
                  <input
                    type="text"
                    value={form.prize}
                    onChange={(e) => setForm((p) => ({ ...p, prize: e.target.value }))}
                    placeholder="e.g., ₹50,000 + Swag"
                    className="w-full rounded-xl border px-3 py-2 text-xs text-[#16201B]"
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-[#4E5D55]">
                  Final Outcome Details / Takeaway
                </label>
                <input
                  type="text"
                  value={form.resultNote}
                  onChange={(e) => setForm((p) => ({ ...p, resultNote: e.target.value }))}
                  placeholder="e.g., Won 2nd place in FinTech track — or — Round 1 me bahar, improve pitch deck"
                  className="w-full rounded-xl border px-3 py-2 text-xs text-[#16201B]"
                />
              </div>
            </div>
          </div>

          {/* Round-by-Round Tracker */}
          <div className="glass-tile rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#16201B]">Rounds Tracker (optional)</p>
              <button
                type="button"
                onClick={addRound}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/38 px-2.5 py-1 text-[11px] font-semibold text-[#0C381C] hover:bg-white/24 cursor-pointer"
              >
                <Plus className="h-3 w-3" /> Add Round
              </button>
            </div>
            {form.rounds.length === 0 ? (
              <p className="text-[11px] text-[#57675E]">
                Add rounds like &ldquo;Round 1: Idea PPT&rdquo;, &ldquo;Round 2: Prototype&rdquo;, &ldquo;Grand Finale&rdquo;.
              </p>
            ) : (
              <div className="space-y-2">
                {form.rounds.map((r, idx) => (
                  <div key={r.id} className="grid grid-cols-12 items-center gap-1.5">
                    <input
                      placeholder="Round name"
                      value={r.name}
                      onChange={(e) => updateRound(idx, { name: e.target.value })}
                      className="col-span-5 rounded-lg border px-2 py-1.5 text-xs"
                    />
                    <input
                      type="date"
                      value={r.date || ''}
                      onChange={(e) => updateRound(idx, { date: e.target.value })}
                      className="col-span-3 rounded-lg border px-2 py-1.5 text-xs"
                    />
                    <select
                      value={r.status}
                      onChange={(e) => updateRound(idx, { status: e.target.value })}
                      className="col-span-3 rounded-lg border px-1.5 py-1.5 text-xs"
                    >
                      <option value="PENDING">Pending</option>
                      <option value="CLEARED">Cleared ✓</option>
                      <option value="OUT">Out ✗</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => removeRound(idx)}
                      className="col-span-1 flex justify-center text-[#962F2F] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#314138]">
              Project Idea / Notes
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Idea summary, teammates, tech stack..."
              className="w-full rounded-xl border px-3 py-2 text-xs text-[#16201B]"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#F3DADA] bg-[#FCF1F1]/90 px-3 py-2 text-xs text-[#9A3A3A]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Add Hackathon'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
