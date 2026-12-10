import { Outlet } from 'react-router-dom';

export default function ArenaLayout() {
  return (
    <main className="arena-shell">
      <Outlet />
    </main>
  );
}
