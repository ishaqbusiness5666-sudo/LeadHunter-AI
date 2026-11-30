import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  Check,
  ChevronDown,
  ExternalLink,
  Gauge,
  Save,
  Search,
  Sparkles,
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
  TableSkeleton,
} from '../components/ui.jsx';
import { dateShort, scoreTone, websiteTone } from '../utils/format.js';

const CATEGORIES = [
  'Restaurants',
  'Cafes',
  'Gyms',
  'Dental clinics',
  'Hospitals',
  'Real estate agencies',
  'Hotels',
  'Schools',
  'Beauty salons',
  'Clothing stores',
  'Car dealerships',
  'Travel agencies',
  'Construction companies',
];

const COUNTRIES = ['Pakistan', 'United Arab Emirates', 'United Kingdom', 'United States', 'Canada', 'Australia', 'India', 'Saudi Arabia'];

const emptyForm = {
  country: '',
  city: '',
  category: '',
  businessName: '',
  websiteStatus: 'Any',
  minOpportunity: 0,
  limit: 20,
};

const pickFields = (r) => ({
  businessName: r.businessName,
  phone: r.phone || '',
  email: r.email || '',
  website: r.website || '',
  address: r.address || '',
  city: r.city || '',
  country: r.country || '',
  category: r.category || '',
  source: r.source || '',
  sourceUrl: r.sourceUrl || '',
  sourceProvider: r.sourceProvider || '',
  collectedAt: r.collectedAt,
  websiteStatus: r.websiteStatus,
  opportunityScore: r.opportunityScore,
  scoreReasons: r.scoreReasons || [],
});

const FindBusinesses = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(emptyForm);
  const [results, setResults] = useState([]);
  const [meta, setMeta] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState([]);
  const [savedKeys, setSavedKeys] = useState([]);
  const [savedLeads, setSavedLeads] = useState({});
  const [savingKey, setSavingKey] = useState('');
  const [savingBulk, setSavingBulk] = useState(false);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Any');
  const [sort, setSort] = useState('score');
  const [page, setPage] = useState(1);
  const perPage = 10;

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const runSearch = async (e) => {
    e.preventDefault();
    setSearching(true);
    setError('');
    try {
      const { data } = await api.post('/search', form);
      setResults(data.results || []);
      setMeta(data);
      setSelected([]);
      setSavedKeys([]);
      setSavedLeads({});
      setPage(1);
      if ((data.results || []).length === 0) {
        toast.info('No businesses matched those filters.');
      } else {
        toast.success(`Found ${data.results.length} business result(s).`);
      }
    } catch (err) {
      setResults([]);
      setMeta(null);
      setError(getErrorMessage(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSearching(false);
    }
  };

  const filtered = useMemo(() => {
    let list = [...results];
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((r) =>
        [r.businessName, r.category, r.city, r.country, r.address, r.website]
          .filter(Boolean)
          .some((v) => v.toLowerCase().includes(q))
      );
    }
    if (statusFilter !== 'Any') list = list.filter((r) => r.websiteStatus === statusFilter);
    if (sort === 'score') list.sort((a, b) => (b.opportunityScore || 0) - (a.opportunityScore || 0));
    if (sort === 'name') list.sort((a, b) => a.businessName.localeCompare(b.businessName));
    if (sort === 'status') list.sort((a, b) => a.websiteStatus.localeCompare(b.websiteStatus));
    return list;
  }, [results, query, statusFilter, sort]);

  const pages = Math.max(Math.ceil(filtered.length / perPage), 1);
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);

  const toggle = (key) =>
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  const toggleAll = () =>
    setSelected((prev) =>
      prev.length === visible.length ? [] : visible.map((r) => r.externalId)
    );

  const saveOne = async (record, then) => {
    setSavingKey(record.externalId);
    try {
      const { data } = await api.post('/leads', pickFields(record));
      setSavedKeys((prev) => [...new Set([...prev, record.externalId])]);
      setSavedLeads((prev) => ({ ...prev, [record.externalId]: data.lead }));
      toast.success(data.duplicate ? 'This lead was already saved.' : `Saved ${record.businessName}.`);
      if (then === 'analyze' && data.lead?._id) {
        navigate(`/analyzer?leadId=${data.lead._id}`);
      }
      if (then === 'outreach' && data.lead?._id) {
        navigate(`/outreach?leadId=${data.lead._id}`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingKey('');
    }
  };

  const saveSelected = async () => {
    const chosen = results.filter((r) => selected.includes(r.externalId));
    if (!chosen.length) return;
    setSavingBulk(true);
    try {
      const { data } = await api.post('/leads/bulk', { leads: chosen.map(pickFields) });
      setSavedKeys((prev) => [...new Set([...prev, ...selected])]);
      toast.success(`${data.savedCount} lead(s) saved${data.skipped ? `, ${data.skipped} skipped as duplicates` : ''}.`);
      setSelected([]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingBulk(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Find businesses"
        subtitle="Search by location and category through configured, permitted providers. Every result records its source."
      />

      <SectionCard title="Search criteria" description="Narrow results to businesses worth pursuing">
        <form onSubmit={runSearch} className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Country">
            <input
              name="country"
              list="country-list"
              value={form.country}
              onChange={onChange}
              className="input"
              placeholder="e.g. Pakistan"
            />
            <datalist id="country-list">
              {COUNTRIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="City">
            <input
              name="city"
              value={form.city}
              onChange={onChange}
              className="input"
              placeholder="e.g. Karachi"
            />
          </Field>
          <Field label="Category">
            <div className="relative">
              <input
                name="category"
                list="category-list"
                value={form.category}
                onChange={onChange}
                className="input pr-8"
                placeholder="e.g. Restaurants"
              />
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500"
              />
            </div>
            <datalist id="category-list">
              {CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Business name">
            <input
              name="businessName"
              value={form.businessName}
              onChange={onChange}
              className="input"
              placeholder="Optional exact name"
            />
          </Field>
          <Field label="Website status">
            <select name="websiteStatus" value={form.websiteStatus} onChange={onChange} className="input">
              <option>Any</option>
              <option>No website</option>
              <option>Has website</option>
            </select>
          </Field>
          <Field label="Lead opportunity">
            <select
              name="minOpportunity"
              value={form.minOpportunity}
              onChange={onChange}
              className="input"
            >
              <option value={0}>Any score</option>
              <option value={50}>Medium and above (50+)</option>
              <option value={80}>High only (80+)</option>
            </select>
          </Field>
          <Field label="Maximum results">
            <select name="limit" value={form.limit} onChange={onChange} className="input">
              {[10, 20, 30, 50].map((n) => (
                <option key={n} value={n}>
                  {n} results
                </option>
              ))}
            </select>
          </Field>
          <div className="flex items-end">
            <button type="submit" className="btn-primary w-full" disabled={searching}>
              {searching ? <Spinner size={15} /> : <Search size={15} />}
              {searching ? 'Searching…' : 'Search businesses'}
            </button>
          </div>
        </form>
      </SectionCard>

      {error && (
        <div className="mt-4">
          <Alert tone="danger">
            <span className="flex items-start gap-2">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </span>
          </Alert>
        </div>
      )}

      {meta?.warnings?.map((warning, idx) => (
        <div key={idx} className="mt-3">
          <Alert tone={meta.provider === 'demo' ? 'warning' : 'info'}>{warning}</Alert>
        </div>
      ))}

      {meta && (
        <SectionCard
          className="mt-4"
          title="Search results"
          description={`${meta.count} result(s) · provider: ${meta.provider}${meta.attribution ? ` · ${meta.attribution}` : ''}`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {selected.length > 0 && (
                <button className="btn-secondary btn-sm" onClick={saveSelected} disabled={savingBulk}>
                  {savingBulk ? <Spinner size={13} /> : <Save size={13} />}
                  Save selected ({selected.length})
                </button>
              )}
              <Badge className="border-line bg-white/5 text-muted">
                Searched {dateShort(meta.searchedAt)}
              </Badge>
            </div>
          }
        >
          <div className="flex flex-col gap-2 border-b border-line px-4 py-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                className="input py-1.5 pl-9 text-xs"
                placeholder="Search within results…"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="input w-full py-1.5 text-xs sm:w-44"
            >
              <option value="Any">All website statuses</option>
              <option value="No website">No website</option>
              <option value="Has website">Has website</option>
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="input w-full py-1.5 text-xs sm:w-44"
            >
              <option value="score">Sort: opportunity</option>
              <option value="name">Sort: name</option>
              <option value="status">Sort: website status</option>
            </select>
          </div>

          {searching ? (
            <TableSkeleton rows={6} cols={7} />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No matching results"
              message="Try a broader location, another category, or clear the in-result filters."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th className="w-10">
                      <input
                        type="checkbox"
                        aria-label="Select all visible results"
                        checked={visible.length > 0 && selected.length === visible.length}
                        onChange={toggleAll}
                        className="h-3.5 w-3.5 accent-[#8B5CF6]"
                      />
                    </th>
                    <th>Business</th>
                    <th>Contact</th>
                    <th>Website</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Score</th>
                    <th>Source</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((r) => {
                    const saved = savedKeys.includes(r.externalId);
                    const savedLead = savedLeads[r.externalId];
                    return (
                      <tr key={r.externalId}>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Select ${r.businessName}`}
                            checked={selected.includes(r.externalId)}
                            onChange={() => toggle(r.externalId)}
                            className="h-3.5 w-3.5 accent-[#8B5CF6]"
                          />
                        </td>
                        <td>
                          <p className="font-medium text-gray-100">{r.businessName}</p>
                          <p className="text-[11px] text-muted">{r.category || 'Uncategorised'}</p>
                        </td>
                        <td className="text-xs">
                          <p className="font-mono text-gray-300">{r.phone || '—'}</p>
                          <p className="text-[11px] text-muted">{r.email || 'No email listed'}</p>
                        </td>
                        <td className="max-w-[180px]">
                          {r.website ? (
                            <a
                              href={r.website}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex items-center gap-1 truncate text-xs text-accent2 hover:underline"
                            >
                              {r.website.replace(/^https?:\/\/(www\.)?/, '').slice(0, 26)}
                              <ExternalLink size={11} />
                            </a>
                          ) : (
                            <span className="text-xs text-muted">—</span>
                          )}
                        </td>
                        <td className="max-w-[200px] text-xs">
                          <p className="truncate">{[r.city, r.country].filter(Boolean).join(', ') || '—'}</p>
                          <p className="truncate text-[11px] text-muted">{r.address || ''}</p>
                        </td>
                        <td>
                          <Badge className={websiteTone(r.websiteStatus)}>{r.websiteStatus}</Badge>
                        </td>
                        <td>
                          <Badge className={`font-mono ${scoreTone(r.opportunityScore)}`}>
                            {r.opportunityScore ?? '—'}
                          </Badge>
                        </td>
                        <td className="text-[11px] text-muted">
                          <span className="line-clamp-2">{r.source}</span>
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-1">
                            {saved ? (
                              <Badge className="border-success/30 bg-success/10 text-success">
                                <Check size={11} /> Saved
                              </Badge>
                            ) : (
                              <button
                                className="btn-secondary btn-sm"
                                onClick={() => saveOne(r)}
                                disabled={savingKey === r.externalId}
                              >
                                {savingKey === r.externalId ? <Spinner size={12} /> : <Save size={12} />}
                                Save
                              </button>
                            )}
                            {r.website && (
                              <button
                                className="btn-ghost btn-sm"
                                title={savedLead ? 'Analyze website' : 'Save the lead first'}
                                disabled={!savedLead}
                                onClick={() => navigate(`/analyzer?leadId=${savedLead._id}`)}
                              >
                                <Gauge size={13} />
                              </button>
                            )}
                            {savedLead && (
                              <button
                                className="btn-ghost btn-sm"
                                title="Generate outreach"
                                onClick={() => navigate(`/outreach?leadId=${savedLead._id}`)}
                              >
                                <Sparkles size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-col gap-2 border-t border-line px-4 py-3 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
            <span>
              Showing <span className="font-mono text-gray-300">{visible.length}</span> of{' '}
              <span className="font-mono text-gray-300">{filtered.length}</span> filtered result(s)
            </span>
            <div className="flex gap-2">
              <button
                className="btn-secondary btn-sm"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
              >
                Previous
              </button>
              <span className="flex items-center px-1 font-mono">
                {currentPage}/{pages}
              </span>
              <button
                className="btn-secondary btn-sm"
                disabled={currentPage >= pages}
                onClick={() => setPage(currentPage + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </SectionCard>
      )}

      {!meta && !searching && !error && (
        <div className="mt-4">
          <Alert tone="info">
            Tip: choose a city and category, then set website status to “No website” to surface the
            strongest website-service opportunities. Results depend on your configured provider.
          </Alert>
        </div>
      )}
    </div>
  );
};

export default FindBusinesses;
