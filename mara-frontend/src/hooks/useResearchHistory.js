import { useContext } from 'react'
import { ResearchContext } from '../context/ResearchContext'

export function useResearchHistory() {
  const context = useContext(ResearchContext)
  if (!context) {
    throw new Error('useResearchHistory must be used inside <ResearchProvider>.')
  }
  return context
}
