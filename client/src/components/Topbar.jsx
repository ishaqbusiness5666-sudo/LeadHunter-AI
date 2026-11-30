import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Search, Settings, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import { initials, relativeTime } from '../utils/format.js';

const TITLES = [
  ['/leads/', 'Lead profile'],
  ['/find', 'Find Businesses'],
  ['/leads', 'My Leads'],
  ['/analyzer', 'Website Analyzer'],
  ['/outreach', 'AI Outreach'],
  ['/analytics', 'Analytics'],
  ['/export', 'Export Center'],
  ['/settings', 'Settings'],
  ['/', 'Overview'],
];

const Topbar = ({ onMenu }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [activity, setActivity] = useState([]);
  const menuRef = useRef(null);
  const notifyRef = useRef(null);

  const title = TITLES.find(([path]) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)
  )?.[1] || 'LeadHunter AI';

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard/activity')
      .then(({ data }) => active && setActivity(data.activity || []))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
      if (notifyRef.current && !notifyRef.current.contains(e.target)) setNotifyOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    const value = query.trim();
    navigate(value ? `/leads?search=${encodeURIComponent(value)}` : '/leads');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-ink/85 px-4 backdrop-blur-md sm:px-6">
      <button
        onClick={onMenu}
        className="btn-ghost -ml-1 px-2 lg:hidden"
        aria-label="Open navigation"
      >
        <Menu size={20} />
      </button>

      <div className="min-w-0">
        <h1 className="truncate text-sm font-semibold text-white sm:text-base">{title}</h1>
        <p className="hidden text-[11px] text-muted sm:block">
          Business intelligence for web development services
        </p>
      </div>

      <form onSubmit={submitSearch} className="ml-auto hidden max-w-xs flex-1 md:block">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved leads…"
            className="input py-1.5 pl-9 text-xs"
            aria-label="Search saved leads"
          />
        </div>
      </form>

      <div className="ml-auto flex items-center gap-1.5 md:ml-2">
        <div className="relative" ref={notifyRef}>
          <button
            onClick={() => setNotifyOpen((v) => !v)}
            className="btn-ghost relative px-2"
            aria-label="Notifications"
          >
            <Bell size={18} />
            {activity.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent2" />
            )}
          </button>
          {notifyOpen && (
            <div className="absolute right-0 mt-2 w-80 animate-fade-in overflow-hidden rounded-xl border border-line bg-surface shadow-2xl">
              <div className="border-b border-line px-4 py-2.5 text-xs font-semibold text-gray-200">
                Recent activity
              </div>
              {activity.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-muted">No activity yet.</p>
              ) : (
                <ul className="max-h-80 divide-y divide-line/70 overflow-y-auto">
                  {activity.map((item, idx) => (
                    <li key={idx} className="px-4 py-2.5">
                      <p className="text-xs text-gray-200">{item.title}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {item.detail} · {relativeTime(item.at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-lg border border-line bg-panel px-2 py-1.5 transition hover:border-gray-600"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent/15 font-mono text-[10px] font-semibold text-accent">
              {initials(user?.name || 'U')}
            </span>
            <span className="hidden max-w-[120px] truncate text-xs text-gray-200 sm:block">
              {user?.name}
            </span>
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 animate-fade-in overflow-hidden rounded-xl border border-line bg-surface shadow-2xl">
              <div className="border-b border-line px-4 py-3">
                <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
                <p className="truncate text-[11px] text-muted">{user?.email}</p>
              </div>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/settings');
                }}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-xs text-gray-300 hover:bg-white/5"
              >
                <Settings size={14} /> Account settings
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/settings');
                }}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-xs text-gray-300 hover:bg-white/5"
              >
                <User size={14} /> Profile
              </button>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 border-t border-line px-4 py-2.5 text-left text-xs text-danger hover:bg-danger/10"
              >
                <LogOut size={14} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
