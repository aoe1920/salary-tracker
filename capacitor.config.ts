import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.aoe1920.salarytracker',
  appName: 'Salary Tracker',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#131314'
  },
  plugins: {
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true
    },
    StatusBar: {
      overlaysWebView: false
    }
  }
};

export default config;
