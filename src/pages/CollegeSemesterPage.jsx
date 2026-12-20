import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookMarked, CalendarClock, Clock, GraduationCap } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { PreviewNotice } from '../components/ui/PreviewNotice.jsx';
import { ASSIGNMENTS, COURSES, PILLAR_SUMMARY, STUDY_HOURS_DATA } from '../data/mockData.js';

export function CollegeSemesterPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Pillar 03 · ${PILLAR_SUMMARY.semester.name}`}
        title="College & Semester"
        description="Track course syllabus completion, estimated GPA trajectory, weekly study blocks, and upcoming deadlines."
        badge={<Badge variant="skysoft">Sample Data</Badge>}
      />

      <PreviewNotice />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={GraduationCap}
          label="Target / Est. GPA"
          value={PILLAR_SUMMARY.semester.currentEstimate}
          meta={`Semester target: ${PILLAR_SUMMARY.semester.targetGpa}`}
          accent="lavender"
        />
        <StatCard
          icon={BookMarked}
          label="Syllabus Progress"
          value={`${PILLAR_SUMMARY.semester.progress}%`}
          meta="Across 5 enrolled courses"
          accent="sage"
        />
        <StatCard
          icon={Clock}
          label="Study Hours (7D)"
          value="24.1 hrs"
          meta="Avg. 3.4 hrs per day"
          accent="skysoft"
        />
        <StatCard
          icon={CalendarClock}
          label="Upcoming Exams"
          value={PILLAR_SUMMARY.semester.upcomingExams}
          meta="First revision block Dec 29"
          accent="neutral"
        />
      </div>

      {/* Course Progress Cards */}
      <div>
        <SectionHeader
          title="Current Courses"
          subtitle="Click-free preview overview of your 20-credit semester load"
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {COURSES.map((course) => (
            <Card key={course.id} hover className="flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78877F]">
                    {course.code} · {course.credits} credits
                  </p>
                  <h3 className="mt-1 font-display text-[15px] font-semibold text-[#18211C]">
                    {course.title}
                  </h3>
                </div>
                <Badge variant={course.accent}>Est. {course.gradeEst}</Badge>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#607067]">Syllabus completion</span>
                  <span className="font-semibold text-[#18211C] tabular-nums">
                    {course.progress}%
                  </span>
                </div>
                <ProgressBar value={course.progress} variant={course.accent} />
                <p className="text-xs text-[#78877F]">
                  Next up: <span className="text-[#43524A]">{course.nextTopic}</span>
                </p>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Assignments Table */}
        <Card className="lg:col-span-7">
          <SectionHeader
            title="Assignments & Exam Prep"
            subtitle="Upcoming deliverables sorted by due date"
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#EEF2EF] text-[11px] font-semibold uppercase tracking-wider text-[#8B9891]">
                  <th className="pb-2.5 pr-4">Item</th>
                  <th className="pb-2.5 pr-4">Course</th>
                  <th className="pb-2.5 pr-4">Due</th>
                  <th className="pb-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F4F1]">
                {ASSIGNMENTS.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAFBF9]">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#18211C]">{item.title}</p>
                      <p className="text-xs text-[#78877F]">{item.type}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs font-semibold text-[#4E5D55]">
                      {item.course}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#607067] tabular-nums">{item.due}</td>
                    <td className="py-3 text-right">
                      <Badge
                        variant={
                          item.status === 'Completed'
                            ? 'sage'
                            : item.status === 'In Progress'
                            ? 'lavender'
                            : 'neutral'
                        }
                      >
                        {item.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Weekly Study Hours Chart */}
        <Card className="lg:col-span-5">
          <SectionHeader
            title="Weekly Study Hours"
            subtitle="Focused blocks logged across subjects"
          />
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={STUDY_HOURS_DATA} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECF0ED" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#78877F', fontSize: 12 }}
                />
                <YAxis
                  domain={[0, 5]}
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
                  formatter={(v) => [`${v} hrs`, 'Study']}
                />
                <Bar dataKey="hours" fill="#7C67C4" radius={[8, 8, 0, 0]} maxBarSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
