import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar.jsx';
import { MobileBottomNav, MobileTopBar } from './MobileNav.jsx';

export function AppShell() {
  return (
    <div className="min-h-screen bg-[#F7F9F8] text-[#18211C] lg:flex">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 pt-5 pb-24 sm:px-6 sm:pt-7 lg:px-10 lg:py-8">
          <Outlet />
        </main>
        <MobileBottomNav />
      </div>
    </div>
  );
}
