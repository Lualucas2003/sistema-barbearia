import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { hydrateFromApi } from './data/store';

// Carrega o estado do servidor (PostgreSQL) antes de renderizar.
// Sem API (dev sem servidor), segue com o localStorage local.
hydrateFromApi().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
