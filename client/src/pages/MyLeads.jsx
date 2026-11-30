import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Download,
  Eye,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import api, { downloadExport, getErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import {
  Badge,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Pagination,
  SectionCard,
  Spinner,
  TableSkeleton,
} from '../components/ui.jsx';
import { LEAD_STATUSES } from '../utils/constants.js';
import { dateShort, scoreTone, statusTone, websiteTone } from '../utils/format.js';

const initialForm = {
  businessName: '',
  category: '',
  city: '',
  country: '',
  phone: '',
  email: '',
  website: '',
  address: '',
  websiteStatus: 'Unknown',
  notes: '',
};

const MyLeads = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState([]);
  const [busyId, setBusyId] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [includeGoogleExport, setIncludeGoogleExport] = useState(false);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [debounced, setDebounced] = useState(search);
  const [status, setStatus] = useState('Any');
  const [websiteStatus, setWebsiteStatus] = useState('Any');
  const [minOpportunity, setMinOpportunity] = useState('0');
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(search), 350);
    return () => clearTimeout(id);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 10,
        sort,
        ...(debounced ? { search: debounced } : {}),
        ...(status !== 'Any' ? { status } : {}),
        ...(websiteStatus !== 'Any' ? { websiteStatus } : {}),
        ...(minOpportunity !== '0' ? { minOpportunity } : {}),
      };
      const { data } = await api.get('/leads', { params });
      setLeads(data.leads || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
      setSelected([]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, sort, debounced, status, websiteStatus, minOpportunity]);

  useEffect(() => {
    load();
  }, [load]);

  const resetPage = (fn) => {
    fn();
    setPage(1);
  };

  const changeStatus = async (lead, newStatus) => {
    setBusyId(lead._id);
    try {
      const { data } = await api.patch(`/leads/${lead._id}`, { leadStatus: newStatus });
      setLeads((prev) => prev.map((l) => (l._id === lead._id ? data.lead : l)));
      toast.success(`Status updated to ${newStatus}.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  const removeLead = async (lead) => {
    if (!window.confirm(`Delete ${lead.businessName}? This also removes its audits and outreach.`)) return;
    setBusyId(lead._id);
    try {
      await api.delete(`/leads/${lead._id}`);
      toast.success('Lead deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  const bulkDelete = async () => {
    if (!selected.length) return;
    if (!window.confirm(`Delete ${selected.length} selected lead(s)?`)) return;
    setBulkBusy(true);
    try {
      await api.patch('/leads/bulk-delete', { ids: selected });
      toast.success('Selected leads deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBulkBusy(false);
    }
  };

  const selectedGoogleCount = leads.filter(
    (lead) => selected.includes(lead._id) && lead.sourceProvider === 'google_places'
  ).length;

  const exportSelected = async () => {
    if (!selected.length) return;
    if (selectedGoogleCount > 0 && !includeGoogleExport) {
      toast.error(
        `${selectedGoogleCount} selected lead(s) are Google-sourced. Tick "Include Google" to export them.`
      );
      return;
    }
    setExporting(true);
    try {
      const result = await downloadExport('csv', {
        ids: selected.join(','),
        includeGoogle: String(includeGoogleExport),
      });
      toast.success(
        result.excluded
          ? `Selected leads exported. ${result.excluded} Google-sourced lead(s) skipped.`
          : 'Selected leads exported to CSV.'
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const createLead = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const { data } = await api.post('/leads', form);
      toast.success(data.duplicate ? 'Lead already existed.' : 'Lead added.');
      setModalOpen(false);
      setForm(initialForm);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const toggle = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleAll = () =>
    setSelected((prev) => (prev.length === leads.length ? [] : leads.map((l) => l._id)));

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="My leads"
        subtitle="Your private CRM. Each record is isolated to your account and keeps its source provenance."
        actions={
          <>
            <button className="btn-secondary" onClick={() => setModalOpen(true)}>
              <Plus size={15} /> Add lead
            </button>
            <button className="btn-secondary" onClick={load} disabled={loading}>
              {loading ? <Spinner size={15} /> : <RefreshCw size={15} />} Refresh
            </button>
          </>
        }
      />

      <SectionCard>
        <div className="flex flex-col gap-2 border-b border-line p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              value={search}
              onChange={(e) => resetPage(() => setSearch(e.target.value))}
              className="input py-1.5 pl-9 text-xs"
              placeholder="Search leads by name, contact, city or category…"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={status}
              onChange={(e) => resetPage(() => setStatus(e.target.value))}
              className="input w-auto py-1.5 text-xs"
            >
              <option value="Any">All statuses</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={websiteStatus}
              onChange={(e) => resetPage(() => setWebsiteStatus(e.target.value))}
              className="input w-auto py-1.5 text-xs"
            >
              <option value="Any">Any website</option>
              <option value="No website">No website</option>
              <option value="Has website">Has website</option>
              <option value="Unknown">Unknown</option>
            </select>
            <select
              value={minOpportunity}
              onChange={(e) => resetPage(() => setMinOpportunity(e.target.value))}
              className="input w-auto py-1.5 text-xs"
            >
              <option value="0">Any score</option>
              <option value="50">50+ opportunity</option>
              <option value="80">80+ opportunity</option>
            </select>
            <select
              value={sort}
              onChange={(e) => resetPage(() => setSort(e.target.value))}
              className="input w-auto py-1.5 text-xs"
            >
              <option value="recent">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="score">Highest score</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>

        {selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-accent/5 px-4 py-2.5 text-xs text-gray-300">
            <span>
              <span className="font-mono">{selected.length}</span> selected
            </span>
            <button className="btn-secondary btn-sm" onClick={exportSelected} disabled={exporting}>
              {exporting ? <Spinner size={12} /> : <Download size={12} />} Export CSV
            </button>
            <button className="btn-danger btn-sm" onClick={bulkDelete} disabled={bulkBusy}>
              {bulkBusy ? <Spinner size={12} /> : <Trash2 size={12} />} Delete
            </button>
            {selectedGoogleCount > 0 && (
              <label className="ml-auto flex items-center gap-1.5 text-[11px] text-muted">
                <input
                  type="checkbox"
                  checked={includeGoogleExport}
                  onChange={(e) => setIncludeGoogleExport(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#8B5CF6]"
                />
                Include Google records ({selectedGoogleCount})
              </label>
            )}
          </div>
        )}

        {loading ? (
          <TableSkeleton rows={8} cols={7} />
        ) : leads.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No leads found"
            message={
              search || status !== 'Any' || websiteStatus !== 'Any'
                ? 'No leads match the current filters.'
                : 'Save businesses from the finder or add a lead manually to get started.'
            }
            action={
              <button className="btn-primary btn-sm" onClick={() => navigate('/find')}>
                Find businesses
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all leads"
                      checked={selected.length === leads.length && leads.length > 0}
                      onChange={toggleAll}
                      className="h-3.5 w-3.5 accent-[#8B5CF6]"
                    />
                  </th>
                  <th>Business</th>
                  <th>Contact</th>
                  <th>Website</th>
                  <th>Location</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Saved</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr
                    key={lead._id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/leads/${lead._id}`)}
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${lead.businessName}`}
                        checked={selected.includes(lead._id)}
                        onChange={() => toggle(lead._id)}
                        className="h-3.5 w-3.5 accent-[#8B5CF6]"
                      />
                    </td>
                    <td>
                      <p className="font-medium text-gray-100">{lead.businessName}</p>
                      <p className="text-[11px] text-muted">{lead.category || 'Uncategorised'}</p>
                    </td>
                    <td className="text-xs">
                      <p className="font-mono text-gray-300">{lead.phone || '—'}</p>
                      <p className="text-[11px] text-muted">{lead.email || 'No email'}</p>
                    </td>
                    <td>
                      <Badge className={websiteTone(lead.websiteStatus)}>{lead.websiteStatus}</Badge>
                      <p className="mt-1 max-w-[150px] truncate text-[11px] text-muted">
                        {lead.website || 'No URL'}
                      </p>
                    </td>
                    <td className="text-xs">{[lead.city, lead.country].filter(Boolean).join(', ') || '—'}</td>
                    <td>
                      <Badge className={`font-mono ${scoreTone(lead.opportunityScore)}`}>
                        {lead.opportunityScore ?? '—'}
                      </Badge>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <select
                        value={lead.leadStatus}
                        onChange={(e) => changeStatus(lead, e.target.value)}
                        disabled={busyId === lead._id}
                        className={`rounded-md border px-2 py-1 text-xs outline-none ${statusTone(
                          lead.leadStatus
                        )}`}
                      >
                        {LEAD_STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-panel text-gray-200">
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap text-[11px] text-muted">
                      {dateShort(lead.createdAt)}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          className="btn-ghost btn-sm"
                          title="View lead"
                          onClick={() => navigate(`/leads/${lead._id}`)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          className="btn-ghost btn-sm text-danger hover:bg-danger/10"
                          title="Delete lead"
                          onClick={() => removeLead(lead)}
                          disabled={busyId === lead._id}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={pagination.page}
          pages={pagination.pages}
          total={pagination.total}
          onChange={setPage}
        />
      </SectionCard>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add a lead manually"
        description="Use this for businesses you sourced yourself. The source is recorded as manual."
        width="max-w-2xl"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={createLead} disabled={creating}>
              {creating ? <Spinner size={15} /> : <Plus size={15} />} Save lead
            </button>
          </>
        }
      >
        <form onSubmit={createLead} className="grid gap-3 sm:grid-cols-2">
          <Field label="Business name">
            <input
              required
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
              type="email"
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
          <div className="sm:col-span-2">
            <Field label="Notes">
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                className="input resize-none"
              />
            </Field>
          </div>
          <button type="submit" className="hidden" aria-hidden="true" />
        </form>
      </Modal>
    </div>
  );
};

export default MyLeads;
