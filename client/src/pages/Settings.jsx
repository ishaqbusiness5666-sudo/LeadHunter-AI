import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, Save, ShieldCheck, Sparkles, User } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  Alert,
  Badge,
  Field,
  PageHeader,
  SectionCard,
  Spinner,
} from '../components/ui.jsx';
import { initials } from '../utils/format.js';

const Settings = () => {
  const { user, updateUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    name: user?.name || '',
    company: user?.company || '',
    services: (user?.services || []).join(', '),
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [savingPassword, setSavingPassword] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/ai/status'), api.get('/health')])
      .then(([aiRes, healthRes]) => {
        setStatus({
          ai: aiRes.data.configured,
          demo: healthRes.data.demoData,
        });
      })
      .catch(() => {});
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateUser({
        name: profile.name,
        company: profile.company,
        services: profile.services
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await api.patch('/auth/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password updated.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Settings"
        subtitle="Manage your profile, default services and account security."
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <SectionCard title="Profile" description="Used to personalise outreach messages">
            <form onSubmit={saveProfile} className="space-y-3 p-4">
              <div className="mb-2 flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 font-mono text-sm font-semibold text-accent">
                  {initials(user?.name || 'U')}
                </span>
                <div>
                  <p className="text-sm font-medium text-gray-100">{user?.name}</p>
                  <p className="text-xs text-muted">{user?.email}</p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Full name">
                  <input
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    className="input"
                    required
                  />
                </Field>
                <Field label="Company / agency">
                  <input
                    value={profile.company}
                    onChange={(e) => setProfile((p) => ({ ...p, company: e.target.value }))}
                    className="input"
                    placeholder="Optional"
                  />
                </Field>
              </div>
              <Field
                label="Default services"
                hint="Comma-separated. Used as the default offer in AI outreach."
              >
                <input
                  value={profile.services}
                  onChange={(e) => setProfile((p) => ({ ...p, services: e.target.value }))}
                  className="input"
                  placeholder="Website design, SEO, maintenance"
                />
              </Field>
              <div className="flex justify-end">
                <button className="btn-primary" disabled={savingProfile}>
                  {savingProfile ? <Spinner size={15} /> : <Save size={15} />} Save profile
                </button>
              </div>
            </form>
          </SectionCard>

          <SectionCard title="Security" description="Change your password">
            <form onSubmit={changePassword} className="grid gap-3 p-4 sm:grid-cols-2">
              <Field label="Current password">
                <input
                  type="password"
                  value={passwords.currentPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                  className="input"
                  autoComplete="current-password"
                  required
                />
              </Field>
              <Field label="New password" hint="Minimum 8 characters.">
                <input
                  type="password"
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                  className="input"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </Field>
              <div className="sm:col-span-2 flex justify-between">
                <p className="flex items-center gap-1.5 text-[11px] text-muted">
                  <ShieldCheck size={13} className="text-accent2" /> Passwords are hashed with bcrypt
                  and never returned to the client.
                </p>
                <button className="btn-secondary" disabled={savingPassword}>
                  {savingPassword ? <Spinner size={15} /> : <KeyRound size={15} />} Update password
                </button>
              </div>
            </form>
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Integrations">
            <ul className="divide-y divide-line/70 text-xs">
              <li className="flex items-center justify-between gap-2 px-4 py-3">
                <span className="flex items-center gap-2 text-gray-300">
                  <Sparkles size={14} className="text-accent" /> AI provider
                </span>
                {status == null ? (
                  <Spinner size={13} />
                ) : (
                  <Badge
                    className={
                      status.ai
                        ? 'border-success/30 bg-success/10 text-success'
                        : 'border-warning/30 bg-warning/10 text-warning'
                    }
                  >
                    {status.ai ? 'Configured' : 'Not configured'}
                  </Badge>
                )}
              </li>
              <li className="flex items-center justify-between gap-2 px-4 py-3">
                <span className="text-gray-300">Demo dataset</span>
                {status == null ? (
                  <Spinner size={13} />
                ) : (
                  <Badge
                    className={
                      status.demo
                        ? 'border-accent2/30 bg-accent2/10 text-accent2'
                        : 'border-line bg-white/5 text-muted'
                    }
                  >
                    {status.demo ? 'Enabled' : 'Disabled'}
                  </Badge>
                )}
              </li>
              <li className="flex items-center justify-between gap-2 px-4 py-3">
                <span className="text-gray-300">Google Places</span>
                <Badge className="border-line bg-white/5 text-muted">Server-side only</Badge>
              </li>
            </ul>
            <div className="border-t border-line p-4">
              <Alert tone="info">
                API keys live in <span className="font-mono">server/.env</span>. Only status flags
                are shown here, never the keys themselves.
              </Alert>
            </div>
          </SectionCard>

          <SectionCard title="Account">
            <div className="space-y-3 p-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-muted">
                  <User size={14} /> Email
                </span>
                <span className="truncate text-gray-300">{user?.email}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Member since</span>
                <span className="text-gray-300">
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        year: 'numeric',
                      })
                    : '—'}
                </span>
              </div>
              <button className="btn-danger w-full" onClick={handleLogout}>
                <LogOut size={15} /> Sign out
              </button>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
};

export default Settings;
