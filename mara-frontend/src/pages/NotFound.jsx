import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Compass, Home } from 'lucide-react'
import { LogoMark } from '../components/Logo'
import GlassCard from '../components/GlassCard'

export function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-5 py-16">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <GlassCard strong className="p-9 text-center">
          <span className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-gradient-soft">
            <LogoMark size={40} />
          </span>

          <p className="eyebrow mb-3">Error 404</p>
          <h1 className="font-display text-2xl font-bold">Nothing lives at this address</h1>
          <p className="mt-3 text-[14.5px] leading-relaxed text-slate-500 dark:text-slate-400">
            The page you asked for is not part of this app. Start a run, or head
            back to the beginning.
          </p>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-glow-sm transition-transform hover:scale-[1.02]"
            >
              <Home className="h-4 w-4" />
              Go home
            </Link>
            <Link to="/research" className="btn-outline justify-center">
              <Compass className="h-4 w-4" />
              Start research
            </Link>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  )
}

export default NotFound
