import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Gauge,
  Globe2,
  ShieldCheck,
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
import { dateTime, scoreTone, websiteTone } from '../utils/format.js';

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

const WebsiteAnalyzer = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [leads, setLeads] = useState([]);
  const [leadId, setLeadId] = useState(searchParams.get('leadId') || '');
  const [lead, setLead] = useState(null);
  const [audit, setAudit] = useState(null);
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/leads', { params: { limit: 100, sort: 'recent' } })
      .then(({ data }) => {
        if (!active) return;
        setLeads(data.leads || []);
        if (!leadId && data.leads?.length) setLeadId(data.leads[0]._id);
      })
      .catch((err) => active && toast.error(getErrorMessage(err)))
      .finally(() => active && setLoadingLeads(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadAudit = useCallback(async () => {
    if (!leadId) return;
    setLoadingAudit(true);
    try {
      const { data } = await api.get(`/analyzer/${leadId}`);
      setLead(data.lead);
      setAudit(data.audit);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingAudit(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId]);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  const analyze = async () => {
    if (!leadId) return;
    setAnalyzing(true);
    try {
      const { data } = await api.post(`/analyzer/${leadId}`);
      setAudit(data.audit);
      setLead(data.lead);
      toast.success('Audit complete.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const selected = leads.find((l) => l._id === leadId) || lead;
  const hasWebsite = Boolean(selected?.website);
  const metrics = audit?.metrics || {};

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Website analyzer"
        subtitle="Audit a saved lead's website for performance, accessibility, SEO and concrete improvement opportunities."
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4">
          <SectionCard title="Select a lead" description="Only saved leads with a website can be audited">
            <div className="space-y-3 p-4">
              {loadingLeads ? (
                <div className="skeleton h-10 w-full" />
              ) : leads.length === 0 ? (
                <EmptyState
                  icon={Globe2}
                  title="No saved leads"
                  message="Save a business from the finder first."
                  action={
                    <button className="btn-primary btn-sm" onClick={() => navigate('/find')}>
                      Find businesses
                    </button>
                  }
                />
              ) : (
                <>
                  <Field label="Lead">
                    <select value={leadId} onChange={(e) => setLeadId(e.target.value)} className="input">
                      {leads.map((l) => (
                        <option key={l._id} value={l._id} className="bg-panel">
                          {l.businessName} {l.website ? '' : '(no website)'}
                        </option>
                      ))}
                    </select>
                  </Field>

                  {selected && (
                    <div className="space-y-2 rounded-lg border border-line bg-panel p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted">Website status</span>
                        <Badge className={websiteTone(selected.websiteStatus)}>
                          {selected.websiteStatus}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted">URL</span>
                        <span className="max-w-[170px] truncate text-gray-300">
                          {selected.website || '—'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted">Opportunity</span>
                        <Badge className={`font-mono ${scoreTone(selected.opportunityScore)}`}>
                          {selected.opportunityScore ?? '—'}
                        </Badge>
                      </div>
                    </div>
                  )}

                  <button
                    className="btn-primary w-full"
                    onClick={analyze}
                    disabled={!hasWebsite || analyzing}
                  >
                    {analyzing ? <Spinner size={15} /> : <Gauge size={15} />}
                    {analyzing ? 'Analyzing…' : audit ? 'Re-run analysis' : 'Run analysis'}
                  </button>
                  {!hasWebsite && (
                    <p className="text-[11px] text-warning">
                      This lead has no website URL. Add one on the lead profile first.
                    </p>
                  )}
                  <button
                    className="btn-secondary w-full"
                    disabled={!leadId}
                    onClick={() => navigate(`/leads/${leadId}`)}
                  >
                    Open lead profile
                  </button>
                </>
              )}
            </div>
          </SectionCard>

          <div className="rounded-xl border border-line bg-surface p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-200">
              <ShieldCheck size={15} className="text-accent2" /> Safe analysis
            </div>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-muted">
              <li>Blocks localhost, private networks and cloud metadata endpoints.</li>
              <li>Validates redirects and caps response size and timeouts.</li>
              <li>Uses PageSpeed Insights when a key is configured.</li>
              <li>Never executes website JavaScript on the server.</li>
            </ul>
          </div>
        </div>

        <div className="space-y-4 xl:col-span-2">
          <SectionCard
            title="Audit results"
            description={audit ? `Analyzed ${dateTime(audit.createdAt)} · source: ${audit.source}` : 'No audit for this lead yet'}
          >
            {loadingAudit ? (
              <div className="space-y-3 p-4">
                <div className="skeleton h-16 w-full" />
                <div className="skeleton h-40 w-full" />
              </div>
            ) : !audit ? (
              <EmptyState
                icon={Gauge}
                title="No audit available"
                message={
                  hasWebsite
                    ? 'Run the analysis to collect measurable data and recommendations.'
                    : 'Select a lead that has a website.'
                }
              />
            ) : (
              <div className="space-y-4 p-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <MetricBar label="Performance" value={audit.performance} />
                  <MetricBar label="Accessibility" value={audit.accessibility} />
                  <MetricBar label="SEO" value={audit.seo} />
                  <MetricBar label="Best practices" value={audit.bestPractices} />
                </div>

                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-panel px-3 py-2.5 text-xs">
                  <span className="text-muted">Overall</span>
                  <Badge className={`font-mono ${scoreTone(audit.overallScore)}`}>
                    {audit.overallScore ?? '—'}/100
                  </Badge>
                  <span className="flex items-center gap-1 text-muted">
                    {audit.mobileFriendly ? (
                      <CheckCircle2 size={13} className="text-success" />
                    ) : (
                      <XCircle size={13} className="text-warning" />
                    )}
                    {audit.mobileFriendly ? 'Responsive viewport found' : 'Mobile viewport missing'}
                  </span>
                  {audit.url && (
                    <a
                      href={audit.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="ml-auto inline-flex items-center gap-1 text-accent2 hover:underline"
                    >
                      Open site <ExternalLink size={11} />
                    </a>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ['Response time', metrics.responseTimeMs ? `${(metrics.responseTimeMs / 1000).toFixed(2)}s` : '—'],
                    ['Page size', metrics.pageSizeKb ? `${metrics.pageSizeKb} KB` : '—'],
                    ['HTTPS', metrics.https ? 'Yes' : 'No'],
                    ['Images missing alt', metrics.imagesWithoutAlt ?? '—'],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-line bg-panel px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-muted">{label}</p>
                      <p className="mt-1 font-mono text-sm text-gray-200">{value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-warning">
                      Findings
                    </h3>
                    <ul className="space-y-1.5">
                      {audit.findings?.map((f, i) => (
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
                      {audit.recommendations?.map((f, i) => (
                        <li key={i} className="flex gap-2 text-xs text-gray-300">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-success" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {audit.source === 'heuristic' && (
                  <Alert tone="info">
                    This audit used deterministic heuristics. Configure OPENAI_API_KEY or
                    OPENROUTER_API_KEY to add AI interpretation of the collected evidence.
                  </Alert>
                )}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
};

export default WebsiteAnalyzer;
