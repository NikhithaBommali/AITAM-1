import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: ['rolodex.spec.js'],
  use: {
    baseURL: 'file:///workspace'
  }
});
