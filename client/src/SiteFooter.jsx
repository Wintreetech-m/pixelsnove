import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLink } from './SiteHeader.jsx';
import CompanyDetails from './CompanyDetails.jsx';
import { CookiePreferencesButton } from './CookiePreferences.jsx';

const previewCardBrands = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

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
    ['Refund information', '/demo-checkout-policy#refunds'], ['Report a problem', '/contact?topic=bug'],
  ]],
  ['Legal', [
    ['Terms of use', '/terms'], ['Privacy policy', '/privacy'], ['Refunds and cancellations', '/demo-checkout-policy#refunds'],
    ['Payment and delivery policy', '/demo-checkout-policy#payments'], ['Arcade Points policy', '/demo-checkout-policy#credits'], ['Browser storage policy', '/browser-storage'],
    ['Responsible purchase', '/demo-checkout-policy#responsible-purchase'], ['Account deletion', '/privacy#account-deletion'], ['Acceptable use', '/terms#fair-use'],
  ]],
];

export default function SiteFooter() {
  return <footer className="platform-footer">
    <div className="layout-width">
      <div className="footer-columns">
        <div className="footer-identity"><BrandLink /><p>Six original arcade games, from temple treasure hunts to forest racetracks.</p></div>
        {sections.map(([title, links]) => <nav key={title} aria-label={title}>
          <h2>{title}</h2>
          <ul>{links.map(([label, to]) => <li key={label}><Link to={to}>{label}</Link></li>)}</ul>
        </nav>)}
      </div>
      <div className="footer-information">
        <div><h2>Company information</h2><CompanyDetails /></div>
        <div className="footer-card-payments">
          <h2>{previewCardBrands ? 'Payments preview' : 'Payments'}</h2>
          {previewCardBrands && <div className="footer-card-logos">
            <img src="/visa.svg" alt="Visa" width="48" height="26" />
            <img src="/mastercard.svg" alt="Mastercard" width="48" height="26" />
          </div>}
          <p>Card payments are currently unavailable.</p>
          <p><Link to="/demo-checkout-policy#payments">Payment and delivery policy</Link></p>
        </div>
      </div>
      <div className="footer-legal">
        <span>© 2026 Pixelsnove</span>
        <nav aria-label="Footer policies">
          <Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link>
          <Link to="/browser-storage#storage-controls">Browser storage</Link><CookiePreferencesButton /><Link to="/contact">Support</Link>
        </nav>
      </div>
    </div>
  </footer>;
}
