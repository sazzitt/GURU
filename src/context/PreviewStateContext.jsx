import { createContext, useContext, useMemo, useState } from 'react';
import {
  INITIAL_HABITS,
  SKINCARE_ROUTINE,
  AIML_TODAY_TASKS,
  UPCOMING_REMINDERS,
} from '../data/mockData.js';

const PreviewStateContext = createContext(null);

/**
 * Pure in-memory preview state for Phase 1.
 * Changes reset on full page refresh — we deliberately do NOT persist
 * mock data or fake authentication to pretend a backend exists.
 */
export function PreviewStateProvider({ children }) {
  const [habits, setHabits] = useState(INITIAL_HABITS);
  const [skincare, setSkincare] = useState(SKINCARE_ROUTINE);
  const [aimlTasks, setAimlTasks] = useState(AIML_TODAY_TASKS);
  const [reminders] = useState(UPCOMING_REMINDERS);

  const [checkIn, setCheckIn] = useState({
    mood: 'Calm',
    energy: 4,
    sleepHours: 7.5,
    waterLiters: 2.2,
    steps: 6400,
    intention: 'Stay focused through the AI/ML regression block and keep evening screens low.',
    priorities: [
      'Finish Logistic Regression NumPy implementation',
      'Review Linear Algebra eigenvectors set',
      'Hit 45-minute evening stretch & reading',
    ],
    gratitude: 'Consistent sleep schedule this week and clear momentum on Semester IV.',
    reflection: '',
  });

  const [settings, setSettings] = useState({
    dailyWorkoutMins: 45,
    dailyStudyHours: 3.5,
    dailyAimlMins: 60,
    dailyWaterLiters: 3.0,
    remindersEnabled: true,
    weeklyDigest: true,
    focusMode: false,
    minimalAnimations: false,
  });

  const toggleHabit = (id) => {
    setHabits((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const toggleSkincare = (id) => {
    setSkincare((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const toggleAimlTask = (id) => {
    setAimlTasks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const resetPreviewData = () => {
    setHabits(INITIAL_HABITS);
    setSkincare(SKINCARE_ROUTINE);
    setAimlTasks(AIML_TODAY_TASKS);
  };

  const value = useMemo(() => {
    const completedHabits = habits.filter((h) => h.completed).length;
    const completionPct = habits.length
      ? Math.round((completedHabits / habits.length) * 100)
      : 0;

    return {
      habits,
      toggleHabit,
      completedHabits,
      completionPct,
      skincare,
      toggleSkincare,
      aimlTasks,
      toggleAimlTask,
      reminders,
      checkIn,
      setCheckIn,
      settings,
      setSettings,
      resetPreviewData,
    };
  }, [habits, skincare, aimlTasks, reminders, checkIn, settings]);

  return (
    <PreviewStateContext.Provider value={value}>
      {children}
    </PreviewStateContext.Provider>
  );
}

export function usePreviewState() {
  const ctx = useContext(PreviewStateContext);
  if (!ctx) {
    throw new Error('usePreviewState must be used within PreviewStateProvider');
  }
  return ctx;
}
