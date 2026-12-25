import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar.jsx';
import { MobileBottomNav, MobileTopBar } from './MobileNav.jsx';
import { ReminderNotifier } from '../reminders/ReminderNotifier.jsx';
import { NatureBackground } from './NatureBackground.jsx';

export function AppShell() {
  return (
    <div className="relative min-h-screen text-[#16201B] lg:flex">
      {/* Looping nature video backdrop behind frosted glass */}
      <NatureBackground />
      <ReminderNotifier />
      <div className="relative z-10 flex min-h-screen w-full lg:flex">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileTopBar />
          <main className="mx-auto w-full max-w-[1340px] flex-1 px-4 pt-5 pb-28 sm:px-6 sm:pt-7 lg:px-8 lg:py-6">
            <Outlet />
          </main>
          <MobileBottomNav />
        </div>
      </div>
    </div>
  );
}
