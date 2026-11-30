export const number = (value) => (value == null ? '—' : Number(value).toLocaleString());

export const dateShort = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const dateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const relativeTime = (value) => {
  if (!value) return '';
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return dateShort(value);
};

export const scoreTone = (score) => {
  if (score == null) return 'text-muted border-line bg-white/5';
  if (score >= 80) return 'text-success border-success/30 bg-success/10';
  if (score >= 50) return 'text-warning border-warning/30 bg-warning/10';
  return 'text-danger border-danger/30 bg-danger/10';
};

export const statusTone = (status) => {
  const map = {
    New: 'text-accent2 border-accent2/30 bg-accent2/10',
    Contacted: 'text-blue-300 border-blue-400/30 bg-blue-400/10',
    Interested: 'text-accent border-accent/30 bg-accent/10',
    'Follow-up': 'text-warning border-warning/30 bg-warning/10',
    Converted: 'text-success border-success/30 bg-success/10',
    'Not Interested': 'text-muted border-line bg-white/5',
  };
  return map[status] || 'text-muted border-line bg-white/5';
};

export const websiteTone = (status) => {
  if (status === 'No website') return 'text-warning border-warning/30 bg-warning/10';
  if (status === 'Has website') return 'text-success border-success/30 bg-success/10';
  return 'text-muted border-line bg-white/5';
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

export const truncate = (value, max = 40) => {
  if (!value) return '';
  return value.length > max ? `${value.slice(0, max)}…` : value;
};
