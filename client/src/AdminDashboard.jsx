import React, { useEffect, useState } from 'react';
import AdminPlayerAccounts from './AdminPlayerAccounts.jsx';
import { ContactInbox } from './SupportPages.jsx';
import { games } from './data/games.js';
import * as platform from './services/platform.js';

const sections = [
  ['admin-players', 'Players'],
  ['admin-support', 'Support inbox'],
  ['admin-rewards', 'Rewards'],
  ['admin-packages', 'Demo packages'],
  ['admin-games', 'Games'],
];

export default function AdminDashboard({ user, onUser }) {
  const [users, setUsers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [rewards, setRewards] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([platform.getAllUsers(), platform.getAdminSettings()]).then(([players, settings]) => {
      if (!active) return;
      setUsers(players);
      setPackages(settings.packages);
      setRewards(settings.rewards);
    }).catch(failure => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);

  async function saveRewards(event) {
    event.preventDefault();
    setNotice('');
    setError('');
    try {
      const result = await platform.saveAdminRewardSettings({ firstGame: Number(rewards.firstGame), arcadeExplorer: Number(rewards.arcadeExplorer) });
      setRewards(result.rewards);
      setNotice('Game rewards saved.');
    } catch (failure) { setError(failure.message); }
  }

  async function addPackage(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setNotice('');
    setError('');
    try {
      const result = await platform.createAdminPackage({ ...fields, credits: Number(fields.credits) });
      setPackages(list => [...list, result.package]);
      form.reset();
      setNotice('Demo package added.');
    } catch (failure) { setError(failure.message); }
  }

  async function togglePackage(pack) {
    setNotice('');
    setError('');
    try {
      const result = await platform.saveAdminPackage(pack.id, { isActive: !pack.isActive });
      setPackages(list => list.map(entry => entry.id === pack.id ? result.package : entry));
      setNotice(`${result.package.name} ${result.package.isActive ? 'enabled' : 'disabled'}.`);
    } catch (failure) { setError(failure.message); }
  }

  return <main className="app-shell admin-dashboard">
    <header className="page-title">
      <span className="eyebrow">ADMINISTRATION</span><h1>Platform overview</h1><p>Manage players, Arcade Points, and support.</p>
    </header>
    <nav className="admin-jump" aria-label="Administration sections">
      {sections.map(([id, label]) => <a className="button button-quiet" href={`#${id}`} key={id}>{label}</a>)}
    </nav>
    <div className="stats-grid">
      <div className="stat-card"><span>Player accounts</span><b>{users.length.toLocaleString()}</b></div>
      <div className="stat-card"><span>Games</span><b>{games.length}</b></div>
      <div className="stat-card"><span>Active demo packages</span><b>{packages.filter(pack => pack.isActive).length}</b></div>
      <div className="stat-card"><span>Signed in as</span><b>{user.username}</b></div>
    </div>
    {error && <p className="error-msg" role="alert">{error}</p>}
    {notice && <p className="notice" role="status">{notice}</p>}
    <AdminPlayerAccounts users={users} onUpdated={account => {
      setUsers(list => list.map(entry => entry.id === account.id ? account : entry));
      if (account.id === user.id) onUser(account);
    }} />
    <section id="admin-support" aria-label="Support inbox"><ContactInbox /></section>
    <section id="admin-rewards" aria-labelledby="admin-rewards-title">
      <h2 id="admin-rewards-title" className="subhead">Game rewards</h2>
      {rewards && <form className="panel admin-form" onSubmit={saveRewards}>
        <label>First game completion<input type="number" min="0" max="10000" value={rewards.firstGame} onChange={event => setRewards({ ...rewards, firstGame: event.target.value })} required /></label>
        <label>Arcade Explorer achievement<input type="number" min="0" max="10000" value={rewards.arcadeExplorer} onChange={event => setRewards({ ...rewards, arcadeExplorer: event.target.value })} required /></label>
        <div className="fixed-reward">Daily login reward <b>10 Points</b></div>
        <button className="button button-primary">Save rewards</button>
      </form>}
    </section>
    <section id="admin-packages" aria-labelledby="admin-packages-title">
      <h2 id="admin-packages-title" className="subhead">Demo Point packages</h2>
      <div className="panel table-wrap"><table>
        <thead><tr><th>Package</th><th>Points</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>{packages.map(pack => <tr key={pack.id}>
          <td>{pack.name}</td><td>{pack.credits.toLocaleString()}</td><td>{pack.isActive ? 'Active' : 'Disabled'}</td>
          <td><button className="link-button" onClick={() => togglePackage(pack)}>{pack.isActive ? 'Disable' : 'Enable'}</button></td>
        </tr>)}</tbody>
      </table></div>
      <form className="panel admin-form" onSubmit={addPackage}>
        <label>Package name<input name="name" minLength="3" maxLength="50" required /></label>
        <label>Points<input name="credits" type="number" min="1" max="1000000" required /></label>
        <label>Description<input name="description" maxLength="240" /></label>
        <button className="button button-quiet">Add demo package</button>
      </form>
    </section>
    <section id="admin-games" aria-labelledby="admin-games-title">
      <h2 id="admin-games-title" className="subhead">Game catalogue</h2>
      <div className="panel table-wrap"><table>
        <thead><tr><th>Game</th><th>Category</th></tr></thead>
        <tbody>{games.map(game => <tr key={game.slug}><td>{game.title}</td><td>{game.genre}</td></tr>)}</tbody>
      </table></div>
    </section>
  </main>;
}
