import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Sparkles } from 'lucide-react';
import { NAV_GROUPS } from './navConfig.js';
import { useAuth } from '../../context/AuthContext.jsx';

function getInitials(name, email) {
  const source = name || email || 'LU';
  const parts = source.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const displayName = user?.fullName || 'Owner';
  const displayEmail = user?.email || '';
  const initials = getInitials(displayName, displayEmail);

  return (
    <aside className="hidden lg:flex lg:w-[264px] lg:shrink-0 lg:flex-col lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)] lg:m-4 lg:mr-0 rounded-[28px] glass-sidebar">
      {/* Brand */}
      <div className="flex items-center gap-3 px-6 pt-6 pb-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#36B260] to-[#27894A] text-white shadow-[0_8px_20px_-6px_rgba(39,137,74,0.6),inset_0_1px_0_rgba(255,255,255,0.4)]">
          <Sparkles className="h-[19px] w-[19px]" strokeWidth={2.2} />
        </div>
        <div className="min-w-0">
          <p className="font-display text-sm font-extrabold tracking-tight text-[#16201B] leading-none">
            LEVEL UP
          </p>
          <p className="mt-1 text-[11px] font-bold tracking-[0.15em] text-[#27894A] leading-none">
            2027
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3.5 pb-4" aria-label="Main navigation">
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
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13.5px] font-medium transition-all duration-150 ${
                            isActive
                              ? 'glass-pill-active font-semibold'
                              : 'text-[#16231B] hover:bg-white/10 hover:text-[#0B150F]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={`h-[17px] w-[17px] shrink-0 ${
                                isActive ? 'text-white' : 'text-[#52655B]'
                              }`}
                              strokeWidth={isActive ? 2.2 : 1.85}
                            />
                            <span className="truncate">{label}</span>
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {/* Footer authenticated user card */}
      <div className="p-3.5">
        <div className="glass-tile rounded-2xl p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#DFF6E7]/50 to-[#CBEAD7]/40 font-display text-xs font-bold text-[#0C381C] border border-white/45">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#16201B]">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-[#56665D]">
                {displayEmail}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/8 border border-white/34 text-[#16231B] backdrop-blur-sm transition-colors hover:bg-white/22 hover:text-[#0B150F] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
