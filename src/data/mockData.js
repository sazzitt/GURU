/**
 * LEVEL UP 2027 — Sample Preview Data
 * -----------------------------------------------------------
 * All records below are static placeholder data for Phase 1
 * frontend previews only. Nothing is persisted to a backend.
 */

export const USER_PREVIEW = {
  firstName: 'Aarav',
  fullName: 'Aarav Sharma',
  email: 'aarav.preview@levelup2027.app',
  initials: 'AS',
  role: 'CS Sophomore · 2027 Cohort',
  timezone: 'IST (UTC+5:30)',
  vision: 'Build disciplined daily systems across body, mind, academics, and AI/ML engineering.',
};

export const INITIAL_HABITS = [
  { id: 'h1', label: 'Morning hydration (750 ml)', pillar: 'Physical', time: '06:45 AM', completed: true },
  { id: 'h2', label: '45 min strength / cardio session', pillar: 'Physical', time: '07:15 AM', completed: true },
  { id: 'h3', label: '10 min mindfulness & breathwork', pillar: 'Mental', time: '08:15 AM', completed: true },
  { id: 'h4', label: 'Deep study block (90 min) — DSA / Math', pillar: 'College', time: '10:00 AM', completed: true },
  { id: 'h5', label: 'AI/ML 90-Day Challenge daily module', pillar: 'AI/ML', time: '02:30 PM', completed: false },
  { id: 'h6', label: 'Read 25 pages of non-fiction', pillar: 'Mental', time: '08:00 PM', completed: false },
  { id: 'h7', label: 'Evening skincare & wind-down routine', pillar: 'Physical', time: '10:00 PM', completed: false },
  { id: 'h8', label: 'Plan tomorrow’s top 3 priorities', pillar: 'Mental', time: '10:30 PM', completed: true },
];

export const WEEKLY_ACTIVITY_DATA = [
  { day: 'Mon', completion: 88, minutes: 195, workout: 55, study: 90, aiml: 50 },
  { day: 'Tue', completion: 75, minutes: 165, workout: 45, study: 75, aiml: 45 },
  { day: 'Wed', completion: 100, minutes: 240, workout: 60, study: 105, aiml: 75 },
  { day: 'Thu', completion: 82, minutes: 185, workout: 50, study: 80, aiml: 55 },
  { day: 'Fri', completion: 91, minutes: 215, workout: 55, study: 95, aiml: 65 },
  { day: 'Sat', completion: 78, minutes: 170, workout: 65, study: 60, aiml: 45 },
  { day: 'Sun', completion: 63, minutes: 145, workout: 40, study: 60, aiml: 45 },
];

export const UPCOMING_REMINDERS = [
  {
    id: 'r1',
    title: 'Linear Algebra Problem Set #6',
    category: 'College',
    due: 'Tomorrow · 11:59 PM',
    priority: 'High',
  },
  {
    id: 'r2',
    title: 'Day 38: Logistic Regression from Scratch',
    category: 'AI/ML',
    due: 'Today · 02:30 PM',
    priority: 'Medium',
  },
  {
    id: 'r3',
    title: 'Upper Body Strength & Mobility',
    category: 'Physical',
    due: 'Tomorrow · 07:00 AM',
    priority: 'Medium',
  },
  {
    id: 'r4',
    title: 'Weekly Journaling & Sunday Reset',
    category: 'Mental',
    due: 'Today · 09:00 PM',
    priority: 'Low',
  },
];

export const PILLAR_SUMMARY = {
  workout: {
    sessionsCompleted: 4,
    sessionsTarget: 5,
    weeklyMinutes: 235,
    goalMinutes: 300,
    splitLabel: 'Push · Pull · Legs · Conditioning',
    nextSession: 'Upper Body + Core',
  },
  semester: {
    name: 'Semester IV · Fall 2026',
    progress: 74,
    targetGpa: '9.1',
    currentEstimate: '8.9',
    creditsCompleted: 14.5,
    creditsTotal: 20,
    upcomingExams: 3,
  },
  aiml: {
    currentDay: 38,
    totalDays: 90,
    phase: 'Phase 2: Classical ML & Feature Engineering',
    hoursLogged: 68.5,
    projectsDone: 3,
    projectsTotal: 6,
  },
};

export const WORKOUT_SPLIT = [
  { day: 'Mon', focus: 'Push (Chest, Shoulders, Triceps)', duration: '55 min', status: 'Completed', calories: 390 },
  { day: 'Tue', focus: 'Pull (Back, Biceps, Rear Delts)', duration: '50 min', status: 'Completed', calories: 365 },
  { day: 'Wed', focus: 'Active Recovery & Mobility', duration: '30 min', status: 'Completed', calories: 180 },
  { day: 'Thu', focus: 'Legs & Core Strength', duration: '60 min', status: 'Completed', calories: 470 },
  { day: 'Fri', focus: 'Zone 2 Cardio & Conditioning', duration: '40 min', status: 'Completed', calories: 410 },
  { day: 'Sat', focus: 'Upper Body Hypertrophy', duration: '55 min', status: 'Scheduled', calories: 380 },
  { day: 'Sun', focus: 'Rest & Full-Body Stretch', duration: '25 min', status: 'Rest', calories: 120 },
];

export const PHYSICAL_TREND = [
  { week: 'W1', sleep: 6.7, energy: 70, hydration: 2.1 },
  { week: 'W2', sleep: 7.0, energy: 74, hydration: 2.4 },
  { week: 'W3', sleep: 7.2, energy: 78, hydration: 2.6 },
  { week: 'W4', sleep: 7.4, energy: 81, hydration: 2.8 },
  { week: 'W5', sleep: 7.6, energy: 85, hydration: 3.0 },
  { week: 'W6', sleep: 7.5, energy: 84, hydration: 2.9 },
];

export const SKINCARE_ROUTINE = [
  { id: 'sc1', period: 'AM', label: 'Gentle foaming cleanser', completed: true },
  { id: 'sc2', period: 'AM', label: 'Vitamin C antioxidant serum', completed: true },
  { id: 'sc3', period: 'AM', label: 'Lightweight gel moisturizer', completed: true },
  { id: 'sc4', period: 'AM', label: 'Broad-spectrum SPF 50+', completed: true },
  { id: 'sc5', period: 'PM', label: 'Oil / micellar cleanser', completed: false },
  { id: 'sc6', period: 'PM', label: 'Niacinamide + barrier serum', completed: false },
  { id: 'sc7', period: 'PM', label: 'Ceramide recovery night cream', completed: false },
];

export const MENTAL_MOOD_DATA = [
  { day: 'Mon', mood: 7.5, mindfulness: 12, screenFree: 95 },
  { day: 'Tue', mood: 7.0, mindfulness: 10, screenFree: 80 },
  { day: 'Wed', mood: 8.6, mindfulness: 18, screenFree: 130 },
  { day: 'Thu', mood: 8.0, mindfulness: 15, screenFree: 110 },
  { day: 'Fri', mood: 8.4, mindfulness: 15, screenFree: 120 },
  { day: 'Sat', mood: 8.8, mindfulness: 20, screenFree: 145 },
  { day: 'Sun', mood: 8.1, mindfulness: 14, screenFree: 125 },
];

export const READING_LIST = [
  {
    id: 'bk1',
    title: 'Atomic Habits',
    author: 'James Clear',
    progress: 82,
    pages: '262 / 320 pages',
    tag: 'Systems',
  },
  {
    id: 'bk2',
    title: 'Deep Work',
    author: 'Cal Newport',
    progress: 48,
    pages: '142 / 296 pages',
    tag: 'Focus',
  },
  {
    id: 'bk3',
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    progress: 24,
    pages: '147 / 611 pages',
    tag: 'Technical',
  },
];

export const JOURNAL_PROMPTS = [
  {
    id: 'jp1',
    category: 'Clarity',
    prompt: 'What is the single smallest action today that creates the highest momentum for next week?',
  },
  {
    id: 'jp2',
    category: 'Energy',
    prompt: 'Which activity gave you the most calm focus over the past 48 hours?',
  },
  {
    id: 'jp3',
    category: 'Gratitude',
    prompt: 'Write down two quiet wins you might have overlooked this week.',
  },
];

export const COURSES = [
  {
    id: 'c1',
    code: 'CS 204',
    title: 'Data Structures & Algorithms',
    credits: 4,
    progress: 81,
    gradeEst: 'A',
    nextTopic: 'Dynamic Programming on Trees',
    accent: 'sage',
  },
  {
    id: 'c2',
    code: 'MA 212',
    title: 'Linear Algebra & Probability',
    credits: 4,
    progress: 72,
    gradeEst: 'A-',
    nextTopic: 'Singular Value Decomposition',
    accent: 'lavender',
  },
  {
    id: 'c3',
    code: 'CS 218',
    title: 'Database Management Systems',
    credits: 4,
    progress: 76,
    gradeEst: 'A',
    nextTopic: 'B+ Trees & Query Optimization',
    accent: 'skysoft',
  },
  {
    id: 'c4',
    code: 'EC 209',
    title: 'Operating Systems Fundamentals',
    credits: 4,
    progress: 64,
    gradeEst: 'B+',
    nextTopic: 'Virtual Memory & Page Tables',
    accent: 'sage',
  },
  {
    id: 'c5',
    code: 'HU 202',
    title: 'Technical Writing & Ethics',
    credits: 4,
    progress: 86,
    gradeEst: 'A',
    nextTopic: 'Final Research Essay Draft',
    accent: 'lavender',
  },
];

export const ASSIGNMENTS = [
  { id: 'a1', title: 'Problem Set #6 — Eigenvalues', course: 'MA 212', due: 'Dec 21', type: 'Assignment', status: 'In Progress' },
  { id: 'a2', title: 'Graph Algorithms Lab', course: 'CS 204', due: 'Dec 23', type: 'Lab', status: 'Pending' },
  { id: 'a3', title: 'SQL Indexing Mini-Report', course: 'CS 218', due: 'Dec 26', type: 'Report', status: 'Completed' },
  { id: 'a4', title: 'Midterm Revision Notes', course: 'EC 209', due: 'Dec 29', type: 'Exam Prep', status: 'In Progress' },
  { id: 'a5', title: 'Ethics Case Study Response', course: 'HU 202', due: 'Jan 03', type: 'Essay', status: 'Completed' },
];

export const STUDY_HOURS_DATA = [
  { day: 'Mon', hours: 3.4 },
  { day: 'Tue', hours: 2.8 },
  { day: 'Wed', hours: 4.1 },
  { day: 'Thu', hours: 3.0 },
  { day: 'Fri', hours: 3.7 },
  { day: 'Sat', hours: 4.5 },
  { day: 'Sun', hours: 2.6 },
];

export const AIML_PHASES = [
  {
    id: 'p1',
    phase: 'Phase 1',
    days: 'Days 1–30',
    title: 'Python, NumPy, Pandas & Math Foundations',
    status: 'Completed',
    progress: 100,
    highlights: ['Vectorized NumPy operations', 'EDA & data cleaning pipelines', 'Calculus & gradients refresher'],
  },
  {
    id: 'p2',
    phase: 'Phase 2',
    days: 'Days 31–60',
    title: 'Classical ML & Feature Engineering',
    status: 'In Progress',
    progress: 27,
    highlights: ['Linear & Logistic Regression from scratch', 'Tree ensembles (XGBoost / RF)', 'Cross-validation & calibration'],
  },
  {
    id: 'p3',
    phase: 'Phase 3',
    days: 'Days 61–90',
    title: 'Deep Learning, Transformers & Deployment',
    status: 'Upcoming',
    progress: 0,
    highlights: ['PyTorch training loops', 'Attention & mini-GPT walkthrough', 'FastAPI model serving capstone'],
  },
];

export const AIML_TODAY_TASKS = [
  { id: 'ml1', label: 'Derive binary cross-entropy loss & gradient step', duration: '25 min', completed: true },
  { id: 'ml2', label: 'Implement vectorized Logistic Regression in NumPy', duration: '45 min', completed: false },
  { id: 'ml3', label: 'Plot decision boundary on synthetic 2D dataset', duration: '20 min', completed: false },
  { id: 'ml4', label: 'Write concise Day 38 learning log', duration: '10 min', completed: false },
];

export const AIML_PROJECTS = [
  {
    id: 'prj1',
    title: 'Student Performance Predictor',
    stack: 'Pandas · Scikit-learn',
    status: 'Shipped',
    metric: '0.89 R² score',
  },
  {
    id: 'prj2',
    title: 'Housing Price Regression Notebook',
    stack: 'NumPy · Matplotlib',
    status: 'Shipped',
    metric: 'RMSE 14.2k',
  },
  {
    id: 'prj3',
    title: 'Spam Classifier Pipeline',
    stack: 'TF-IDF · Naive Bayes',
    status: 'Shipped',
    metric: '97.1% F1',
  },
  {
    id: 'prj4',
    title: 'Churn Prediction & SHAP Analysis',
    stack: 'XGBoost · SHAP',
    status: 'Planned',
    metric: 'Day 52 milestone',
  },
];

export const AIML_WEEKLY_HOURS = [
  { week: 'W1', hours: 10.5 },
  { week: 'W2', hours: 12.0 },
  { week: 'W3', hours: 11.2 },
  { week: 'W4', hours: 13.8 },
  { week: 'W5', hours: 11.8 },
  { week: 'W6', hours: 9.2 },
];

export const ACHIEVEMENTS = [
  {
    id: 'ach1',
    title: 'First 7 Days',
    desc: 'Completed your core routine for 7 consecutive days.',
    category: 'Consistency',
    earned: true,
    accent: 'sage',
    progress: 100,
  },
  {
    id: 'ach2',
    title: 'Phase 1 Finisher',
    desc: 'Wrapped up Days 1–30 of the AI/ML 90-Day Challenge.',
    category: 'AI/ML',
    earned: true,
    accent: 'skysoft',
    progress: 100,
  },
  {
    id: 'ach3',
    title: 'Early Riser',
    desc: 'Logged 15 morning check-ins before 8:00 AM.',
    category: 'Mental',
    earned: true,
    accent: 'lavender',
    progress: 100,
  },
  {
    id: 'ach4',
    title: 'Iron Consistency',
    desc: 'Hit 50 total workouts in your transformation log.',
    category: 'Physical',
    earned: false,
    accent: 'sage',
    progress: 68,
  },
  {
    id: 'ach5',
    title: 'Dean’s Momentum',
    desc: 'Complete 90% of semester syllabus milestones ahead of finals.',
    category: 'College',
    earned: false,
    accent: 'lavender',
    progress: 74,
  },
  {
    id: 'ach6',
    title: '90-Day Finisher',
    desc: 'Reach Day 90 and deploy your final AI/ML capstone.',
    category: 'AI/ML',
    earned: false,
    accent: 'skysoft',
    progress: 42,
  },
];

// Generate deterministic 12-week heatmap levels (0..4) for preview only
export const HEATMAP_WEEKS = Array.from({ length: 12 }, (_, w) =>
  Array.from({ length: 7 }, (_, d) => {
    const seed = (w * 7 + d) * 17 + 13;
    const raw = seed % 11;
    if (raw <= 1) return 0;
    if (raw <= 3) return 1;
    if (raw <= 6) return 2;
    if (raw <= 8) return 3;
    return 4;
  })
);

export const CALENDAR_EVENTS = [
  { id: 'e1', date: '2026-12-20', title: 'Day 38: Logistic Regression', category: 'AI/ML', time: '02:30 PM' },
  { id: 'e2', date: '2026-12-20', title: 'Weekly Sunday Reset & Journal', category: 'Mental', time: '09:00 PM' },
  { id: 'e3', date: '2026-12-21', title: 'Linear Algebra PS #6 Due', category: 'College', time: '11:59 PM' },
  { id: 'e4', date: '2026-12-21', title: 'Push Workout Session', category: 'Physical', time: '07:00 AM' },
  { id: 'e5', date: '2026-12-22', title: 'Tree Ensembles Deep Dive', category: 'AI/ML', time: '03:00 PM' },
  { id: 'e6', date: '2026-12-23', title: 'DSA Graph Algorithms Lab', category: 'College', time: '05:00 PM' },
  { id: 'e7', date: '2026-12-24', title: 'Legs & Core Strength', category: 'Physical', time: '07:30 AM' },
  { id: 'e8', date: '2026-12-26', title: 'Monthly Reading Reflection', category: 'Mental', time: '08:30 PM' },
  { id: 'e9', date: '2026-12-28', title: 'Day 46: Feature Scaling & CV', category: 'AI/ML', time: '02:00 PM' },
  { id: 'e10', date: '2026-12-29', title: 'OS Midterm Revision Block', category: 'College', time: '10:00 AM' },
  { id: 'e11', date: '2026-12-31', title: '2026 Year Review & 2027 Plan', category: 'Mental', time: '06:00 PM' },
];

export const ANALYTICS_SERIES = {
  '7D': {
    summary: [
      { label: 'Avg Completion', value: '82%', delta: '+6%' },
      { label: 'Focused Hours', value: '24.6h', delta: '+2.4h' },
      { label: 'Active Workouts', value: '5 / 5', delta: 'On track' },
      { label: 'Mood Baseline', value: '8.1 / 10', delta: '+0.4' },
    ],
    trend: [
      { period: 'Mon', overall: 88, baseline: 75 },
      { period: 'Tue', overall: 75, baseline: 75 },
      { period: 'Wed', overall: 100, baseline: 75 },
      { period: 'Thu', overall: 82, baseline: 75 },
      { period: 'Fri', overall: 91, baseline: 75 },
      { period: 'Sat', overall: 78, baseline: 75 },
      { period: 'Sun', overall: 63, baseline: 75 },
    ],
    hours: [
      { pillar: 'College', hours: 9.2 },
      { pillar: 'AI/ML', hours: 7.4 },
      { pillar: 'Physical', hours: 4.5 },
      { pillar: 'Mental', hours: 3.5 },
    ],
  },
  '30D': {
    summary: [
      { label: 'Avg Completion', value: '84%', delta: '+9%' },
      { label: 'Focused Hours', value: '104h', delta: '+14h' },
      { label: 'Active Workouts', value: '19 / 22', delta: '86%' },
      { label: 'Mood Baseline', value: '8.0 / 10', delta: '+0.6' },
    ],
    trend: [
      { period: 'Wk 1', overall: 72, baseline: 74 },
      { period: 'Wk 2', overall: 80, baseline: 75 },
      { period: 'Wk 3', overall: 86, baseline: 76 },
      { period: 'Wk 4', overall: 91, baseline: 78 },
    ],
    hours: [
      { pillar: 'College', hours: 38 },
      { pillar: 'AI/ML', hours: 31 },
      { pillar: 'Physical', hours: 19 },
      { pillar: 'Mental', hours: 16 },
    ],
  },
  '90D': {
    summary: [
      { label: 'Avg Completion', value: '79%', delta: '+18%' },
      { label: 'Focused Hours', value: '286h', delta: '+42h' },
      { label: 'Active Workouts', value: '52 / 64', delta: '81%' },
      { label: 'Mood Baseline', value: '7.8 / 10', delta: '+0.9' },
    ],
    trend: [
      { period: 'Oct', overall: 66, baseline: 70 },
      { period: 'Nov', overall: 78, baseline: 73 },
      { period: 'Dec', overall: 88, baseline: 76 },
    ],
    hours: [
      { pillar: 'College', hours: 112 },
      { pillar: 'AI/ML', hours: 68 },
      { pillar: 'Physical', hours: 56 },
      { pillar: 'Mental', hours: 50 },
    ],
  },
};

export const PILLAR_RADAR_DATA = [
  { pillar: 'Physical', score: 84, target: 90 },
  { pillar: 'Mental', score: 78, target: 85 },
  { pillar: 'College', score: 81, target: 90 },
  { pillar: 'AI/ML', score: 74, target: 88 },
  { pillar: 'Sleep', score: 82, target: 85 },
  { pillar: 'Habits', score: 86, target: 90 },
];

export const HABIT_BREAKDOWN = [
  { name: 'Morning Hydration', pillar: 'Physical', rate: 96, streak: '14 days' },
  { name: 'Strength / Cardio', pillar: 'Physical', rate: 84, streak: '5 days' },
  { name: 'Mindfulness (10m)', pillar: 'Mental', rate: 79, streak: '8 days' },
  { name: 'Deep Study Block', pillar: 'College', rate: 88, streak: '9 days' },
  { name: 'AI/ML Daily Module', pillar: 'AI/ML', rate: 76, streak: '6 days' },
  { name: 'Evening Reading', pillar: 'Mental', rate: 71, streak: '4 days' },
];
