import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import AuroraBackground from './AuroraBackground'
import Footer from './Footer'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

/** App chrome: background field, navbar, run rail, content, footer. */
export function Layout({ children, activeRun = false }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  // Lock body scroll behind the drawer.
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [sidebarOpen])

  return (
    <div className="flex min-h-screen flex-col">
      <AuroraBackground />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <Navbar onOpenSidebar={() => setSidebarOpen(true)} activeRun={activeRun} />

      <div className="mx-auto flex w-full max-w-[1600px] flex-1">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>

      <Footer />
    </div>
  )
}

export default Layout
