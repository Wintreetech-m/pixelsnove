import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gamepad2, Gem, LockKeyhole } from 'lucide-react';
import { LEVEL_POINTS, STARTER_POINTS } from '../../shared/arcadePoints.mjs';
import { games } from './data/games.js';
import { pointBalance } from './services/platform.js';
import './points.css';

const previewPointsPerUnit = 100;
const minAmount = 5;
const maxAmount = 500;

export function PointBoxPage({ user, children }) {
  const balance = pointBalance(user);
  return <main className="app-shell pricing-page">
    <div className="page-title"><h1>Point Box</h1><p>One balance for all six games.</p></div>
    <section className="panel point-box-page" aria-label="Your balance">
      <Gem size={34} aria-hidden="true" />
      {user ? <>
        <p className="point-total"><strong>{balance.toLocaleString()}</strong> Points</p>
        <p>{Math.floor(balance / LEVEL_POINTS)} level clears available at {LEVEL_POINTS} Points per clear.</p>
      </> : <p>Sign in to get your one-time grant of {STARTER_POINTS} free Points.</p>}
      <div className="page-actions">
        <Link to="/games" className="button button-primary">Browse games <ArrowRight size={16} /></Link>
        <Link to={user ? '/rewards' : '/login?next=/points'} className="button button-quiet">{user ? 'Claim daily points' : 'Sign in'}</Link>
      </div>
    </section>
    {children}
  </main>;
}

function PointPackagePreview() {
  const [currency, setCurrency] = useState('USD');
  const [amount, setAmount] = useState(minAmount);
  const points = amount * previewPointsPerUnit;
  const format = new Intl.NumberFormat('en-US', { style: 'currency', currency });
  return <section className="panel point-package" aria-labelledby="point-package-title">
    <h2 id="point-package-title">Choose a point package</h2>
    <p>Preview a package by choosing a currency and purchase amount.</p>
    <div className="point-package-header">
      <p className="point-total"><strong>{points.toLocaleString()}</strong> Points</p>
      <div className="point-currencies" role="group" aria-label="Currency">
        {['USD', 'EUR'].map(value => <button type="button" aria-pressed={currency === value} key={value} onClick={() => setCurrency(value)}>{value}</button>)}
      </div>
    </div>
    <label className="point-range">Purchase amount
      <input type="range" min={minAmount} max={maxAmount} step="5" value={amount} aria-valuetext={format.format(amount)} onChange={event => setAmount(Number(event.target.value))} />
    </label>
    <div className="point-range-limits"><span>{format.format(minAmount)}</span><span>{format.format(maxAmount)}</span></div>
    <dl className="point-package-totals">
      <div><dt>Purchase price</dt><dd>{format.format(amount)}</dd></div>
      <div><dt>Level clears</dt><dd>{Math.floor(points / LEVEL_POINTS).toLocaleString()}</dd></div>
    </dl>
    <p>Preview rate · 100 Points per {currency}. A level clear uses {LEVEL_POINTS} Points.</p>
    <p className="point-purchases-status"><LockKeyhole size={16} aria-hidden="true" /> Point purchases are currently unavailable.</p>
    <p>Company location · United Kingdom. <Link className="pricing-policy-link" to="/demo-checkout-policy#payments">Payment and delivery policy</Link></p>
  </section>;
}

export default function Pricing({ user }) {
  return <main className="app-shell pricing-page">
    <div className="page-title"><h1>Arcade Points</h1><p>Take one points balance from game to game.</p></div>
    <div className="point-pricing-grid">
      <section className="panel point-starter" aria-labelledby="free-play">
        <Gem size={30} aria-hidden="true" />
        <p className="point-total"><strong>{STARTER_POINTS}</strong> free Points</p>
        <h2 id="free-play">One balance for six games</h2>
        <p>Your one-time starter Points are available after you sign in.</p>
        <p>Each level you clear, including a Kingdom Builder contract, costs {LEVEL_POINTS} Points. Keep playing the same game or use your remaining Points in a different game.</p>
        <ul>
          {games.map(game => <li key={game.slug}><Link to={`/games/${game.slug}`}><Gamepad2 size={16} aria-hidden="true" /> {game.title} <ArrowRight size={14} aria-hidden="true" /></Link></li>)}
        </ul>
        <Link className="button button-primary" to={user ? '/points' : '/login?next=/points'}>{user ? 'Open Point Box' : 'Sign in for starter Points'} <ArrowRight size={16} /></Link>
      </section>
      <PointPackagePreview />
    </div>
  </main>;
}
