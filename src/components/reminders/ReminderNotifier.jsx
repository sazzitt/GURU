import { useEffect, useRef } from 'react';
import { remindersApi } from '../../lib/phase7Api.js';
import { useGamificationToast } from '../../context/GamificationToastContext.jsx';

/**
 * Polls due pending reminders and surfaces in-app toast alerts plus optional
 * Browser Notifications when the user has explicitly granted permission.
 */
export function ReminderNotifier() {
  const { pushToast } = useGamificationToast();
  const seenLocalRef = useRef(new Set());

  useEffect(() => {
    let active = true;

    const checkDue = async () => {
      try {
        const res = await remindersApi.list('PENDING');
        if (!active || !Array.isArray(res?.dueNow)) return;

        for (const rem of res.dueNow) {
          if (seenLocalRef.current.has(rem.id)) continue;
          seenLocalRef.current.add(rem.id);

          // In-app notification toast
          pushToast({
            kind: 'achievement',
            title: `Reminder: ${rem.title}`,
            subtitle: `${rem.remindDate} at ${rem.remindTime} IST`,
            durationMs: 7000,
          });

          // Optional Browser Notification if permission granted
          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            new Notification(`LEVEL UP 2027 · ${rem.title}`, {
              body: `${rem.remindDate} at ${rem.remindTime} IST`,
            });
          }

          await remindersApi.markNotified(rem.id).catch(() => {});
        }
      } catch {
        // Silent background check failure
      }
    };

    checkDue();
    const intervalId = setInterval(checkDue, 60 * 1000);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [pushToast]);

  return null;
}
