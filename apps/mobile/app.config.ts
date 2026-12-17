import type { ExpoConfig } from 'expo/config';

const env = process.env.APP_ENV ?? 'development'; // development | staging | production
const suffix = env === 'production' ? '' : `.${env}`;

const config: ExpoConfig = {
  name: env === 'production' ? 'Nu Engobgn' : `Nu Engobgn (${env})`,
  slug: 'nu-engobgn',
  scheme: 'nuengobgn',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: `et.nuengobgn.app${suffix}`,
    supportsTablet: false,
    config: { googleMapsApiKey: process.env.GOOGLE_MAPS_IOS_KEY },
  },
  android: {
    package: `et.nuengobgn.app${suffix}`,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0B120E',
    },
    config: { googleMaps: { apiKey: process.env.GOOGLE_MAPS_ANDROID_KEY } },
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-font',
    'expo-web-browser',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 180,
        resizeMode: 'contain',
        backgroundColor: '#0B120E',
      },
    ],
    [
      'expo-image-picker',
      { photosPermission: 'Nu Engobgn uses your photo library so you can set a profile picture.' },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Nu Engobgn uses your location to show places near you. It is optional.',
      },
    ],
    'expo-notifications',
  ],
  extra: {
    env,
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1',
    useMock: process.env.EXPO_PUBLIC_USE_MOCK ?? 'true',
  },
};
export default config;
