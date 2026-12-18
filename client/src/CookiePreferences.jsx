import React, { createContext, useContext, useState } from 'react';
import './cookiePreferences.css';

const cookieName = 'pixelsnove_cookie_choice';
const sixMonths = 60 * 60 * 24 * 180;
const PreferencesContext = createContext(null);

function readChoice() {
  const stored = document.cookie.split(';').map(part => part.trim())
    .find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  return stored === 'accept' || stored === 'reject' ? stored : null;
}

export function CookiePreferencesButton() {
  const open = useContext(PreferencesContext);
  return <button type="button" className="cookie-preferences-link" onClick={open}>Cookie preferences</button>;
}

export default function CookiePreferences({ children }) {
  const [visible, setVisible] = useState(() => readChoice() === null);

  function openPreferences() {
    setVisible(true);
  }

  function save(choice) {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${cookieName}=${choice}; Max-Age=${sixMonths}; Path=/; SameSite=Lax${secure}`;
    setVisible(false);
  }

  return <PreferencesContext.Provider value={openPreferences}>
    {children}
    {visible && <section className="cookie-banner" aria-labelledby="cookie-banner-title">
      <h2 id="cookie-banner-title">Cookies</h2>
      <p>Choose whether to allow optional cookies. Necessary storage keeps you signed in and remembers your choice.</p>
      <div className="cookie-actions">
        <button className="button button-primary" type="button" onClick={() => save('accept')}>Accept</button>
        <button className="button button-quiet" type="button" onClick={() => save('reject')}>Reject</button>
      </div>
    </section>}
  </PreferencesContext.Provider>;
}
