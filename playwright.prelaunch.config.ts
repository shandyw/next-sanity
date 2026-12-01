import { defineConfig } from '@playwright/test';
import { loadEnvConfig } from '@next/env';

loadEnvConfig(process.cwd());
export default defineConfig({
  testDir: './tests/prelaunch-browser',
  outputDir: './playwright-report/prelaunch-results',
  workers: 1,
  timeout: 60000,
  reporter: 'list',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3103',
    trace: 'retain-on-failure',
    reducedMotion: 'reduce',
  },
});
