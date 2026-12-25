import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { NatureBackground } from '../layout/NatureBackground.jsx';

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center px-4">
        <NatureBackground />
        <div className="card-surface relative z-10 flex flex-col items-center rounded-[28px] px-10 py-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#36B260] to-[#27894A] text-white shadow-md animate-pulse">
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="mt-4 font-display text-sm font-semibold text-[#16201B]">
            Verifying session…
          </p>
          <p className="mt-1 text-xs text-[#5B6B62]">LEVEL UP 2027</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <Outlet />;
}
