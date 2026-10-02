/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      // Piano moved from the site root to /piano/* when the app became a
      // multi-subject platform. Lesson links are permanent; /journey is
      // temporary because it may become a platform-wide page later.
      { source: '/lesson/:id', destination: '/piano/lesson/:id', permanent: true },
      { source: '/journey', destination: '/piano/journey', permanent: false },
    ]
  },
}

export default nextConfig
