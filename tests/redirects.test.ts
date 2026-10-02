import { describe, expect, it } from 'vitest'
import nextConfig from '../next.config.mjs'

describe('next.config', () => {
  it('fails builds on type errors', () => {
    expect((nextConfig as { typescript?: { ignoreBuildErrors?: boolean } }).typescript?.ignoreBuildErrors).not.toBe(true)
  })

  it('redirects the old piano URLs to /piano/*', async () => {
    const redirects = await nextConfig.redirects!()
    expect(redirects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: '/lesson/:id', destination: '/piano/lesson/:id', permanent: true }),
        expect.objectContaining({ source: '/journey', destination: '/piano/journey' }),
      ]),
    )
  })
})
