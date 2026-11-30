import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Crosshair,
  Download,
  Gauge,
  LayoutDashboard,
  Radar,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/find', label: 'Find Businesses', icon: Search },
  { to: '/leads', label: 'My Leads', icon: Users },
  { to: '/analyzer', label: 'Website Analyzer', icon: Gauge },
  { to: '/outreach', label: 'AI Outreach', icon: Sparkles },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/export', label: 'Export Center', icon: Download },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const Sidebar = ({ open, onClose }) => (
  <>
    {open && (
      <div
        className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
    )}
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-sidebar transition-transform duration-200 lg:translate-x-0 ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 text-accent">
            <Crosshair size={18} />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">LeadHunter</p>
            <p className="font-mono text-[10px] uppercase tracking-widest text-accent2">
              AI Platform
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-gray-500 transition hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onClose}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                isActive
                  ? 'bg-accent/10 text-white'
                  : 'text-gray-400 hover:bg-white/5 hover:text-gray-100'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={17}
                  className={isActive ? 'text-accent' : 'text-gray-500 group-hover:text-gray-300'}
                />
                <span>{label}</span>
                {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-line p-3">
        <div className="rounded-lg border border-line bg-surface p-3">
          <div className="flex items-center gap-2 text-xs font-medium text-gray-300">
            <Radar size={14} className="text-accent2" />
            Data provenance
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Every lead records its source. Google-sourced data is excluded from exports by default.
          </p>
        </div>
      </div>
    </aside>
  </>
);

export default Sidebar;
