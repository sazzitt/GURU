import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { ProtectedRoute } from './components/auth/ProtectedRoute.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { DailyCheckInPage } from './pages/DailyCheckInPage.jsx';
import { PhysicalGlowUpPage } from './pages/PhysicalGlowUpPage.jsx';
import { MentalGrowthPage } from './pages/MentalGrowthPage.jsx';
import { CollegeSemesterPage } from './pages/CollegeSemesterPage.jsx';
import { AiMlChallengePage } from './pages/AiMlChallengePage.jsx';
import { HackathonsPage } from './pages/HackathonsPage.jsx';
import { StreaksAchievementsPage } from './pages/StreaksAchievementsPage.jsx';
import { CalendarPage } from './pages/CalendarPage.jsx';
import { AnalyticsPage } from './pages/AnalyticsPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/check-in" element={<DailyCheckInPage />} />
          <Route path="/physical" element={<PhysicalGlowUpPage />} />
          <Route path="/mental" element={<MentalGrowthPage />} />
          <Route path="/college" element={<CollegeSemesterPage />} />
          <Route path="/ai-ml" element={<AiMlChallengePage />} />
          <Route path="/hackathons" element={<HackathonsPage />} />
          <Route path="/achievements" element={<StreaksAchievementsPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
