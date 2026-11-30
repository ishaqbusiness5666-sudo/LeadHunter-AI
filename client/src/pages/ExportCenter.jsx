import { useEffect, useState } from 'react';
import { Download, FileJson, FileSpreadsheet, FileText, ShieldAlert } from 'lucide-react';
import api, { downloadExport, getErrorMessage } from '../services/api.js';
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
import { scoreTone } from '../utils/format.js';

const FIELDS = [
  ['businessName', 'Business Name'],
  ['category', 'Category'],
  ['phone', 'Phone'],
  ['email', 'Email'],
  ['website', 'Website'],
  ['address', 'Address'],
  ['city', 'City'],
  ['country', 'Country'],
  ['websiteStatus', 'Website Status'],
  ['websiteScore', 'Website Score'],
  ['opportunityScore', 'Opportunity Score'],
  ['leadStatus', 'Lead Status'],
  ['source', 'Source'],
  ['sourceUrl', 'Source URL'],
  ['sourceProvider', 'Source Provider'],
  ['collectedAt', 'Collected At'],
  ['notes', 'Notes'],
  ['createdAt', 'Created At'],
  ['updatedAt', 'Updated At'],
];

const FORMATS = [
  { id: 'csv', label: 'CSV', icon: FileText, desc: 'Comma-separated, UTF-8 safe quoting' },
  { id: 'excel', label: 'Excel', icon: FileSpreadsheet, desc: '.xlsx with formatted headers' },
  { id: 'json', label: 'JSON', icon: FileJson, desc: 'Structured, valid JSON' },
];

const ExportCenter = () => {
  const toast = useToast();
  const [format, setFormat] = useState('csv');
  const [scope, setScope] = useState('all');
  const [fields, setFields] = useState(FIELDS.map(([key]) => key));
  const [includeGoogle, setIncludeGoogle] = useState(false);
  const [filters, setFilters] = useState({ search: '', status: 'Any', websiteStatus: 'Any', minOpportunity: '0' });
  const [leads, setLeads] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/leads', { params: { limit: 100, sort: 'recent' } })
      .then(({ data }) => active && setLeads(data.leads || []))
      .catch((err) => active && toast.error(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleField = (key) =>
    setFields((prev) => (prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key]));
  const allFields = fields.length === FIELDS.length;
  const toggleAllFields = () => setFields(allFields ? [] : FIELDS.map(([key]) => key));

  const toggleLead = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const download = async () => {
    if (!fields.length) {
      toast.error('Select at least one field to export.');
      return;
    }
    if (scope === 'selected' && !selected.length) {
      toast.error('Select at least one lead to export.');
      return;
    }
    setExporting(true);
    try {
      const params = { fields: fields.join(','), includeGoogle: String(includeGoogle) };
      if (scope === 'selected') params.ids = selected.join(',');
      if (scope === 'filtered') {
        if (filters.search) params.search = filters.search;
        if (filters.status !== 'Any') params.status = filters.status;
        if (filters.websiteStatus !== 'Any') params.websiteStatus = filters.websiteStatus;
        if (filters.minOpportunity !== '0') params.minOpportunity = filters.minOpportunity;
      }
      const result = await downloadExport(format, params);
      toast.success(
        result.excluded
          ? `Export ready. ${result.excluded} Google-sourced record(s) were excluded by default.`
          : 'Export ready and downloaded.'
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Export center"
        subtitle="Download CSV, Excel or JSON containing only fields your sources permit you to reuse."
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <SectionCard title="1. Format" description="Choose the file type">
            <div className="grid gap-3 p-4 sm:grid-cols-3">
              {FORMATS.map(({ id, label, icon: Icon, desc }) => (
                <button
                  key={id}
                  onClick={() => setFormat(id)}
                  className={`rounded-lg border p-3 text-left transition ${
                    format === id
                      ? 'border-accent/60 bg-accent/10'
                      : 'border-line bg-panel hover:border-gray-600'
                  }`}
                >
                  <Icon size={18} className={format === id ? 'text-accent' : 'text-muted'} />
                  <p className="mt-2 text-sm font-medium text-gray-100">{label}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{desc}</p>
                </button>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="2. Scope" description="Which saved leads to include">
            <div className="space-y-3 p-4">
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  ['all', 'All eligible leads'],
                  ['filtered', 'Filtered leads'],
                  ['selected', 'Selected leads'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setScope(id)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      scope === id
                        ? 'border-accent/60 bg-accent/10 text-white'
                        : 'border-line bg-panel text-gray-300 hover:border-gray-600'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {scope === 'filtered' && (
                <div className="grid gap-3 rounded-lg border border-line bg-panel p-3 sm:grid-cols-2">
                  <Field label="Search">
                    <input
                      value={filters.search}
                      onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                      className="input"
                      placeholder="Name, city, category…"
                    />
                  </Field>
                  <Field label="Lead status">
                    <select
                      value={filters.status}
                      onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
                      className="input"
                    >
                      <option value="Any">Any</option>
                      {LEAD_STATUSES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Website status">
                    <select
                      value={filters.websiteStatus}
                      onChange={(e) => setFilters((p) => ({ ...p, websiteStatus: e.target.value }))}
                      className="input"
                    >
                      <option value="Any">Any</option>
                      <option>No website</option>
                      <option>Has website</option>
                      <option>Unknown</option>
                    </select>
                  </Field>
                  <Field label="Minimum opportunity">
                    <select
                      value={filters.minOpportunity}
                      onChange={(e) => setFilters((p) => ({ ...p, minOpportunity: e.target.value }))}
                      className="input"
                    >
                      <option value="0">Any</option>
                      <option value="50">50+</option>
                      <option value="80">80+</option>
                    </select>
                  </Field>
                </div>
              )}

              {scope === 'selected' && (
                <div className="overflow-hidden rounded-lg border border-line">
                  {loading ? (
                    <div className="p-4">
                      <div className="skeleton h-6 w-full" />
                    </div>
                  ) : leads.length === 0 ? (
                    <EmptyState icon={Download} title="No saved leads" message="Nothing to select yet." />
                  ) : (
                    <ul className="max-h-72 divide-y divide-line/70 overflow-y-auto">
                      {leads.map((lead) => (
                        <li
                          key={lead._id}
                          className="flex items-center gap-3 px-3 py-2 text-xs hover:bg-white/[0.02]"
                        >
                          <input
                            type="checkbox"
                            checked={selected.includes(lead._id)}
                            onChange={() => toggleLead(lead._id)}
                            className="h-3.5 w-3.5 accent-[#8B5CF6]"
                            aria-label={`Select ${lead.businessName}`}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-gray-200">{lead.businessName}</p>
                            <p className="truncate text-[11px] text-muted">
                              {lead.category || '—'} · {lead.sourceProvider || '—'}
                            </p>
                          </div>
                          <Badge className={`font-mono ${scoreTone(lead.opportunityScore)}`}>
                            {lead.opportunityScore ?? '—'}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="border-t border-line px-3 py-2 text-[11px] text-muted">
                    {selected.length} selected · showing latest {leads.length} leads
                  </div>
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard title="3. Fields" description="Only select information you are permitted to store and share">
            <div className="p-4">
              <button className="btn-secondary btn-sm mb-3" onClick={toggleAllFields}>
                {allFields ? 'Clear all fields' : 'Select all fields'}
              </button>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
                {FIELDS.map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-xs text-gray-300">
                    <input
                      type="checkbox"
                      checked={fields.includes(key)}
                      onChange={() => toggleField(key)}
                      className="h-3.5 w-3.5 accent-[#8B5CF6]"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Summary">
            <div className="space-y-3 p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted">Format</span>
                <Badge className="border-accent/30 bg-accent/10 font-mono text-accent">
                  {format.toUpperCase()}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Scope</span>
                <span className="text-gray-300">{scope}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Fields</span>
                <span className="font-mono text-gray-300">
                  {fields.length}/{FIELDS.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Selected leads</span>
                <span className="font-mono text-gray-300">{scope === 'selected' ? selected.length : '—'}</span>
              </div>

              <label className="flex items-start gap-2 rounded-lg border border-line bg-panel p-2.5">
                <input
                  type="checkbox"
                  checked={includeGoogle}
                  onChange={(e) => setIncludeGoogle(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-[#8B5CF6]"
                />
                <span className="text-[11px] leading-relaxed text-muted">
                  Include Google Places–sourced records. Only enable this if your agreement with
                  Google permits storage and redistribution. Off by default.
                </span>
              </label>

              <button className="btn-primary w-full" onClick={download} disabled={exporting}>
                {exporting ? <Spinner size={15} /> : <Download size={15} />}
                {exporting ? 'Preparing file…' : `Download ${format.toUpperCase()}`}
              </button>
            </div>
          </SectionCard>

          <SectionCard title="Compliance notes">
            <div className="space-y-2 p-4">
              <Alert tone="warning">
                <span className="flex items-start gap-2">
                  <ShieldAlert size={14} className="mt-0.5 shrink-0" />
                  <span>
                    Google Places records are excluded unless explicitly allowed. Keep attribution
                    when displaying Google data in the product.
                  </span>
                </span>
              </Alert>
              <Alert tone="info">
                CSV handles commas and quotes. Excel includes readable headers. JSON is valid and
                structured with an exported timestamp.
              </Alert>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
};

export default ExportCenter;
