/**
 * Capacitor configuration for building the Dosti Esports Android APK via GitHub Actions.
 * Typed cleanly without requiring @capacitor/cli inside the web runtime bundle.
 */
const config = {
  appId: 'com.dostiesports.app',
  appName: 'Dosti Esports',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#090a0c',
    allowMixedContent: false,
  },
  plugins: {
    LocalNotifications: {
      iconColor: '#e5b143',
      sound: 'default',
    },
  },
};

export default config;
