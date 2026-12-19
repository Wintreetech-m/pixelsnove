import React, { useEffect, useState } from 'react';
import AdminPlayerAccounts from './AdminPlayerAccounts.jsx';
import AdminPointsInput from './AdminPointsInput.jsx';
import { LockKeyhole, Plus, Save } from 'lucide-react';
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
  const [packagePoints, setPackagePoints] = useState('');
  const [savingRewards, setSavingRewards] = useState(false);
  const [creatingPackage, setCreatingPackage] = useState(false);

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
    if (savingRewards) return;
    setSavingRewards(true);
    setNotice('');
    setError('');
    try {
      const result = await platform.saveAdminRewardSettings({ firstGame: Number(rewards.firstGame), arcadeExplorer: Number(rewards.arcadeExplorer) });
      setRewards(result.rewards);
      setNotice('Game rewards saved.');
    } catch (failure) { setError(failure.message); }
    finally { setSavingRewards(false); }
  }

  async function addPackage(event) {
    event.preventDefault();
    if (creatingPackage) return;
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setCreatingPackage(true);
    setNotice('');
    setError('');
    try {
      const result = await platform.createAdminPackage({ ...fields, credits: Number(fields.credits) });
      setPackages(list => [...list, result.package]);
      form.reset();
      setPackagePoints('');
      setNotice('Demo package added.');
    } catch (failure) { setError(failure.message); }
    finally { setCreatingPackage(false); }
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
      {rewards && <form className="panel admin-form" onSubmit={saveRewards} aria-label="Game rewards">
        <div className="admin-rewards-grid">
          <AdminPointsInput label="First game completion" value={rewards.firstGame} onChange={firstGame => setRewards(previous => ({ ...previous, firstGame }))} max={10000} disabled={savingRewards} />
          <AdminPointsInput label="Arcade Explorer achievement" value={rewards.arcadeExplorer} onChange={arcadeExplorer => setRewards(previous => ({ ...previous, arcadeExplorer }))} max={10000} disabled={savingRewards} />
          <div className="admin-field"><span>Daily login reward</span><div className="admin-fixed-reward"><b>10 <small>pts</small></b><span><LockKeyhole size={14} aria-hidden="true" /> Fixed</span></div></div>
        </div>
        <div className="admin-form-actions"><button className="button button-primary" disabled={savingRewards}><Save size={16} aria-hidden="true" />{savingRewards ? 'Saving rewards…' : 'Save rewards'}</button></div>
      </form>}
    </section>
    <section id="admin-packages" aria-labelledby="admin-packages-title">
      <h2 id="admin-packages-title" className="subhead">Demo Point packages</h2>
      <div className="panel table-wrap admin-package-table"><table>
        <thead><tr><th>Package</th><th>Points</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>{packages.map(pack => <tr key={pack.id}>
          <td><strong>{pack.name}</strong></td><td className="admin-package-points">{pack.credits.toLocaleString()} <small>pts</small></td><td><span className="admin-package-status" data-active={pack.isActive}>{pack.isActive ? 'Active' : 'Disabled'}</span></td>
          <td><button className="button button-quiet" onClick={() => togglePackage(pack)}>{pack.isActive ? 'Disable' : 'Enable'}</button></td>
        </tr>)}</tbody>
      </table></div>
      <form className="panel admin-form" onSubmit={addPackage} aria-labelledby="admin-add-package-title">
        <h3 id="admin-add-package-title">New demo package</h3>
        <div className="admin-package-grid">
          <label className="admin-field">Package name<input name="name" minLength="3" maxLength="50" required disabled={creatingPackage} /></label>
          <AdminPointsInput label="Points" name="credits" min={1} max={1000000} value={packagePoints} onChange={setPackagePoints} disabled={creatingPackage} />
          <label className="admin-field admin-package-description">Description <textarea name="description" rows={2} maxLength="240" disabled={creatingPackage} /></label>
        </div>
        <div className="admin-form-actions"><button className="button button-primary" disabled={creatingPackage}><Plus size={17} aria-hidden="true" />{creatingPackage ? 'Adding package…' : 'Add demo package'}</button></div>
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
