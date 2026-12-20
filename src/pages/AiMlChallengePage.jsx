import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Clock, Code2, Cpu, FolderGit2, Layers } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { ProgressRing } from '../components/ui/ProgressRing.jsx';
import { CheckboxRow } from '../components/ui/CheckboxRow.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { PreviewNotice } from '../components/ui/PreviewNotice.jsx';
import { usePreviewState } from '../context/PreviewStateContext.jsx';
import {
  AIML_PHASES,
  AIML_PROJECTS,
  AIML_WEEKLY_HOURS,
  PILLAR_SUMMARY,
} from '../data/mockData.js';

export function AiMlChallengePage() {
  const { aimlTasks, toggleAimlTask } = usePreviewState();
  const pct = Math.round(
    (PILLAR_SUMMARY.aiml.currentDay / PILLAR_SUMMARY.aiml.totalDays) * 100
  );
  const doneCount = aimlTasks.filter((t) => t.completed).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pillar 04 · Deep Technical Track"
        title="AI/ML 90-Day Challenge"
        description="Structured daily momentum from math & NumPy foundations to classical ML, PyTorch, and deployment."
        badge={<Badge variant="skysoft">Day {PILLAR_SUMMARY.aiml.currentDay} of 90</Badge>}
      />

      <PreviewNotice />

      {/* Top Banner Summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center lg:col-span-7">
          <div className="min-w-0 flex-1 space-y-2">
            <Badge variant="skysoft" dot>
              {PILLAR_SUMMARY.aiml.phase}
            </Badge>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#18211C]">
              Consistent compounding beats cramming.
            </h2>
            <p className="text-sm leading-relaxed text-[#607067]">
              You have logged <strong className="text-[#18211C]">{PILLAR_SUMMARY.aiml.hoursLogged} focused hours</strong> and shipped{' '}
              <strong className="text-[#18211C]">{PILLAR_SUMMARY.aiml.projectsDone} mini-projects</strong> in the preview roadmap.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#607067]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#467FC0]" /> 52 days remaining
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FolderGit2 className="h-3.5 w-3.5 text-[#3D8E66]" /> 3/6 projects done
              </span>
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-center sm:pr-2">
            <ProgressRing
              value={pct}
              size={128}
              strokeWidth={10}
              color="#467FC0"
              trackColor="#E8F1FA"
              sublabel="90-Day Track"
            />
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <SectionHeader
            title="Weekly Learning Hours"
            subtitle="Sample hours dedicated to AI/ML"
          />
          <div className="h-[170px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={AIML_WEEKLY_HOURS} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="skyFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#467FC0" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#467FC0" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECF0ED" vertical={false} />
                <XAxis
                  dataKey="week"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#78877F', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#78877F', fontSize: 12 }}
                  tickFormatter={(v) => `${v}h`}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5EAE7',
                    fontSize: '12px',
                  }}
                  formatter={(v) => [`${v} hrs`, 'AI/ML']}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="#467FC0"
                  strokeWidth={2.5}
                  fill="url(#skyFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Three Phase Roadmap */}
      <div>
        <SectionHeader
          title="90-Day Milestone Roadmap"
          subtitle="Three structured 30-day blocks"
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {AIML_PHASES.map((phase) => (
            <Card key={phase.id} hover className="flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#467FC0]">
                    <Layers className="h-3.5 w-3.5" />
                    {phase.phase} · {phase.days}
                  </span>
                  <Badge
                    variant={
                      phase.status === 'Completed'
                        ? 'sage'
                        : phase.status === 'In Progress'
                        ? 'skysoft'
                        : 'neutral'
                    }
                  >
                    {phase.status}
                  </Badge>
                </div>
                <h3 className="font-display text-base font-semibold text-[#18211C] leading-snug">
                  {phase.title}
                </h3>
                <ul className="space-y-1.5 pt-1">
                  {phase.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs text-[#607067]">
                      <CheckCircle2
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          phase.status === 'Completed'
                            ? 'text-[#3D8E66]'
                            : phase.status === 'In Progress'
                            ? 'text-[#467FC0]'
                            : 'text-[#C2CCC6]'
                        }`}
                      />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#607067] tabular-nums">
                  <span>Progress</span>
                  <span>{phase.progress}%</span>
                </div>
                <ProgressBar
                  value={phase.progress}
                  variant={phase.status === 'Completed' ? 'sage' : 'skysoft'}
                />
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Today's Tasks + Mini-Projects */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <SectionHeader
            title="Day 38 Module Checklist"
            subtitle="Logistic Regression from scratch (preview toggles)"
            right={
              <span className="text-xs font-semibold text-[#3467A3] tabular-nums">
                {doneCount}/{aimlTasks.length}
              </span>
            }
          />
          <div className="space-y-2">
            {aimlTasks.map((task) => (
              <CheckboxRow
                key={task.id}
                checked={task.completed}
                onToggle={() => toggleAimlTask(task.id)}
                label={task.label}
                sublabel={task.duration}
                trailing={<Code2 className="h-4 w-4 text-[#8B9891]" />}
              />
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <SectionHeader
            title="Portfolio Mini-Projects"
            subtitle="Applied builds across the 90-day track"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {AIML_PROJECTS.map((project) => (
              <div
                key={project.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E7ECE9] bg-[#FAFBF9] p-3.5"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <Cpu className="h-4 w-4 text-[#467FC0]" />
                    <Badge variant={project.status === 'Shipped' ? 'sage' : 'neutral'}>
                      {project.status}
                    </Badge>
                  </div>
                  <p className="font-display text-sm font-semibold text-[#18211C] leading-snug">
                    {project.title}
                  </p>
                  <p className="mt-1 text-xs text-[#78877F]">{project.stack}</p>
                </div>
                <p className="text-xs font-semibold text-[#3467A3] tabular-nums">
                  {project.metric}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
