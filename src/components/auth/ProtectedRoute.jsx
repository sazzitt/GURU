import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F9F8] px-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EFF8F3] text-[#2F7552] animate-pulse">
          <Sparkles className="h-5 w-5" />
        </div>
        <p className="mt-4 font-display text-sm font-semibold text-[#18211C]">
          Verifying session…
        </p>
        <p className="mt-1 text-xs text-[#78877F]">LEVEL UP 2027</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <Outlet />;
}
