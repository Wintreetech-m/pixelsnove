import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './AppComplete.jsx';
import RouteScroll from './RouteScroll.jsx';
import CookiePreferences from './CookiePreferences.jsx';
import TawkChat from './TawkChat.jsx';
import './styles.css';
import './designSystem.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <CookiePreferences><App /></CookiePreferences>
      <TawkChat />
      <RouteScroll />
    </BrowserRouter>
  </React.StrictMode>,
);
