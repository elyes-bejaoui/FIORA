import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth.jsx';
import { getLang, onLangChange, applyDir } from './i18n.js';
import { useEffect, useState } from 'react';
import './carthage.css';
import './styles.css';

/** Quand on change de langue, toute l'interface est redessinée. */
function LangRoot() {
  const [lang, setLang] = useState(getLang());
  useEffect(() => onLangChange(setLang), []);
  return <App key={lang} />;
}
applyDir();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LangRoot />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);

// Installation sur téléphone (PWA) : uniquement en production.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
