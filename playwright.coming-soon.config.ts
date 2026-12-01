import { defineConfig } from '@playwright/test';

// Public test fixtures only; these never use the local or deployment password.
const env = {
  COMING_SOON_PASSWORD: 'browser-test-password',
  COMING_SOON_SESSION_SECRET: 'browser-test-key-only-32-characters-minimum',
  NEXT_PUBLIC_SANITY_PROJECT_ID: '',
  NEXT_PUBLIC_SANITY_DATASET: '',
  SANITY_API_READ_TOKEN: '',
  SITE_URL: 'https://curvygirlreviews.example',
  SEO_NOINDEX: 'false',
  VERCEL_ENV: 'production',
  ENABLE_DEMO_CONTENT: 'false',
  REVIEW_REQUEST_ENDPOINT: '',
  MAILERLITE_API_TOKEN: '',
  NEWSLETTER_ENDPOINT: '',
};

export default defineConfig({
  testDir: './tests/gate-browser',
  outputDir: './playwright-report/coming-soon-results',
  workers: 1,
  timeout: 60000,
  use: { trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'npm run build && npm run start -- --port 3101',
      url: 'http://localhost:3101/coming-soon',
      timeout: 300000,
      env: {
        ...env,
        COMING_SOON_ENABLED: 'true',
        PLAYWRIGHT_DIST_DIR: '.next-coming-soon-enabled',
      },
    },
    {
      command: 'npm run build && npm run start -- --port 3102',
      url: 'http://localhost:3102',
      timeout: 300000,
      env: {
        ...env,
        COMING_SOON_ENABLED: 'false',
        PLAYWRIGHT_DIST_DIR: '.next-coming-soon-disabled',
      },
    },
  ],
});
