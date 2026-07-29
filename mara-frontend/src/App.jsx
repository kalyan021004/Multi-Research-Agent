import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { useResearchHistory } from './hooks/useResearchHistory'
import Layout from './components/Layout'
import ErrorBoundary from './components/ErrorBoundary'
import ToastViewport from './components/Toast'
import Home from './pages/Home'
import Research from './pages/Research'
import Trace from './pages/Trace'
import NotFound from './pages/NotFound'

/** Restores scroll position on navigation. */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' })
  }, [pathname])
  return null
}

export function App() {
  const { runs } = useResearchHistory()
  const location = useLocation()

  const hasActiveRun = runs.some((run) => run.status === 'running' || run.status === 'queued')

  return (
    <>
      <ScrollToTop />
      <Layout activeRun={hasActiveRun}>
        <ErrorBoundary key={location.pathname}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/research" element={<Research />} />
            <Route path="/research/:runId" element={<Research />} />
            <Route path="/trace/:runId" element={<Trace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ErrorBoundary>
      </Layout>
      <ToastViewport />
    </>
  )
}

export default App
