import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLink } from './SiteHeader.jsx';
import CompanyDetails from './CompanyDetails.jsx';
import { CookiePreferencesButton } from './CookiePreferences.jsx';
import LegalReader from './LegalReader.jsx';

const sections = [
  ['Explore', [
    ['Home', '/'], ['All games', '/games'], ['Racing games', '/games?genre=Racing'],
    ['Adventure games', '/games?genre=Adventure'], ['Survival games', '/games?genre=Survival'],
    ['Puzzle games', '/games?genre=Puzzle'], ['Strategy games', '/games?genre=Strategy'],
    ['Defense games', '/games?genre=Defense'], ['How to play', '/faq#game-controls-faq'],
  ]],
  ['Player account', [
    ['Sign in', '/login'], ['Register', '/register'], ['Point Box', '/points'], ['Settings', '/profile'],
  ]],
  ['Support', [
    ['Help center', '/faq'], ['Contact us', '/contact'], ['Frequently asked questions', '/#arcade-faq-title'],
    ['Billing support', '/contact?topic=checkout'], ['Gameplay support', '/contact?topic=gameplay'],
    ['Report a problem', '/contact?topic=bug'],
  ]],
];

export default function SiteFooter() {
  return <footer className="platform-footer">
    <div className="layout-width">
      <div className="footer-columns">
        <div className="footer-identity"><BrandLink /><CompanyDetails /></div>
        {sections.map(([title, links]) => <nav key={title} aria-label={title}>
          <h2>{title}</h2>
          <ul>{links.map(([label, to]) => <li key={label}><Link to={to}>{label}</Link></li>)}</ul>
          {title === 'Player account' && <div className="footer-card-logos" role="group" aria-label="Card brand artwork preview">
            <img src="/visa.svg" alt="Visa" width="48" height="26" />
            <img src="/mastercard.svg" alt="Mastercard" width="48" height="26" />
          </div>}
        </nav>)}
        <LegalReader />
      </div>
      <div className="footer-legal">
        <span>© 2026 Pixelsnove</span>
        <nav aria-label="Footer links">
          <CookiePreferencesButton /><Link to="/contact">Support</Link>
        </nav>
      </div>
    </div>
  </footer>;
}
