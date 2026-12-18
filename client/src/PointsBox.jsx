import React from 'react';
import { Gem } from 'lucide-react';
import { Link } from 'react-router-dom';
import { pointBalance } from './services/platform.js';

export default function PointsBox({ user }) {
  const balance = pointBalance(user);
  return <Link className="points-box" to="/points" aria-label={user ? `Point Box, ${balance} Points` : 'Point Box'}>
    <Gem size={17} aria-hidden="true" />
    {user ? <span><strong>{balance.toLocaleString()}</strong> Points</span> : <span>Point Box</span>}
  </Link>;
}
