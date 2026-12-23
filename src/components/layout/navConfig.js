import {
  LayoutDashboard,
  SunMedium,
  Dumbbell,
  Brain,
  GraduationCap,
  Cpu,
  Trophy,
  CalendarDays,
  BarChart3,
  Settings,
  LogIn,
  Rocket,
} from 'lucide-react';

export const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, end: true },
      { to: '/check-in', label: 'Daily Check-in', shortLabel: 'Check-in', icon: SunMedium },
      { to: '/calendar', label: 'Calendar', shortLabel: 'Calendar', icon: CalendarDays },
      { to: '/analytics', label: 'Analytics', shortLabel: 'Stats', icon: BarChart3 },
    ],
  },
  {
    label: 'Pillars',
    items: [
      { to: '/physical', label: 'Physical Glow-up', shortLabel: 'Physical', icon: Dumbbell },
      { to: '/mental', label: 'Mental Growth', shortLabel: 'Mental', icon: Brain },
      { to: '/college', label: 'College & Semester', shortLabel: 'College', icon: GraduationCap },
      { to: '/ai-ml', label: 'AI/ML 90-Day', shortLabel: 'AI/ML', icon: Cpu },
      { to: '/hackathons', label: 'Hackathons', shortLabel: 'Hacks', icon: Rocket },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/achievements', label: 'Streaks & Badges', shortLabel: 'Streaks', icon: Trophy },
      { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
      { to: '/login', label: 'Login Screen', shortLabel: 'Login', icon: LogIn },
    ],
  },
];

export const MOBILE_BOTTOM_NAV = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/check-in', label: 'Check-in', icon: SunMedium },
  { to: '/ai-ml', label: 'AI/ML', icon: Cpu },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/analytics', label: 'Stats', icon: BarChart3 },
];
