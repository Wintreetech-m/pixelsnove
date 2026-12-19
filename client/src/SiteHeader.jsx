import React, { useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { BookOpen, CircleHelp, Coins, Gamepad2, Gift, House, LogIn, LogOut, Mail, Medal, Menu, Settings, ShoppingBag, Tag, Trophy, UserRound, UserRoundPlus, X } from 'lucide-react';
import './siteHeader.css';
import TawkChat from './TawkChat.jsx';

const publicLinks = [
  ['/', 'Home', House],
  ['/games', 'Games', Gamepad2],
  ['/leaderboard', 'Leaderboard', Trophy],
  ['/rewards', 'Rewards', Gift],
  ['/pricing', 'Pricing', Tag],
];
const helpLinks = [
  ['/about', 'About', BookOpen],
  ['/faq', 'FAQ', CircleHelp],
  ['/contact', 'Contact', Mail],
];

export function PixelsnoveMark() {
  return <span className="pixelsnove-mark" aria-hidden="true"><span /><i /></span>;
}

export function BrandLink({ className = '' }) {
  return <Link className={`platform-brand ${className}`.trim()} to="/" aria-label="Pixelsnove home">
    <PixelsnoveMark /><span>Pixelsnove</span>
  </Link>;
}

export default function SiteHeader({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const close = () => setOpen(false);
  const playerLinks = user ? [
    ['/points', 'Point Box', Coins], ['/dashboard', 'Dashboard', UserRound],
    ['/achievements', 'Achievements', Medal], ['/shop', 'Shop', ShoppingBag],
  ] : [['/login', 'Log in', LogIn], ['/register', 'Join free', UserRoundPlus]];
  if (user?.role === 'admin') playerLinks.push(['/admin', 'Admin', Settings]);

  const renderLink = ([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/'} onClick={close} aria-label={label} className="rail-item">
    <Icon size={19} aria-hidden="true" /><span className="rail-label">{label}</span>
  </NavLink>;

  return <header className="site-rail" onKeyDown={event => {
    if (event.key === 'Escape' && open) { close(); toggle.current?.focus(); }
  }}>
    <Link className="brand rail-brand" to="/" aria-label="Pixelsnove home" onClick={close}><PixelsnoveMark /><span className="rail-label">Pixelsnove</span></Link>
    <button ref={toggle} className="rail-item rail-toggle" type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-controls="primary-navigation" aria-expanded={open} onClick={() => setOpen(value => !value)}>
      {open ? <X size={22} /> : <Menu size={22} />}
    </button>
    <nav id="primary-navigation" className="rail-navigation" data-open={open} aria-label="Main navigation">
      <div className="rail-group">{publicLinks.map(renderLink)}</div>
      <div className="rail-group">{helpLinks.map(renderLink)}</div>
      <div className="rail-group">
        {playerLinks.map(renderLink)}
        {user && <button type="button" className="rail-item" aria-label="Log out" onClick={() => { close(); onLogout(); }}><LogOut size={19} aria-hidden="true" /><span className="rail-label">Log out</span></button>}
      </div>
    </nav>
    <div className="rail-chat"><TawkChat onOpen={close} /></div>
  </header>;
}
