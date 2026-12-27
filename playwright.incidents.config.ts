import { defineConfig } from '@playwright/test';
import admin from './playwright.admin.config';

export default defineConfig({
  ...admin,
  testDir: './tests/incidents',
  outputDir: './node_modules/.cache/incident-results',
});
