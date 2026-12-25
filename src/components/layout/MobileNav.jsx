import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X, Sparkles } from 'lucide-react';
import { MOBILE_BOTTOM_NAV, NAV_GROUPS } from './navConfig.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function MobileTopBar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <header className="sticky top-3 z-30 mx-3 mt-3 flex items-center justify-between rounded-2xl glass-sidebar px-4 py-2.5 lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#36B260] to-[#27894A] text-white shadow-sm">
            <Sparkles className="h-4 w-4" strokeWidth={2.2} />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-sm font-extrabold tracking-tight text-[#16201B]">
              LEVEL UP
            </span>
            <span className="text-[11px] font-bold tracking-[0.12em] text-[#27894A]">
              2027
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/46 bg-white/18 text-[#0E1812] backdrop-blur-md hover:bg-white/36 cursor-pointer"
        >
          <Menu className="h-[18px] w-[18px]" />
        </button>
      </header>

      {/* Slide-over frosted glass drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#14201A]/25 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-3 top-3 bottom-3 flex w-[280px] max-w-[85vw] flex-col rounded-[28px] glass-modal">
            <div className="flex items-center justify-between border-b border-white/50 px-5 py-4">
              <span className="font-display text-sm font-bold text-[#16201B]">
                Navigation
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/46 bg-white/22 text-[#1E2C24] hover:bg-white/42 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4">
              <div className="space-y-5">
                {NAV_GROUPS.map((group) => (
                  <div key={group.label}>
                    <p className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#5B6B62]">
                      {group.label}
                    </p>
                    <ul className="space-y-1">
                      {group.items
                        .filter((item) => item.to !== '/login')
                        .map(({ to, label, icon: Icon, end }) => (
                          <li key={to}>
                            <NavLink
                              to={to}
                              end={end}
                              onClick={() => setOpen(false)}
                              className={({ isActive }) =>
                                `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                                  isActive
                                    ? 'glass-pill-active font-semibold'
                                    : 'text-[#202E26] hover:bg-white/22'
                                }`
                              }
                            >
                              <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.9} />
                              <span>{label}</span>
                            </NavLink>
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            </nav>

            <div className="border-t border-white/50 p-4 space-y-2.5">
              {user && (
                <div className="px-1">
                  <p className="truncate text-xs font-semibold text-[#16201B]">{user.fullName}</p>
                  <p className="truncate text-[11px] text-[#56665D]">{user.email}</p>
                </div>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-white/48 bg-white/20 px-3 py-2 text-xs font-semibold text-[#1E2C24] hover:bg-white/38 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function MobileBottomNav() {
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-3 bottom-3 z-30 mx-auto max-w-md rounded-full glass-sidebar px-2 py-1.5 lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {MOBILE_BOTTOM_NAV.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[10.5px] font-medium transition-all ${
                  isActive ? 'text-[#1D6B3B] font-semibold' : 'text-[#54645B] hover:text-[#16201B]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-10 items-center justify-center rounded-full transition-all ${
                      isActive ? 'glass-pill-active text-white' : 'bg-transparent'
                    }`}
                  >
                    <Icon className="h-[16px] w-[16px]" strokeWidth={isActive ? 2.2 : 1.85} />
                  </span>
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
