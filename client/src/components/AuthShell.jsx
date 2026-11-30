import { Crosshair, Download, Gauge, Search, Sparkles } from 'lucide-react';

const FEATURES = [
  { icon: Search, title: 'Discover', text: 'Find businesses by city and category with provider provenance.' },
  { icon: Gauge, title: 'Analyze', text: 'Audit websites for performance, SEO and mobile experience.' },
  { icon: Sparkles, title: 'Score & write', text: 'Explainable opportunity scores and human-sounding outreach.' },
  { icon: Download, title: 'Export', text: 'CSV, Excel and JSON exports limited to permitted fields.' },
];

const AuthShell = ({ children }) => (
  <div className="min-h-screen bg-ink lg:grid lg:grid-cols-[1.05fr_1fr]">
    <aside className="relative hidden overflow-hidden border-r border-line bg-sidebar lg:flex lg:flex-col lg:justify-between lg:p-10">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #1F2937 1px, transparent 1px), linear-gradient(to bottom, #1F2937 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse at 30% 20%, black, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 30% 20%, black, transparent 75%)',
        }}
      />
      <div className="relative">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 text-accent">
            <Crosshair size={20} />
          </div>
          <div>
            <p className="font-semibold tracking-tight text-white">LeadHunter AI</p>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent2">
              Lead intelligence
            </p>
          </div>
        </div>

        <h2 className="mt-12 max-w-md text-3xl font-semibold leading-tight tracking-tight text-white">
          Find the businesses that actually need a better website.
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
          A focused workspace for freelancers and agencies: discover local businesses, audit their
          online presence, score real opportunities and write outreach grounded in evidence.
        </p>

        <div className="mt-10 grid max-w-md grid-cols-1 gap-3 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-lg border border-line bg-surface/80 p-3.5">
              <Icon size={16} className="text-accent" />
              <p className="mt-2 text-xs font-semibold text-gray-200">{title}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="relative flex items-center gap-2 text-[11px] text-muted">
        <span className="h-1.5 w-1.5 rounded-full bg-success" />
        Respects provider terms · No scraping · Server-side API keys
      </div>
    </aside>

    <main className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-8">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 text-accent">
            <Crosshair size={18} />
          </div>
          <p className="font-semibold text-white">LeadHunter AI</p>
        </div>
        {children}
      </div>
    </main>
  </div>
);

export default AuthShell;
