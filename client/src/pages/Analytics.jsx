import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Building2, Gauge, TrendingUp, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { CHART_COLORS, ChartTooltip, chartAxisProps } from '../components/charts.jsx';
import {
  EmptyState,
  PageHeader,
  SectionCard,
  StatCard,
} from '../components/ui.jsx';

const Analytics = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard/stats')
      .then(({ data: res }) => active && setData(res))
      .catch((err) => active && toast.error(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = data?.stats || {
    totalLeads: 0,
    contacted: 0,
    interested: 0,
    converted: 0,
  };
  const charts = data?.charts || {
    leadsOverTime: [],
    statusDistribution: [],
    categoryDistribution: [],
    opportunityDistribution: [],
  };
  const total = stats.totalLeads || 0;
  const pct = (value) => (total ? Math.round((value / total) * 100) : 0);

  const hasLeads = total > 0;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Analytics"
        subtitle="Aggregated from your own records only. No placeholder numbers, no invented trends."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card p-4">
              <div className="skeleton h-3 w-20" />
              <div className="skeleton mt-4 h-7 w-14" />
            </div>
          ))
        ) : (
          <>
            <StatCard label="Total leads" value={stats.totalLeads} icon={Users} />
            <StatCard
              label="Contacted rate"
              value={`${pct(stats.contacted)}%`}
              icon={TrendingUp}
              accent="text-accent2"
              hint={`${stats.contacted} contacted`}
            />
            <StatCard
              label="Interested rate"
              value={`${pct(stats.interested)}%`}
              icon={Gauge}
              accent="text-warning"
              hint={`${stats.interested} interested`}
            />
            <StatCard
              label="Converted rate"
              value={`${pct(stats.converted)}%`}
              icon={BarChart3}
              accent="text-success"
              hint={`${stats.converted} converted`}
            />
          </>
        )}
      </div>

      <SectionCard className="mt-4" title="Leads collected over time" description="Last 30 days">
        <div className="h-72 p-3">
          {loading ? (
            <div className="skeleton h-full w-full" />
          ) : !hasLeads ? (
            <EmptyState icon={Users} title="No lead data" message="Save leads to build this chart." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.leadsOverTime}>
                <defs>
                  <linearGradient id="analyticsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06B6D4" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#06B6D4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                <XAxis dataKey="date" {...chartAxisProps} tickFormatter={(d) => d.slice(5)} minTickGap={24} />
                <YAxis allowDecimals={false} {...chartAxisProps} width={30} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Leads"
                  stroke="#06B6D4"
                  strokeWidth={2}
                  fill="url(#analyticsFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </SectionCard>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SectionCard title="Pipeline status distribution" description="Across all saved leads">
          <div className="h-72 p-3">
            {loading ? (
              <div className="skeleton h-full w-full" />
            ) : (charts.statusDistribution?.length || 0) === 0 ? (
              <EmptyState icon={Users} title="No status data" message="Update lead statuses to see this." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.statusDistribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={88}
                    paddingAngle={2}
                    label={({ name, value }) => `${name}: ${value}`}
                    labelLine={false}
                  >
                    {charts.statusDistribution.map((entry, index) => (
                      <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                  <Legend
                    wrapperStyle={{ fontSize: 11, color: '#9CA3AF' }}
                    iconType="circle"
                    iconSize={8}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Website opportunity bands" description="Explainable opportunity score groups">
          <div className="h-72 p-3">
            {loading ? (
              <div className="skeleton h-full w-full" />
            ) : (charts.opportunityDistribution || []).every((o) => o.value === 0) ? (
              <EmptyState icon={Gauge} title="No scored leads" message="Score leads to see this breakdown." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.opportunityDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                  <XAxis dataKey="name" {...chartAxisProps} tick={{ fill: '#9CA3AF', fontSize: 11 }} />
                  <YAxis allowDecimals={false} {...chartAxisProps} width={30} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                  <Bar dataKey="value" name="Leads" radius={[4, 4, 0, 0]}>
                    {charts.opportunityDistribution.map((entry, index) => (
                      <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SectionCard title="Business categories" description="Top categories in your lead database">
          <div className="h-72 p-3">
            {loading ? (
              <div className="skeleton h-full w-full" />
            ) : (charts.categoryDistribution?.length || 0) === 0 ? (
              <EmptyState icon={Building2} title="No category data" message="Save categorised leads." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.categoryDistribution} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} {...chartAxisProps} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    {...chartAxisProps}
                    tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                  <Bar dataKey="value" name="Leads" radius={[0, 4, 4, 0]}>
                    {charts.categoryDistribution.map((entry, index) => (
                      <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Pipeline breakdown" description="Counts and share of your saved leads">
          <div className="p-4">
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="skeleton h-7 w-full" />
                ))}
              </div>
            ) : !hasLeads ? (
              <EmptyState icon={BarChart3} title="No leads yet" message="Your pipeline breakdown will appear here." />
            ) : (
              <>
                <ul className="space-y-2.5">
                  {(charts.statusDistribution || []).map((s) => (
                    <li key={s.name}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="text-gray-300">{s.name}</span>
                        <span className="font-mono text-muted">
                          {s.value} · {pct(s.value)}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${pct(s.value)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 border-t border-line pt-3 text-xs text-muted">
                  Need more data?{' '}
                  <Link to="/find" className="link">
                    Find businesses
                  </Link>{' '}
                  or{' '}
                  <Link to="/leads" className="link">
                    manage your leads
                  </Link>
                  .
                </div>
              </>
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  );
};

export default Analytics;
