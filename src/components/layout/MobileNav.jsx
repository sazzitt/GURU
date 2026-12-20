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
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E5EAE7] bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2F7552] text-white">
            <Sparkles className="h-4 w-4" strokeWidth={2.2} />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-sm font-extrabold tracking-tight text-[#18211C]">
              LEVEL UP
            </span>
            <span className="text-[11px] font-bold tracking-[0.12em] text-[#3D8E66]">
              2027
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5EAE7] bg-white text-[#18211C] hover:bg-[#F4F7F5]"
        >
          <Menu className="h-[18px] w-[18px]" />
        </button>
      </header>

      {/* Slide-over drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#18211C]/25 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-0 flex h-full w-[280px] max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5EAE7] px-5 py-4">
              <span className="font-display text-sm font-bold text-[#18211C]">
                Navigation
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4E5D55] hover:bg-[#F4F7F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4">
              <div className="space-y-5">
                {NAV_GROUPS.map((group) => (
                  <div key={group.label}>
                    <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B9891]">
                      {group.label}
                    </p>
                    <ul className="space-y-0.5">
                      {group.items
                        .filter((item) => item.to !== '/login')
                        .map(({ to, label, icon: Icon, end }) => (
                          <li key={to}>
                            <NavLink
                              to={to}
                              end={end}
                              onClick={() => setOpen(false)}
                              className={({ isActive }) =>
                                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                                  isActive
                                    ? 'bg-[#EFF8F3] text-[#265D42] font-semibold'
                                    : 'text-[#4E5D55] hover:bg-[#F4F7F5]'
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

            <div className="border-t border-[#ECEFEC] p-4 space-y-2.5">
              {user && (
                <div className="px-1">
                  <p className="truncate text-xs font-semibold text-[#18211C]">{user.fullName}</p>
                  <p className="truncate text-[11px] text-[#78877F]">{user.email}</p>
                </div>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#DCE3DF] bg-[#FAFBF9] px-3 py-2 text-xs font-semibold text-[#4E5D55] hover:bg-[#F2F5F3]"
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
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E5EAE7] bg-white/95 backdrop-blur-md lg:hidden"
      style={{ boxShadow: 'var(--shadow-nav)' }}
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5 px-2 py-1.5">
        {MOBILE_BOTTOM_NAV.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10.5px] font-medium transition-colors ${
                  isActive ? 'text-[#2F7552]' : 'text-[#78877F] hover:text-[#18211C]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
                      isActive ? 'bg-[#EFF8F3]' : 'bg-transparent'
                    }`}
                  >
                    <Icon className="h-[17px] w-[17px]" strokeWidth={isActive ? 2.2 : 1.8} />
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
