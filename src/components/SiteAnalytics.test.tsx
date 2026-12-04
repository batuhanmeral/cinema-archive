import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { analyticsEnabled, SiteAnalytics } from './SiteAnalytics'

vi.mock('@vercel/analytics/next', () => ({
  Analytics: () => <div data-testid="vercel-analytics" />,
}))

afterEach(() => vi.unstubAllEnvs())

describe('analyticsEnabled', () => {
  it('is on only for the production deployment', () => {
    expect(analyticsEnabled('production')).toBe(true)
    expect(analyticsEnabled('preview')).toBe(false)
    expect(analyticsEnabled('development')).toBe(false)
    expect(analyticsEnabled(undefined)).toBe(false)
  })
})

describe('SiteAnalytics', () => {
  it('renders nothing outside Vercel production', () => {
    vi.stubEnv('NEXT_PUBLIC_VERCEL_ENV', '')
    const { container } = render(<SiteAnalytics />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing in a preview deployment', () => {
    vi.stubEnv('NEXT_PUBLIC_VERCEL_ENV', 'preview')
    const { queryByTestId } = render(<SiteAnalytics />)
    expect(queryByTestId('vercel-analytics')).toBeNull()
  })

  it('renders Vercel Web Analytics in production', () => {
    vi.stubEnv('NEXT_PUBLIC_VERCEL_ENV', 'production')
    const { getByTestId } = render(<SiteAnalytics />)
    expect(getByTestId('vercel-analytics')).toBeInTheDocument()
  })
})
