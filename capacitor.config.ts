import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.starlight.questrpg',
  appName: '星光冒险学园',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#0f172a'
  }
};

export default config;
