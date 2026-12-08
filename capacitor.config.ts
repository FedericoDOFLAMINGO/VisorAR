/// <reference types="@capacitor-firebase/authentication" />
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.visorar.app',
  appName: 'VisorAR',
  webDir: 'dist',
  android: {
    // Solo HTTPS: no se permite mezclar contenido http.
    allowMixedContent: false,
  },
  plugins: {
    FirebaseAuthentication: {
      // El plugin nativo solo obtiene la credencial de Google; la sesión la maneja el SDK web de Firebase.
      skipNativeAuth: true,
      providers: ['google.com'],
    },
  },
};

export default config;
