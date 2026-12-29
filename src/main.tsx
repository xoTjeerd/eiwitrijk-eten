import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { laadOpslag } from './data/opslag';
import { startSync } from './data/sync';

const root = ReactDOM.createRoot(document.getElementById('root')!);
laadOpslag().then(startSync).then(() => root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)).catch(e => root.render(<p style={{ padding: 24 }}>De gegevens konden niet worden geopend: {String(e)}</p>));

if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
