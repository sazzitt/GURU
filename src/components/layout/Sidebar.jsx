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
    <aside className="hidden lg:flex lg:w-[260px] lg:shrink-0 lg:flex-col lg:border-r lg:border-[#E5EAE7] lg:bg-white lg:sticky lg:top-0 lg:h-screen">
      {/* Brand */}
      <div className="flex items-center gap-3 px-6 pt-6 pb-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2F7552] text-white shadow-sm">
          <Sparkles className="h-[18px] w-[18px]" strokeWidth={2.2} />
        </div>
        <div className="min-w-0">
          <p className="font-display text-sm font-extrabold tracking-tight text-[#18211C] leading-none">
            LEVEL UP
          </p>
          <p className="mt-1 text-[11px] font-semibold tracking-[0.14em] text-[#3D8E66] leading-none">
            2027
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3.5 pb-4" aria-label="Main navigation">
        <div className="space-y-6">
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
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-all duration-150 ${
                            isActive
                              ? 'bg-[#EFF8F3] text-[#265D42] font-semibold'
                              : 'text-[#4E5D55] hover:bg-[#F4F7F5] hover:text-[#18211C]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={`h-[17px] w-[17px] shrink-0 ${
                                isActive ? 'text-[#2F7552]' : 'text-[#7A8981]'
                              }`}
                              strokeWidth={isActive ? 2.2 : 1.8}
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

      {/* Footer authenticated user card + logout */}
      <div className="border-t border-[#ECEFEC] p-4">
        <div className="rounded-xl border border-[#E7ECE9] bg-[#F8FAF9] p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#DCEFE4] font-display text-xs font-bold text-[#265D42]">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#18211C]">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-[#78877F]">
                {displayEmail}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#607067] transition-colors hover:bg-[#E7ECE9] hover:text-[#18211C] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
