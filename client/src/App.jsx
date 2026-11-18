import { useEffect, useState } from 'react';
import { ClipboardList, FlaskConical, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from './auth.jsx';
import Login from './pages/Login.jsx';
import EquipmentList from './pages/EquipmentList.jsx';
import MyLoans from './pages/MyLoans.jsx';
import StaffDashboard from './pages/StaffDashboard.jsx';

// Hash routes so the back button and deep links work: #/equipment, #/loans, #/dashboard
const useHashRoute = (fallback) => {
  const read = () => window.location.hash.replace(/^#\//, '') || fallback;
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return route;
};

function LiveIndicator() {
  const { socket } = useAuth();
  const [up, setUp] = useState(Boolean(socket?.connected));
  useEffect(() => {
    if (!socket) return undefined;
    const on = () => setUp(true);
    const off = () => setUp(false);
    setUp(socket.connected);
    socket.on('connect', on);
    socket.on('disconnect', off);
    return () => { socket.off('connect', on); socket.off('disconnect', off); };
  }, [socket]);
  return (
    <span className={`live ${up ? 'live--on' : ''}`} title={up ? 'Receiving live updates' : 'Reconnecting'}>
      <span className="live__dot" aria-hidden /> {up ? 'Live' : 'Offline'}
    </span>
  );
}

export default function App() {
  const { user, isStaff, logout } = useAuth();
  const route = useHashRoute('equipment');

  if (!user) return <Login />;

  const tabs = [
    { key: 'equipment', label: 'Equipment', Icon: FlaskConical },
    isStaff
      ? { key: 'dashboard', label: 'Loan dashboard', Icon: LayoutDashboard }
      : { key: 'loans', label: 'My loans', Icon: ClipboardList },
  ];
  const page = tabs.some((t) => t.key === route) ? route : 'equipment';

  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="topbar__inner">
          <span className="wordmark">CUI <span>Lab Booking</span></span>
          <nav className="tabs" aria-label="Main">
            {tabs.map(({ key, label, Icon }) => (
              <a key={key} href={`#/${key}`} className="tab" aria-current={page === key ? 'page' : undefined}>
                <Icon size={18} aria-hidden /> <span>{label}</span>
              </a>
            ))}
          </nav>
          <div className="user">
            <LiveIndicator />
            <span className="user__name">{user.name}<span className={`role role--${user.role}`}>{user.role}</span></span>
            <button className="icon-btn icon-btn--on-dark" onClick={logout} aria-label="Log out" title="Log out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="main">
        {page === 'equipment' && <EquipmentList />}
        {page === 'loans' && <MyLoans />}
        {page === 'dashboard' && <StaffDashboard />}
      </main>
    </div>
  );
}
