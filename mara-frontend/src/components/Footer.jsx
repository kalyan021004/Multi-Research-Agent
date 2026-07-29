import { Link } from 'react-router-dom'
import { AGENTS } from '../services/normalize'
import { LogoMark } from './Logo'

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-900/5 dark:border-white/5">
      <div className="mx-auto max-w-[1600px] px-5 py-10 sm:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <div className="flex items-center gap-2.5">
              <LogoMark size={28} />
              <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Research<span className="text-gradient">Relay</span>
              </span>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
              Four agents pass a question down the line and hand back a cited
              report. Every step is visible while it happens.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-10 gap-y-6 sm:grid-cols-3">
            <div>
              <p className="eyebrow mb-3">Pipeline</p>
              <ul className="space-y-2">
                {AGENTS.map((agent) => (
                  <li key={agent.key} className="flex items-center gap-2 text-[13px] text-slate-500 dark:text-slate-400">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: agent.color }}
                      aria-hidden="true"
                    />
                    {agent.label}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="eyebrow mb-3">Pages</p>
              <ul className="space-y-2 text-[13px]">
                <li>
                  <Link to="/" className="text-slate-500 transition-colors hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/research" className="text-slate-500 transition-colors hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300">
                    Research
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <p className="eyebrow mb-3">Endpoints</p>
              <ul className="space-y-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                <li>POST /research</li>
                <li>GET /research/:id</li>
                <li>GET /research/:id/trace</li>
                <li>GET /research/:id/stream</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-2 border-t border-slate-900/5 pt-6 text-[12px] text-slate-400 sm:flex-row sm:items-center sm:justify-between dark:border-white/5">
          <p>Multi-Agent Research Assistant</p>
          <p className="font-mono">React · Vite · FastAPI</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
