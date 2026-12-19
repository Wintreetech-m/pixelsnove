import React, { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { setAdminUserPoints } from './services/platform.js';
import AdminPointsInput from './AdminPointsInput.jsx';
import './adminPlayerAccounts.css';

export default function AdminPlayerAccounts({ users, onUpdated }) {
  const [player, setPlayer] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState('add');
  const [points, setPoints] = useState('');
  const dialog = useRef(null);
  const query = search.trim().toLowerCase();
  const visiblePlayers = users.filter(account => `${account.username} ${account.email}`.toLowerCase().includes(query));
  const amount = Number(points);
  const nextBalance = mode === 'add' ? (player?.credits ?? 0) + amount : amount;
  const valid = points !== '' && Number.isSafeInteger(nextBalance) && Number.isSafeInteger(amount) && amount >= (mode === 'add' ? 1 : 0);

  useEffect(() => {
    if (player && !dialog.current.open) dialog.current.showModal();
  }, [player]);

  function edit(account) {
    setError('');
    setNotice('');
    setMode('add');
    setPoints('');
    setPlayer(account);
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    if (!valid) {
      setError('Enter a valid whole number of Points.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const adjustment = mode === 'add' ? { amount } : { balance: amount };
      const account = await setAdminUserPoints(player.id, adjustment, player.credits);
      onUpdated(account);
      setNotice(`${account.username} has ${account.credits.toLocaleString()} Points.`);
      dialog.current.close();
    } catch (failure) {
      if (failure.status === 409 && failure.data?.user) {
        onUpdated(failure.data.user);
        setPlayer(failure.data.user);
      }
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  return <section id="admin-players" className="admin-players" aria-labelledby="admin-players-title">
    <div className="admin-section-heading">
      <h2 id="admin-players-title" className="subhead">Player accounts</h2>
      <label className="admin-player-search"><Search size={17} aria-hidden="true" />
        <input type="search" placeholder="Search name or email" aria-label="Search players by name or email" value={search} onChange={event => setSearch(event.target.value)} />
      </label>
    </div>
    {notice && <p className="notice" role="status">{notice}</p>}
    <div className="panel table-wrap">
      <table>
        <thead><tr><th>Username</th><th>Email</th><th>Role</th><th>Joined</th><th>Points</th><th>Action</th></tr></thead>
        <tbody>
          {visiblePlayers.map(account => <tr key={account.id}>
            <td>{account.username}</td>
            <td>{account.email}</td>
            <td>{account.role}</td>
            <td>{new Date(account.createdAt).toLocaleDateString()}</td>
            <td>{account.credits.toLocaleString()}</td>
            <td><button type="button" className="button button-quiet" aria-label={`Edit Points for ${account.username}`} onClick={() => edit(account)}>Edit Points</button></td>
          </tr>)}
          {!visiblePlayers.length && <tr><td colSpan={6}>{query ? 'No players match this search.' : 'No player accounts to display.'}</td></tr>}
        </tbody>
      </table>
    </div>
    <dialog ref={dialog} className="panel admin-points-dialog" aria-labelledby="admin-points-title"
      onClose={() => setPlayer(null)} onCancel={event => { if (saving) event.preventDefault(); }}>
      {player && <form onSubmit={save}>
        <h2 id="admin-points-title">Edit Points for {player.username}</h2>
        <p>{player.email}</p>
        <fieldset className="admin-points-mode" disabled={saving}>
          <legend>Adjustment type</legend>
          <label><input type="radio" name="mode" checked={mode === 'add'} onChange={() => { setMode('add'); setPoints(''); }} /> Add Points</label>
          <label><input type="radio" name="mode" checked={mode === 'set'} onChange={() => { setMode('set'); setPoints(String(player.credits)); }} /> Set balance</label>
        </fieldset>
        <AdminPointsInput label={mode === 'add' ? 'Points to add' : 'New Points balance'} min={mode === 'add' ? 1 : 0}
          max={mode === 'add' ? Number.MAX_SAFE_INTEGER - player.credits : Number.MAX_SAFE_INTEGER}
          value={points} onChange={setPoints} disabled={saving} />
        <dl className="admin-points-preview">
          <div><dt>Current balance</dt><dd>{player.credits.toLocaleString()}</dd></div>
          <div><dt>New balance</dt><dd>{valid ? nextBalance.toLocaleString() : '—'}</dd></div>
        </dl>
        {error && <p className="error-msg" role="alert">{error}</p>}
        <div className="admin-points-actions">
          <button type="button" className="button button-quiet" onClick={() => dialog.current.close()} disabled={saving}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={saving || !valid}>{saving ? 'Saving…' : mode === 'add' ? 'Add Points' : 'Set balance'}</button>
        </div>
      </form>}
    </dialog>
  </section>;
}
