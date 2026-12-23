import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir:'tests',
  // Both viewers use CPU-based WebGL in CI. Render one at a time on the shared runner.
  workers:process.env.CI ? 1 : undefined,
  timeout:240000,
  use:{
    baseURL:process.env.VIEWER_URL || 'http://127.0.0.1:4187/',
    viewport:{width:1320,height:840},
    channel:process.env.BROWSER_CHANNEL || undefined,
    launchOptions:{args:['--enable-unsafe-swiftshader']}
  },
  webServer:process.env.VIEWER_URL ? undefined : {
    command:'npm run preview -- --host 127.0.0.1 --port 4187 --strictPort',
    url:'http://127.0.0.1:4187/',
    reuseExistingServer:true
  }
})
