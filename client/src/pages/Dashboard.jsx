import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  Download,
  Globe2,
  Gauge,
  MailCheck,
  Search,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { downloadExport, getErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { CHART_COLORS, ChartTooltip, chartAxisProps } from '../components/charts.jsx';
import {
  Badge,
  EmptyState,
  PageHeader,
  SectionCard,
  Spinner,
  StatCard,
  TableSkeleton,
} from '../components/ui.jsx';
import {
  dateShort,
  relativeTime,
  scoreTone,
  statusTone,
  websiteTone,
} from '../utils/format.js';

const Dashboard = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [recent, setRecent] = useState([]);
  const [activity, setActivity] = useState([]);
  const [searches, setSearches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [statsRes, recentRes, activityRes, searchRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/recent-leads'),
          api.get('/dashboard/activity'),
          api.get('/dashboard/searches'),
        ]);
        if (!active) return;
        setData(statsRes.data);
        setRecent(recentRes.data.leads || []);
        setActivity(activityRes.data.activity || []);
        setSearches(searchRes.data.searches || []);
      } catch (err) {
        if (active) toast.error(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const quickExport = async () => {
    setExporting(true);
    try {
      const result = await downloadExport('csv');
      toast.success(
        result.excluded
          ? `CSV downloaded. ${result.excluded} Google-sourced lead(s) skipped.`
          : 'CSV export downloaded.'
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const stats = data?.stats;
  const charts = data?.charts;

  const cards = stats
    ? [
        { label: 'Total leads', value: stats.totalLeads, icon: Users, accent: 'text-accent' },
        { label: 'New leads', value: stats.newLeads, icon: UserPlus, accent: 'text-accent2' },
        { label: 'Contacted', value: stats.contacted, icon: MailCheck, accent: 'text-blue-300' },
        { label: 'Interested', value: stats.interested, icon: CheckCircle2, accent: 'text-accent' },
        {
          label: 'High opportunity',
          value: stats.highOpportunity,
          icon: Sparkles,
          accent: 'text-success',
        },
        {
          label: 'No website',
          value: stats.noWebsite,
          icon: Globe2,
          accent: 'text-warning',
        },
        {
          label: 'Websites analyzed',
          value: stats.websitesAnalyzed,
          icon: Gauge,
          accent: 'text-accent2',
        },
      ]
    : [];

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Pipeline overview"
        subtitle="Real numbers from your saved leads, website audits and outreach activity."
        actions={
          <>
            <button className="btn-secondary" onClick={quickExport} disabled={exporting}>
              {exporting ? <Spinner size={15} /> : <Download size={15} />} Quick export
            </button>
            <button className="btn-primary" onClick={() => navigate('/find')}>
              <Search size={15} /> Find businesses
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {loading
          ? Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="card p-4">
                <div className="skeleton h-3 w-16" />
                <div className="skeleton mt-4 h-7 w-12" />
              </div>
            ))
          : cards.map((card) => <StatCard key={card.label} {...card} />)}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <SectionCard
          title="Leads collected over time"
          description="Last 30 days"
          className="xl:col-span-2"
        >
          <div className="h-64 p-3">
            {loading ? (
              <div className="skeleton h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts?.leadsOverTime || []}>
                  <defs>
                    <linearGradient id="leadFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                  <XAxis
                    dataKey="date"
                    {...chartAxisProps}
                    tickFormatter={(d) => d.slice(5)}
                    minTickGap={24}
                  />
                  <YAxis allowDecimals={false} {...chartAxisProps} width={28} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Leads"
                    stroke="#8B5CF6"
                    strokeWidth={2}
                    fill="url(#leadFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Lead status" description="Distribution across pipeline stages">
          <div className="h-64 p-3">
            {loading ? (
              <div className="skeleton h-full w-full" />
            ) : (charts?.statusDistribution?.length || 0) === 0 ? (
              <EmptyState
                icon={Users}
                title="No leads yet"
                message="Save leads from the business finder to see pipeline distribution."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.statusDistribution} layout="vertical" margin={{ left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} {...chartAxisProps} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={86}
                    {...chartAxisProps}
                    tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                  <Bar dataKey="value" name="Leads" radius={[0, 4, 4, 0]}>
                    {(charts.statusDistribution || []).map((entry, index) => (
                      <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Recent leads"
          actions={
            <Link to="/leads" className="inline-flex items-center gap-1 text-xs text-accent2">
              View all <ArrowRight size={13} />
            </Link>
          }
        >
          {loading ? (
            <TableSkeleton rows={5} cols={5} />
          ) : recent.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No saved leads"
              message="Search for businesses and save the ones worth pursuing."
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
                    <th>Business</th>
                    <th>Category</th>
                    <th>Website</th>
                    <th>Score</th>
                    <th>Status</th>
                    <th>Saved</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((lead) => (
                    <tr
                      key={lead._id}
                      onClick={() => navigate(`/leads/${lead._id}`)}
                      className="cursor-pointer"
                    >
                      <td>
                        <p className="font-medium text-gray-100">{lead.businessName}</p>
                        <p className="text-[11px] text-muted">{lead.city || lead.country || '—'}</p>
                      </td>
                      <td className="text-xs">{lead.category || '—'}</td>
                      <td>
                        <Badge className={websiteTone(lead.websiteStatus)}>
                          {lead.websiteStatus}
                        </Badge>
                      </td>
                      <td>
                        <Badge className={`font-mono ${scoreTone(lead.opportunityScore)}`}>
                          {lead.opportunityScore ?? '—'}
                        </Badge>
                      </td>
                      <td>
                        <Badge className={statusTone(lead.leadStatus)}>{lead.leadStatus}</Badge>
                      </td>
                      <td className="whitespace-nowrap text-xs text-muted">
                        {dateShort(lead.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Recent activity" description="Latest workspace events">
            {loading ? (
              <TableSkeleton rows={4} cols={1} />
            ) : activity.length === 0 ? (
              <EmptyState icon={Activity} title="No activity" message="Your actions appear here." />
            ) : (
              <ul className="divide-y divide-line/70">
                {activity.slice(0, 6).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 px-4 py-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent2" />
                    <div className="min-w-0">
                      <p className="truncate text-xs text-gray-200">{item.title}</p>
                      <p className="truncate text-[11px] text-muted">
                        {item.detail} · {relativeTime(item.at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="Recent searches" description="Latest discovery queries">
            {loading ? (
              <TableSkeleton rows={3} cols={1} />
            ) : searches.length === 0 ? (
              <EmptyState icon={Search} title="No searches yet" message="Try the business finder." />
            ) : (
              <ul className="divide-y divide-line/70">
                {searches.slice(0, 5).map((s) => (
                  <li key={s._id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs text-gray-200">
                        {s.category || 'All categories'}
                        {s.location ? ` · ${s.location}` : ''}
                      </p>
                      <p className="truncate text-[11px] text-muted">
                        {s.provider} · {relativeTime(s.createdAt)}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-muted">{s.resultCount}</span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <SectionCard title="Business categories" description="Where your saved leads cluster">
          <div className="h-60 p-3">
            {loading ? (
              <div className="skeleton h-full w-full" />
            ) : (charts?.categoryDistribution?.length || 0) === 0 ? (
              <EmptyState icon={Building2} title="No categories yet" message="Save leads to populate this chart." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.categoryDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                  <XAxis dataKey="name" {...chartAxisProps} tick={{ fill: '#9CA3AF', fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={50} />
                  <YAxis allowDecimals={false} {...chartAxisProps} width={28} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                  <Bar dataKey="value" name="Leads" radius={[4, 4, 0, 0]}>
                    {(charts.categoryDistribution || []).map((entry, index) => (
                      <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Website opportunity" description="Lead opportunity score bands">
          <div className="h-60 p-3">
            {loading ? (
              <div className="skeleton h-full w-full" />
            ) : (charts?.opportunityDistribution || []).every((o) => o.value === 0) ? (
              <EmptyState icon={Gauge} title="No scored leads" message="Analyze or score leads to populate this." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={(charts?.opportunityDistribution || []).filter((o) => o.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {(charts?.opportunityDistribution || [])
                      .filter((o) => o.value > 0)
                      .map((entry, index) => (
                        <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  );
};

export default Dashboard;
