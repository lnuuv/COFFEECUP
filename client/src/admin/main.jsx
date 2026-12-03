import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles.css';
import { LangProvider } from './i18n.js';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LangProvider>
      <App />
    </LangProvider>
  </StrictMode>,
);
