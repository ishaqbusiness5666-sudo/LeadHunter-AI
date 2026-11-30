import { Link } from 'react-router-dom';
import { Crosshair } from 'lucide-react';

const NotFound = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-center">
    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-accent/30 bg-accent/10 text-accent">
      <Crosshair size={22} />
    </div>
    <p className="mt-6 font-mono text-sm text-muted">404</p>
    <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">Page not found</h1>
    <p className="mt-2 max-w-sm text-sm text-muted">
      The page you are looking for does not exist or may have moved.
    </p>
    <Link to="/" className="btn-primary mt-6">
      Back to overview
    </Link>
  </div>
);

export default NotFound;
