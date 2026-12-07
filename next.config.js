/** @type {import('next').NextConfig} */
const { withSentryConfig } = require('@sentry/nextjs')
const nextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), interest-cohort=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
    ]
  },
  async redirects() {
    return [
      // Old world cup sub-pages → nations hub
      {
        source: '/world-cup-2026/:country',
        destination: '/nations',
        permanent: true,
      },
      // Old matchweek sub-pages (broken chains) → competition hubs
      {
        source: '/epl/matchweek-:num',
        destination: '/premier-league',
        permanent: true,
      },
      {
        source: '/epl/:path*',
        destination: '/premier-league',
        permanent: true,
      },
      // /champions-league duplicates /ucl — consolidate to /ucl
      {
        source: '/champions-league',
        destination: '/ucl',
        permanent: true,
      },
      // /leaderboard/ghana-pl → canonical /ghana-premier-league
      {
        source: '/leaderboard/ghana-pl',
        destination: '/ghana-premier-league',
        permanent: true,
      },
      // /leagues page doesn't exist
      {
        source: '/leagues',
        destination: '/leaderboard',
        permanent: true,
      },
      // AFCON 2027 alternate slugs → canonical /afcon
      {
        source: '/africa-cup-2027',
        destination: '/afcon',
        permanent: true,
      },
      {
        source: '/africa-cup-of-nations',
        destination: '/afcon',
        permanent: true,
      },
      {
        source: '/afcon-2027',
        destination: '/afcon',
        permanent: true,
      },
      // Asian Cup 2027 alternate slugs → canonical /asian-cup-2027
      {
        source: '/asian-cup',
        destination: '/asian-cup-2027',
        permanent: true,
      },
      {
        source: '/afc-asian-cup',
        destination: '/asian-cup-2027',
        permanent: true,
      },
      // Indonesian Super League → canonical /indian-super-league
      {
        source: '/indonesian-super-league',
        destination: '/indian-super-league',
        permanent: true,
      },
      // NPFL short slug → canonical /nigeria-premier-league
      {
        source: '/npfl',
        destination: '/nigeria-premier-league',
        permanent: true,
      },
      {
        source: '/nigeria-football',
        destination: '/nigeria-premier-league',
        permanent: true,
      },

      // ── GSC redirect-error fixes ───────────────────────────────────────────

      // Country hub pages → nations hub
      {
        source: '/india',
        destination: '/nations',
        permanent: true,
      },
      {
        source: '/indonesia',
        destination: '/nations',
        permanent: true,
      },
      {
        source: '/argentina',
        destination: '/nations',
        permanent: true,
      },
      {
        source: '/ghana',
        destination: '/ghana-premier-league',
        permanent: true,
      },
      {
        source: '/nigeria',
        destination: '/nations',
        permanent: true,
      },
      {
        source: '/brazil',
        destination: '/nations',
        permanent: true,
      },
      {
        source: '/epl',
        destination: '/premier-league',
        permanent: true,
      },

      // Old league sub-routes
      {
        source: '/leagues/country',
        destination: '/leaderboard',
        permanent: true,
      },
      {
        source: '/leagues/friends',
        destination: '/leaderboard',
        permanent: true,
      },

      // Static pages that moved
      {
        source: '/how-to-play',
        destination: '/how-to-predict-football',
        permanent: true,
      },
      {
        source: '/football-reputation',
        destination: '/predict',
        permanent: true,
      },

      // Old World Cup match pages (deleted from DB) → predict page
      {
        source: '/matches/norway-vs-england',
        destination: '/predict',
        permanent: true,
      },
      {
        source: '/matches/argentina-vs-switzerland',
        destination: '/predict',
        permanent: true,
      },
      {
        source: '/matches/spain-vs-belgium',
        destination: '/predict',
        permanent: true,
      },
      {
        source: '/matches/france-vs-morocco',
        destination: '/predict',
        permanent: true,
      },
      {
        source: '/matches/france-vs-morocco',
        destination: '/predict',
        permanent: true,
      },
      {
        source: '/groups',
        destination: '/leaderboard',
        permanent: true,
      },

      { source: '/track-record', destination: '/leaderboard', permanent: true },
    ]
      },
}
module.exports = withSentryConfig(nextConfig, {
  org: 'flipseer',
  project: 'flipseer',
  silent: true,
  widenClientFileUpload: true,
  hideSourceMaps: true,
  disableLogger: true,
})
