import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  ExternalLink,
  Gauge,
  Globe2,
  MapPin,
  Phone,
  Mail,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import {
  Alert,
  Badge,
  EmptyState,
  Field,
  PageHeader,
  SectionCard,
  Spinner,
} from '../components/ui.jsx';
import { LEAD_STATUSES } from '../utils/constants.js';
import {
  dateTime,
  relativeTime,
  scoreTone,
  statusTone,
  websiteTone,
} from '../utils/format.js';

const MetricBar = ({ label, value }) => {
  const tone =
    value == null ? 'bg-gray-600' : value >= 80 ? 'bg-success' : value >= 50 ? 'bg-warning' : 'bg-danger';
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-muted">{label}</span>
        <span className="font-mono text-gray-300">{value == null ? '—' : Math.round(value)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
        <div
          className={`h-full rounded-full ${tone}`}
          style={{ width: `${value == null ? 0 : Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
};

const LeadDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await api.get(`/leads/${id}`);
      setData(res.data);
      setForm(res.data.lead);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const lead = data?.lead;
  const latestAudit = data?.audits?.[0];

  const saveLead = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        businessName: form.businessName,
        category: form.category,
        phone: form.phone,
        email: form.email,
        website: form.website,
        address: form.address,
        city: form.city,
        country: form.country,
        websiteStatus: form.websiteStatus,
        leadStatus: form.leadStatus,
        notes: form.notes,
      };
      const { data: res } = await api.patch(`/leads/${id}`, payload);
      setData((prev) => ({ ...prev, lead: res.lead }));
      setForm(res.lead);
      toast.success('Lead updated.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const analyze = async () => {
    setAnalyzing(true);
    try {
      const { data: res } = await api.post(`/analyzer/${id}`);
      setData((prev) => ({
        ...prev,
        lead: res.lead,
        audits: [res.audit, ...(prev.audits || [])],
      }));
      setForm(res.lead);
      toast.success('Website analyzed.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const score = async () => {
    setScoring(true);
    try {
      const { data: res } = await api.post(`/ai/score/${id}`);
      setData((prev) => ({ ...prev, lead: res.lead }));
      setForm(res.lead);
      toast.success(`Opportunity score recalculated: ${res.score}/100.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setScoring(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete ${lead.businessName}?`)) return;
    try {
      await api.delete(`/leads/${id}`);
      toast.success('Lead deleted.');
      navigate('/leads');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const copy = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard.');
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-1/3" />
        <div className="skeleton h-40 w-full" />
        <div className="skeleton h-60 w-full" />
      </div>
    );
  }

  if (error || !lead) {
    return (
      <SectionCard>
        <EmptyState
          icon={Globe2}
          title="Lead not found"
          message={error || 'This lead may have been deleted.'}
          action={
            <Link to="/leads" className="btn-primary btn-sm">
              Back to leads
            </Link>
          }
        />
      </SectionCard>
    );
  }

  return (
    <div className="animate-fade-in">
      <button
        onClick={() => navigate('/leads')}
        className="mb-3 inline-flex items-center gap-1 text-xs text-muted transition hover:text-white"
      >
        <ArrowLeft size={13} /> Back to leads
      </button>

      <PageHeader
        title={lead.businessName}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <Badge className={statusTone(lead.leadStatus)}>{lead.leadStatus}</Badge>
            <span className="text-muted">·</span>
            <span>{lead.category || 'Uncategorised'}</span>
            <span className="text-muted">·</span>
            <span>{[lead.city, lead.country].filter(Boolean).join(', ') || 'Location unknown'}</span>
          </span>
        }
        actions={
          <>
            {lead.website && (
              <button className="btn-secondary" onClick={analyze} disabled={analyzing}>
                {analyzing ? <Spinner size={15} /> : <Gauge size={15} />} Analyze website
              </button>
            )}
            <button className="btn-secondary" onClick={score} disabled={scoring}>
              {scoring ? <Spinner size={15} /> : <RefreshCw size={15} />} Recalculate score
            </button>
            <button className="btn-primary" onClick={() => navigate(`/outreach?leadId=${lead._id}`)}>
              <Sparkles size={15} /> Generate outreach
            </button>
            <button className="btn-danger" onClick={remove} title="Delete lead">
              <Trash2 size={15} />
            </button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <SectionCard title="Business details" description="Edit and keep records accurate">
            <form onSubmit={saveLead} className="grid gap-3 p-4 sm:grid-cols-2">
              <Field label="Business name">
                <input
                  value={form.businessName}
                  onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))}
                  className="input"
                />
              </Field>
              <Field label="Category">
                <input
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="input"
                />
              </Field>
              <Field label="Phone">
                <input
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  className="input"
                />
              </Field>
              <Field label="Email">
                <input
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  className="input"
                />
              </Field>
              <Field label="Website">
                <input
                  value={form.website}
                  onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
                  className="input"
                  placeholder="https://"
                />
              </Field>
              <Field label="Website status">
                <select
                  value={form.websiteStatus}
                  onChange={(e) => setForm((p) => ({ ...p, websiteStatus: e.target.value }))}
                  className="input"
                >
                  <option>Unknown</option>
                  <option>No website</option>
                  <option>Has website</option>
                </select>
              </Field>
              <Field label="City">
                <input
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                  className="input"
                />
              </Field>
              <Field label="Country">
                <input
                  value={form.country}
                  onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                  className="input"
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Address">
                  <input
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    className="input"
                  />
                </Field>
              </div>
              <Field label="Lead status">
                <select
                  value={form.leadStatus}
                  onChange={(e) => setForm((p) => ({ ...p, leadStatus: e.target.value }))}
                  className="input"
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Notes" hint="Keep notes factual. Avoid storing sensitive personal data you do not need.">
                  <textarea
                    rows={4}
                    value={form.notes}
                    onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                    className="input resize-none"
                    placeholder="Call outcomes, context, next steps…"
                  />
                </Field>
              </div>
              <div className="flex items-center justify-between sm:col-span-2">
                <p className="text-[11px] text-muted">
                  Source: {lead.source || '—'} · Added {dateTime(lead.createdAt)}
                </p>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? <Spinner size={15} /> : <Save size={15} />} Save changes
                </button>
              </div>
            </form>
          </SectionCard>

          <SectionCard
            title="Website audit"
            description={latestAudit ? `Last analyzed ${dateTime(latestAudit.createdAt)} · source: ${latestAudit.source}` : 'No audit yet'}
            actions={
              lead.website ? (
                <button className="btn-secondary btn-sm" onClick={analyze} disabled={analyzing}>
                  {analyzing ? <Spinner size={13} /> : <Gauge size={13} />} {latestAudit ? 'Re-analyze' : 'Analyze'}
                </button>
              ) : null
            }
          >
            {!lead.website ? (
              <EmptyState
                icon={Globe2}
                title="No website on record"
                message="Add a website URL to run a performance and SEO audit."
              />
            ) : !latestAudit ? (
              <EmptyState
                icon={Gauge}
                title="Not analyzed yet"
                message="Run an audit to collect measurable performance, SEO and accessibility data."
                action={
                  <button className="btn-primary btn-sm" onClick={analyze} disabled={analyzing}>
                    {analyzing ? <Spinner size={13} /> : <Gauge size={13} />} Analyze website
                  </button>
                }
              />
            ) : (
              <div className="space-y-4 p-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <MetricBar label="Performance" value={latestAudit.performance} />
                  <MetricBar label="Accessibility" value={latestAudit.accessibility} />
                  <MetricBar label="SEO" value={latestAudit.seo} />
                  <MetricBar label="Best practices" value={latestAudit.bestPractices} />
                </div>
                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-panel px-3 py-2.5 text-xs">
                  <span className="text-muted">Overall</span>
                  <Badge className={`font-mono ${scoreTone(latestAudit.overallScore)}`}>
                    {latestAudit.overallScore ?? '—'}/100
                  </Badge>
                  <span className="flex items-center gap-1 text-muted">
                    {latestAudit.mobileFriendly ? (
                      <CheckCircle2 size={13} className="text-success" />
                    ) : (
                      <XCircle size={13} className="text-warning" />
                    )}
                    {latestAudit.mobileFriendly ? 'Responsive viewport found' : 'Mobile viewport missing'}
                  </span>
                  {latestAudit.url && (
                    <a
                      href={latestAudit.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="ml-auto inline-flex items-center gap-1 text-accent2 hover:underline"
                    >
                      Open site <ExternalLink size={11} />
                    </a>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-warning">
                      Findings
                    </h3>
                    <ul className="space-y-1.5">
                      {latestAudit.findings?.map((f, i) => (
                        <li key={i} className="flex gap-2 text-xs text-gray-300">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-warning" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-success">
                      Recommendations
                    </h3>
                    <ul className="space-y-1.5">
                      {latestAudit.recommendations?.map((f, i) => (
                        <li key={i} className="flex gap-2 text-xs text-gray-300">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-success" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Outreach history" description="Generated messages for this lead">
            {!data.outreach?.length ? (
              <EmptyState
                icon={Sparkles}
                title="No outreach generated"
                message="Generate a personalised email, WhatsApp message or proposal."
                action={
                  <button
                    className="btn-primary btn-sm"
                    onClick={() => navigate(`/outreach?leadId=${lead._id}`)}
                  >
                    Generate outreach
                  </button>
                }
              />
            ) : (
              <ul className="divide-y divide-line/70">
                {data.outreach.map((item) => (
                  <li key={item._id} className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="border-accent/30 bg-accent/10 text-accent">
                        {item.messageType}
                      </Badge>
                      <span className="text-[11px] text-muted">{item.tone}</span>
                      <span className="text-[11px] text-muted">· {relativeTime(item.createdAt)}</span>
                      <button
                        className="btn-ghost btn-sm ml-auto"
                        onClick={() => copy(item.generatedContent)}
                      >
                        <Copy size={12} /> Copy
                      </button>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-gray-300">
                      {item.generatedContent}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Opportunity score">
            <div className="p-4">
              <div className="flex items-center gap-4">
                <div
                  className={`flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 ${
                    lead.opportunityScore >= 80
                      ? 'border-success/50 text-success'
                      : lead.opportunityScore >= 50
                        ? 'border-warning/50 text-warning'
                        : 'border-line text-muted'
                  }`}
                >
                  <span className="font-mono text-2xl font-semibold">
                    {lead.opportunityScore ?? '—'}
                  </span>
                  <span className="text-[10px] uppercase tracking-wide">of 100</span>
                </div>
                <div>
                  <Badge className={scoreTone(lead.opportunityScore)}>
                    {lead.opportunityScore == null
                      ? 'Unscored'
                      : lead.opportunityScore >= 80
                        ? 'High opportunity'
                        : lead.opportunityScore >= 50
                          ? 'Medium opportunity'
                          : 'Low opportunity'}
                  </Badge>
                  <p className="mt-2 text-[11px] leading-relaxed text-muted">
                    Explainable scoring based on website availability, audit evidence, category and
                    contact completeness.
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-1.5">
                {(lead.scoreReasons || []).length === 0 ? (
                  <li className="text-xs text-muted">No reasons recorded yet. Recalculate the score.</li>
                ) : (
                  lead.scoreReasons.map((reason, i) => (
                    <li key={i} className="flex gap-2 text-xs text-gray-300">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                      {reason}
                    </li>
                  ))
                )}
              </ul>
            </div>
          </SectionCard>

          <SectionCard title="Contact & source">
            <ul className="divide-y divide-line/70 text-sm">
              <li className="flex items-center gap-2 px-4 py-2.5">
                <Phone size={14} className="text-muted" />
                <span className="font-mono text-xs text-gray-300">{lead.phone || 'No phone'}</span>
              </li>
              <li className="flex items-center gap-2 px-4 py-2.5">
                <Mail size={14} className="text-muted" />
                <span className="truncate text-xs text-gray-300">{lead.email || 'No email'}</span>
              </li>
              <li className="flex items-center gap-2 px-4 py-2.5">
                <Globe2 size={14} className="text-muted" />
                {lead.website ? (
                  <a
                    href={lead.website}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="truncate text-xs text-accent2 hover:underline"
                  >
                    {lead.website}
                  </a>
                ) : (
                  <span className="text-xs text-muted">No website</span>
                )}
              </li>
              <li className="flex items-start gap-2 px-4 py-2.5">
                <MapPin size={14} className="mt-0.5 text-muted" />
                <span className="text-xs text-gray-300">{lead.address || 'No address'}</span>
              </li>
            </ul>
            <div className="border-t border-line px-4 py-3">
              <dl className="space-y-1.5 text-[11px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Source</dt>
                  <dd className="text-right text-gray-300">{lead.source || '—'}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Provider</dt>
                  <dd className="text-right font-mono text-gray-300">{lead.sourceProvider || '—'}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Collected</dt>
                  <dd className="text-right text-gray-300">{dateTime(lead.collectedAt)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Website</dt>
                  <dd className="text-right">
                    <Badge className={websiteTone(lead.websiteStatus)}>{lead.websiteStatus}</Badge>
                  </dd>
                </div>
              </dl>
              {lead.sourceUrl && (
                <a
                  href={lead.sourceUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-2 inline-flex items-center gap-1 text-[11px] text-accent2 hover:underline"
                >
                  View source record <ExternalLink size={10} />
                </a>
              )}
              {lead.sourceProvider === 'google_places' && (
                <div className="mt-3">
                  <Alert tone="warning">
                    Google-sourced records are excluded from exports by default. Keep Google
                    attribution when displaying this data.
                  </Alert>
                </div>
              )}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
};

export default LeadDetail;
