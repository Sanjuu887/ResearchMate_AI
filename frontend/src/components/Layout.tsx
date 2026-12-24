import React from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, ExternalLink, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Logo } from './Logo';
import type { HealthResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  health: HealthResponse | null;
  healthError: boolean;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/research', label: 'Research' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/about', label: 'About' },
];

export function Layout({ children, health, healthError }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const location = useLocation();

  React.useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const apiReady = Boolean(health?.gemini_configured && health?.tavily_configured);
  const statusLabel = healthError
    ? 'API Offline'
    : !health
      ? 'Connecting'
      : apiReady
        ? 'API Ready'
        : 'Keys Missing';

  const statusColor = healthError
    ? 'bg-rose-500'
    : !health
      ? 'bg-slate-400'
      : apiReady
        ? 'bg-tealaccent-400'
        : 'bg-brass-400';

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-700/35 bg-obsidian-950/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="rounded focus-visible:outline-tealaccent-400">
            <Logo size={32} />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-tealaccent-300 bg-tealaccent-500/10'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <div
              className="inline-flex items-center gap-2 rounded-full border border-slate-700/50 bg-obsidian-900/90 px-2.5 py-1 text-[11px] font-mono text-slate-300"
              title={
                health
                  ? `Model: ${health.gemini_model} · Gemini: ${health.gemini_configured ? 'configured' : 'missing'} · Tavily: ${health.tavily_configured ? 'configured' : 'missing'}`
                  : 'Checking backend health'
              }
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusColor}`} />
              <span>{statusLabel}</span>
            </div>

            {location.pathname !== '/research' && (
              <Link to="/research" className="rm-btn-primary py-2 text-xs">
                Start Research
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-md border border-slate-700/50 p-2 text-slate-200 hover:bg-slate-800/70 md:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              aria-label="Mobile navigation"
              className="overflow-hidden border-t border-slate-800 bg-obsidian-950/98 md:hidden"
            >
              <div className="space-y-1 px-4 py-3">
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `block rounded-md px-3 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'bg-tealaccent-500/12 text-tealaccent-300'
                          : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 mt-2">
                  <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-400">
                    <span className={`h-2 w-2 rounded-full ${statusColor}`} />
                    {statusLabel}
                  </div>
                  <Link to="/research" className="rm-btn-primary py-2 text-xs">
                    Start Research
                  </Link>
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-800/80 bg-obsidian-950/90">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-7 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <Logo size={22} />
            <span className="hidden text-slate-600 sm:inline">|</span>
            <span>Evidence-driven research workflows with cited sources.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/how-it-works" className="hover:text-tealaccent-300 transition-colors">
              Architecture
            </Link>
            <Link to="/about" className="hover:text-tealaccent-300 transition-colors">
              Limitations
            </Link>
            <a
              href="https://github.com/Sanjuu887/ResearchMate_AI"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-tealaccent-300 transition-colors"
            >
              GitHub
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
