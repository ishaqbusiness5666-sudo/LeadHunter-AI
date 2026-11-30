import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, MailCheck, RefreshCw } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import { Alert, Spinner } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage } from '../services/api.js';

const VerifyEmail = () => {
  const { user, verifyEmail, resendVerification } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const stateEmail =
    location.state?.email || new URLSearchParams(location.search).get('email') || '';
  const [email, setEmail] = useState(stateEmail);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.info || '');
  const [delivery, setDelivery] = useState(location.state?.emailDelivery || '');
  const [debugCode, setDebugCode] = useState(location.state?.debugCode || '');
  const [cooldown, setCooldown] = useState(Number(location.state?.resendAfter) || 0);

  useEffect(() => {
    if (!cooldown) return undefined;
    const timer = setInterval(() => setCooldown((value) => (value <= 1 ? 0 : value - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (user) return <Navigate to="/" replace />;

  const onCodeChange = (event) => {
    setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await verifyEmail(email.trim(), code);
      success('Email verified. Welcome to LeadHunter AI.');
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const onResend = async () => {
    if (!email) {
      setError('Enter your email address first.');
      return;
    }
    setResending(true);
    setError('');
    try {
      const data = await resendVerification(email.trim());
      setNotice(data.message || 'A new verification code has been sent.');
      if (data.emailDelivery) setDelivery(data.emailDelivery);
      if (data.debugVerificationCode) setDebugCode(data.debugVerificationCode);
      setCooldown(Number(data.resendAfter) || 60);
      success('Verification code sent.');
    } catch (err) {
      const data = err.response?.data;
      if (err.response?.status === 429 && data?.retryAfter) {
        setCooldown(Number(data.retryAfter) || 60);
      }
      setError(getErrorMessage(err));
      toastError(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell>
      <div className="mb-7">
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 text-accent">
          <MailCheck size={20} />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Verify your email</h1>
        <p className="mt-1 text-sm text-muted">
          Enter the 6-digit code we sent to your email address.
        </p>
      </div>

      {delivery === 'console' && (
        <div className="mb-4">
          <Alert tone="warning">
            Email delivery is not configured, so the code was printed in the server terminal.
            Add <span className="font-mono">BREVO_API_KEY</span> (or SMTP settings) to{' '}
            <span className="font-mono">server/.env</span> to send real emails.
          </Alert>
        </div>
      )}

      {debugCode && (
        <div className="mb-4">
          <Alert tone="info">
            Development verification code: <span className="font-mono font-semibold">{debugCode}</span>
          </Alert>
        </div>
      )}

      {notice && (
        <div className="mb-4">
          <Alert tone="info">{notice}</Alert>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 text-xs text-danger">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="input"
            placeholder="you@agency.com"
            autoComplete="email"
          />
        </div>

        <div>
          <label className="label" htmlFor="code">
            Verification code
          </label>
          <input
            id="code"
            name="code"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            required
            value={code}
            onChange={onCodeChange}
            className="input text-center font-mono text-xl tracking-[0.5em]"
            placeholder="000000"
            autoComplete="one-time-code"
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? <Spinner /> : <MailCheck size={16} />}
          {loading ? 'Verifying…' : 'Verify email'}
        </button>
      </form>

      <div className="mt-4 flex flex-col gap-3">
        <button
          type="button"
          onClick={onResend}
          disabled={resending || cooldown > 0}
          className="btn-secondary w-full"
        >
          {resending ? <Spinner /> : <RefreshCw size={16} />}
          {resending
            ? 'Sending…'
            : cooldown > 0
              ? `Resend code in ${cooldown}s`
              : 'Resend verification code'}
        </button>

        <Link to="/login" className="link inline-flex items-center justify-center gap-1.5 text-xs">
          <ArrowLeft size={14} />
          Back to sign in
        </Link>
      </div>
    </AuthShell>
  );
};

export default VerifyEmail;
