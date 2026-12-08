import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { setupIonicReact } from '@ionic/react';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
import './presentation/theme/variables.css';
import './presentation/theme/app.css';

import App from './App';
import { AuthProvider } from './presentation/context/AuthContext';
import { crearServicios } from './infrastructure/composicion';

setupIonicReact({ mode: 'md' });

const servicios = crearServicios();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider servicios={servicios}>
      <App />
    </AuthProvider>
  </StrictMode>,
);