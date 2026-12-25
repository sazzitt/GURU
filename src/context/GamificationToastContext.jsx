import { createContext, useCallback, useContext, useState } from 'react';
import { Award, Sparkles, X } from 'lucide-react';

const GamificationToastContext = createContext(null);

export function GamificationToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, ...toast }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, toast.durationMs || 5000);
  }, []);

  const notifyGamification = useCallback(
    (payload) => {
      if (!payload) return;
      if (payload.xpAwarded > 0) {
        const desc =
          payload.transactions?.length === 1
            ? payload.transactions[0].description
            : `${payload.transactions?.length || 1} rewards earned`;
        pushToast({
          kind: 'xp',
          title: `+${payload.xpAwarded} XP earned`,
          subtitle: desc,
        });
      }
      if (Array.isArray(payload.newlyUnlockedAchievements)) {
        for (const ach of payload.newlyUnlockedAchievements) {
          pushToast({
            kind: 'achievement',
            title: `Achievement Unlocked: ${ach.title}`,
            subtitle: ach.description,
            durationMs: 6500,
          });
        }
      }
    },
    [pushToast]
  );

  return (
    <GamificationToastContext.Provider value={{ notifyGamification, pushToast, dismissToast }}>
      {children}
      {/* Floating notification stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed right-4 bottom-20 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 lg:bottom-6 lg:right-6"
        >
          {toasts.map((toast) => {
            const isAchievement = toast.kind === 'achievement';
            return (
              <div
                key={toast.id}
                className={`flex items-start gap-3 rounded-2xl border p-3.5 backdrop-blur-xl shadow-[0_18px_40px_-10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.28)] transition-all ${
                  isAchievement
                    ? 'border-[#CFC2FF]/46 bg-[#342462]/62 text-white'
                    : 'border-[#7CF0A6]/46 bg-[#144028]/62 text-white'
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/30 ${
                    isAchievement
                      ? 'bg-[#7C63D1]/35 text-[#E1D8FF]'
                      : 'bg-[#289652]/35 text-[#A6F7C2]'
                  }`}
                >
                  {isAchievement ? (
                    <Award className="h-[18px] w-[18px]" />
                  ) : (
                    <Sparkles className="h-[18px] w-[18px]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-bold leading-snug">{toast.title}</p>
                  {toast.subtitle && (
                    <p className="mt-0.5 text-xs opacity-80 leading-relaxed">{toast.subtitle}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="shrink-0 rounded-lg p-1 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </GamificationToastContext.Provider>
  );
}

export function useGamificationToast() {
  const ctx = useContext(GamificationToastContext);
  if (!ctx) {
    throw new Error('useGamificationToast must be used within GamificationToastProvider');
  }
  return ctx;
}
