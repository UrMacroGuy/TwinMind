import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.twinmind.app',
  appName: 'TwinMind',
  webDir: 'dist-mobile',
  server: {
    // Use https scheme so IndexedDB and WASM work properly on Android
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    buildOptions: {
      releaseType: 'APK',
    },
    // Allow WASM loading
    allowMixedContent: false,
  },
  plugins: {
    App: {
      // Handle back button to navigate back instead of closing app
      handleRouteChange: true,
    },
  },
}

export default config
