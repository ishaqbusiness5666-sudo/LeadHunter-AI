export const CHART_COLORS = ['#8B5CF6', '#06B6D4', '#22C55E', '#F59E0B', '#EF4444', '#60A5FA', '#A78BFA'];

export const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-panel px-3 py-2 text-xs shadow-xl">
      {label && <p className="mb-1 font-medium text-gray-200">{label}</p>}
      {payload.map((entry, idx) => (
        <p key={idx} className="flex items-center gap-2 text-muted">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color || CHART_COLORS[idx % CHART_COLORS.length] }}
          />
          <span>{entry.name}:</span>
          <span className="font-mono text-gray-200">{entry.value}</span>
        </p>
      ))}
    </div>
  );
};

export const chartAxisProps = {
  stroke: '#4B5563',
  fontSize: 11,
  tickLine: false,
  axisLine: false,
};

export default { CHART_COLORS, ChartTooltip, chartAxisProps };
