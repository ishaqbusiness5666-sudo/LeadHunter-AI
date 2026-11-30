import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Copy,
  MessageSquare,
  Send,
  Sparkles,
  Wand2,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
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
import { MESSAGE_TYPES, TONES } from '../utils/constants.js';
import { dateTime, relativeTime, scoreTone, websiteTone } from '../utils/format.js';

const AIOutreach = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [leads, setLeads] = useState([]);
  const [leadId, setLeadId] = useState(searchParams.get('leadId') || '');
  const [context, setContext] = useState(null);
  const [history, setHistory] = useState([]);
  const [aiConfigured, setAiConfigured] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [content, setContent] = useState('');
  const [provider, setProvider] = useState('');

  const [form, setForm] = useState({
    messageType: 'Professional email',
    tone: 'Professional',
    services: (user?.services || []).join(', '),
  });

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/leads', { params: { limit: 100 } }), api.get('/ai/status')])
      .then(([leadsRes, statusRes]) => {
        if (!active) return;
        setLeads(leadsRes.data.leads || []);
        setAiConfigured(statusRes.data.configured);
        if (!leadId && leadsRes.data.leads?.length) setLeadId(leadsRes.data.leads[0]._id);
      })
      .catch((err) => active && toast.error(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!leadId) return;
    let active = true;
    api
      .get(`/leads/${leadId}`)
      .then(({ data }) => {
        if (!active) return;
        setContext(data);
        setHistory(data.outreach || []);
        setContent('');
        setProvider('');
      })
      .catch((err) => active && toast.error(getErrorMessage(err)));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId]);

  const lead = context?.lead;
  const audit = context?.audits?.[0];

  const generate = async () => {
    if (!leadId) return;
    setGenerating(true);
    try {
      const { data } = await api.post(`/ai/outreach/${leadId}`, {
        messageType: form.messageType,
        tone: form.tone,
        services: form.services
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setContent(data.outreach.generatedContent);
      setProvider(data.provider);
      setHistory((prev) => [data.outreach, ...prev]);
      setAiConfigured(true);
      toast.success('Message generated. Review before sending.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const copy = () => {
    if (!content) return;
    navigator.clipboard.writeText(content);
    toast.success('Copied to clipboard.');
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="AI outreach"
        subtitle="Draft evidence-grounded emails, WhatsApp messages and proposals. Always review before sending."
      />

      {aiConfigured === false && (
        <div className="mb-4">
          <Alert tone="warning">
            No AI provider is configured, so generation is disabled. Add OPENAI_API_KEY or
            OPENROUTER_API_KEY to <span className="font-mono">server/.env</span> to enable it. Scoring
            and website audits still work without AI.
          </Alert>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-5">
        <div className="space-y-4 xl:col-span-2">
          <SectionCard title="1. Choose a lead" description="Outreach uses only this lead's verified data">
            <div className="space-y-3 p-4">
              {loading ? (
                <div className="skeleton h-10 w-full" />
              ) : leads.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="No saved leads"
                  message="Save a business before generating outreach."
                  action={
                    <button className="btn-primary btn-sm" onClick={() => navigate('/find')}>
                      Find businesses
                    </button>
                  }
                />
              ) : (
                <>
                  <Field label="Lead">
                    <select
                      value={leadId}
                      onChange={(e) => setLeadId(e.target.value)}
                      className="input"
                    >
                      {leads.map((l) => (
                        <option key={l._id} value={l._id} className="bg-panel">
                          {l.businessName}
                        </option>
                      ))}
                    </select>
                  </Field>

                  {lead && (
                    <div className="space-y-2 rounded-lg border border-line bg-panel p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted">Category</span>
                        <span className="text-gray-300">{lead.category || '—'}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted">Website</span>
                        <Badge className={websiteTone(lead.websiteStatus)}>{lead.websiteStatus}</Badge>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted">Opportunity</span>
                        <Badge className={`font-mono ${scoreTone(lead.opportunityScore)}`}>
                          {lead.opportunityScore ?? '—'}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted">Audit evidence</span>
                        <span className="text-gray-300">{audit ? `${audit.findings?.length || 0} findings` : 'None'}</span>
                      </div>
                      <button
                        className="btn-secondary btn-sm mt-1 w-full"
                        onClick={() => navigate(`/leads/${lead._id}`)}
                      >
                        Open lead profile
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </SectionCard>

          <SectionCard title="2. Message options" description="Tone and services shape the draft">
            <div className="space-y-3 p-4">
              <Field label="Message type">
                <select
                  value={form.messageType}
                  onChange={(e) => setForm((p) => ({ ...p, messageType: e.target.value }))}
                  className="input"
                >
                  {MESSAGE_TYPES.map((m) => (
                    <option key={m} className="bg-panel">
                      {m}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Tone">
                <select
                  value={form.tone}
                  onChange={(e) => setForm((p) => ({ ...p, tone: e.target.value }))}
                  className="input"
                >
                  {TONES.map((t) => (
                    <option key={t} className="bg-panel">
                      {t}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Your services" hint="Comma-separated. Used to tailor the offer.">
                <input
                  value={form.services}
                  onChange={(e) => setForm((p) => ({ ...p, services: e.target.value }))}
                  className="input"
                  placeholder="Website design, SEO, maintenance"
                />
              </Field>
              <button
                className="btn-primary w-full"
                onClick={generate}
                disabled={!leadId || generating || aiConfigured === false}
              >
                {generating ? <Spinner size={15} /> : <Wand2 size={15} />}
                {generating ? 'Generating…' : 'Generate message'}
              </button>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-4 xl:col-span-3">
          <SectionCard
            title="Draft"
            description="Edit freely before copying. Sending is always manual."
            actions={
              content ? (
                <div className="flex items-center gap-2">
                  {provider && (
                    <Badge className="border-accent2/30 bg-accent2/10 text-accent2">{provider}</Badge>
                  )}
                  <button className="btn-secondary btn-sm" onClick={copy}>
                    <Copy size={13} /> Copy
                  </button>
                </div>
              ) : null
            }
          >
            {!content ? (
              <EmptyState
                icon={Sparkles}
                title="No draft yet"
                message="Choose a lead and message options, then generate a draft grounded in the lead's actual data and audit findings."
              />
            ) : (
              <div className="p-4">
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={16}
                  className="input resize-y font-sans leading-relaxed"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-muted">
                    Review facts, respect anti-spam laws and provide an opt-out where required.
                  </p>
                  <button className="btn-secondary btn-sm" onClick={generate} disabled={generating}>
                    {generating ? <Spinner size={12} /> : <Wand2 size={12} />} Regenerate
                  </button>
                </div>
              </div>
            )}
          </SectionCard>

          <SectionCard title="History" description="Previously generated messages for this lead">
            {history.length === 0 ? (
              <EmptyState icon={Send} title="No messages yet" message="Generated drafts are saved here." />
            ) : (
              <ul className="divide-y divide-line/70">
                {history.map((item) => (
                  <li key={item._id} className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="border-accent/30 bg-accent/10 text-accent">
                        {item.messageType}
                      </Badge>
                      <span className="text-[11px] text-muted">{item.tone}</span>
                      <span className="text-[11px] text-muted">· {relativeTime(item.createdAt)}</span>
                      <button
                        className="btn-ghost btn-sm ml-auto"
                        onClick={() => {
                          setContent(item.generatedContent);
                          setProvider(item.source);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        Load
                      </button>
                    </div>
                    <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-xs leading-relaxed text-gray-400">
                      {item.generatedContent}
                    </p>
                    <p className="mt-1 text-[10px] text-muted">Created {dateTime(item.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
};

export default AIOutreach;
