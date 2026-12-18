import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, RotateCcw, X } from 'lucide-react';
import { games } from './data/games.js';
import { gameGuides, getLevelBreak } from './games/gameGuides.js';
import { getSurvivalWave } from './games/survivalWaves.js';
import { puzzleTheme } from './games/puzzleArt.js';
import { chargeLevelPoints, pointBalance, saveGame } from './services/platform.js';
import { LEVEL_POINTS } from '../../shared/arcadePoints.mjs';
import { arcadeArtwork } from './data/arcadeArtwork.js';

const ArcadeGame = lazy(() => import('./games/ArcadeGame.jsx'));
const localPlaytest = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
const initialStats = { score: 0, level: 1, hp: 5 };
const gameKinds = {
  'kingdom-builder': 'kingdom', 'racing-rivals': 'racing', 'zombie-survival': 'survival',
  'puzzle-master': 'puzzle', 'treasure-hunt': 'treasure', 'tower-defense': 'defense',
};
const stageThemes = { kingdom: ' kingdom-stage', survival: ' survival-stage', treasure: ' treasure-stage', defense: ' defense-stage' };

function pauseScene(scene) {
  if (!scene) return;
  scene.paused = true;
  scene.clearControls?.();
}

function GameGuide({ title, steps, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);
  return <dialog ref={dialog} className="game-guide panel" onClose={onClose} aria-labelledby="game-guide-title">
    <button className="game-guide-close" type="button" aria-label="Close guide" onClick={() => dialog.current.close()}><X size={20} /></button>
    <h2 id="game-guide-title">How to play {title}</h2>
    <ol>{steps.map(step => <li key={step}>{step}</li>)}</ol>
    <button className="button button-primary" type="button" onClick={() => dialog.current.close()}>Got it</button>
  </dialog>;
}

function ClearCharge({ payment, onRetry }) {
  if (payment?.busy) return <p role="status">Updating your pointsâ€¦</p>;
  if (!payment?.error) return null;
  return <>
    <p role="alert">{payment.error}</p>
    <button type="button" className="button button-quiet" onClick={onRetry}>Retry points update</button>
  </>;
}

function LevelBreak({ guide, progress, onContinue, canPlay, payment, onRetry, nextWave, nextRoom }) {
  const button = useRef(null);
  useEffect(() => {
    if (canPlay && !payment) button.current?.focus({ preventScroll: true });
  }, [canPlay, payment]);
  return <section className="game-over game-level-break" aria-label="Level complete">
    <h2>{guide.unit} {progress.completed} complete</h2>
    <p>{guide.unit} {progress.next}{guide.levels === null ? '' : ` of ${guide.levels}`} is ready.</p>
    {nextWave && <p>{nextWave.arena} · {nextWave.count} zombies · {nextWave.type}</p>}
    {nextRoom && <p>{nextRoom}</p>}
    {!canPlay && <p>You need {LEVEL_POINTS} Points to start the next level.</p>}
    <ClearCharge payment={payment} onRetry={onRetry} />
    {canPlay ? <button ref={button} className="button button-primary" type="button" onClick={onContinue} disabled={Boolean(payment)}>
      Play next level <ArrowRight size={16} />
    </button> : <Link className="button button-primary" to="/points">View Point Box <ArrowRight size={16} /></Link>}
  </section>;
}

export default function GameRoute({ user, onUser }) {
  const { slug } = useParams();
  const game = games.find(entry => entry.slug === slug);
  return game ? <GamePage key={`${slug}:${user?.id ?? 'guest'}`} game={game} user={user} onUser={onUser} />
    : <main className="app-shell"><h1>Game not found</h1><Link to="/games">All games</Link></main>;
}

function GamePage({ game, user, onUser }) {
  const { slug } = game;
  const kind = gameKinds[slug];
  const guide = gameGuides[slug];
  const signInUrl = `/login?next=/games/${slug}`;
  const balance = pointBalance(user);
  const canPlay = localPlaytest || (Boolean(user) && balance >= LEVEL_POINTS);
  const [stats, setStats] = useState(initialStats);
  const failedWave = Boolean(stats.survivalFailed);
  const failedLevel = Boolean(stats.levelFailed);
  const retrying = failedWave || failedLevel;
  const [run, setRun] = useState(0);
  const [msg, setMsg] = useState('');
  const [started, setStarted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [levelBreak, setLevelBreak] = useState(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [payment, setPayment] = useState(null);
  const pendingClear = useRef(null);
  const runId = useRef(null);
  const stage = useRef(null);
  const activeScene = useRef(null);
  const activeRun = useRef(0);
  const savedRun = useRef(false);
  const startedRef = useRef(false);
  const reportedLevel = useRef(1);
  const guideOpenRef = useRef(false);
  const guideWasPaused = useRef(true);

  useEffect(() => {
    const sync = () => setIsFullscreen(document.fullscreenElement === stage.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const saveResult = useCallback(nextStats => {
    if (!localPlaytest && nextStats.over && user && !savedRun.current) {
      savedRun.current = true;
      saveGame(slug, nextStats.score, nextStats.level, nextStats.state)
        .then(updatedUser => {
          onUser(updatedUser);
          setMsg(`Run saved! Score ${Math.floor(nextStats.score)}.`);
        })
        .catch(error => setMsg(`Progress could not be saved: ${error.message}`));
    }
  }, [slug, user, onUser]);

  const settleClear = useCallback(() => {
    const clear = pendingClear.current;
    if (!clear || clear.busy) return;
    clear.busy = true;
    setPayment({ busy: true });
    chargeLevelPoints(clear).then(result => {
      if (result.user) onUser(result.user);
      pendingClear.current = null;
      setPayment(null);
      if (clear.result.over) saveResult(clear.result);
    }).catch(error => {
      clear.busy = false;
      setPayment({ error: error.message });
    });
  }, [onUser, saveResult]);

  const update = useCallback(nextStats => {
    if (run !== activeRun.current) return;
    const progress = getLevelBreak(reportedLevel.current, nextStats);
    reportedLevel.current = nextStats.level;
    setStats(nextStats);
    if (progress) {
      pauseScene(activeScene.current);
      setLevelBreak(progress);
    }
    const cleared = progress?.completed ?? nextStats.clearedLevel ?? (nextStats.over && nextStats.won ? nextStats.level : null);
    if (!localPlaytest && user && cleared && runId.current) {
      pendingClear.current = { userId: user.id, slug, level: cleared, runId: runId.current, result: nextStats };
      settleClear();
    } else if (!nextStats.survivalFailed && !nextStats.levelFailed) {
      saveResult(nextStats);
    }
  }, [run, slug, user, settleClear, saveResult]);

  const ready = useCallback(scene => {
    activeScene.current = scene;
    if (scene) scene.startPaused = !startedRef.current || guideOpenRef.current;
  }, []);

  function start() {
    if (!canPlay) return;
    runId.current = localPlaytest ? null : crypto.randomUUID();
    startedRef.current = true;
    guideWasPaused.current = false;
    if (activeScene.current) {
      activeScene.current.startPaused = guideOpenRef.current;
      activeScene.current.paused = guideOpenRef.current;
    }
    setStarted(true);
  }

  function restart() {
    if (!canPlay || pendingClear.current) return;
    runId.current = !localPlaytest && startedRef.current ? crypto.randomUUID() : null;
    savedRun.current = false;
    reportedLevel.current = 1;
    setLevelBreak(null);
    setStats(initialStats);
    activeRun.current++;
    setRun(activeRun.current);
  }

  function continueLevel() {
    if (!levelBreak || pendingClear.current || !canPlay || guideOpen) return;
    setLevelBreak(null);
    if (activeScene.current) activeScene.current.paused = false;
  }

  function retryWave() {
    if (!canPlay || !failedWave || pendingClear.current) return;
    setMsg('');
    activeScene.current?.retrySurvivalWave();
  }

  function retryLevel() {
    if (!started || !failedLevel || pendingClear.current || guideOpen) return;
    setMsg('');
    activeScene.current?.retryLevel();
  }

  function saveFailedRun() {
    if (retrying) saveResult(stats);
  }

  function openGuide() {
    guideOpenRef.current = true;
    guideWasPaused.current = activeScene.current?.paused ?? !startedRef.current;
    if (activeScene.current) activeScene.current.startPaused = true;
    pauseScene(activeScene.current);
    setGuideOpen(true);
  }

  function closeGuide() {
    guideOpenRef.current = false;
    if (activeScene.current && startedRef.current && !levelBreak && !stats.over) {
      activeScene.current.startPaused = guideWasPaused.current;
      activeScene.current.paused = guideWasPaused.current;
    }
    setGuideOpen(false);
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.current?.requestFullscreen();
    } catch {
      setMsg('Fullscreen could not be opened.');
    }
  }

  return <main className="app-shell game-page">
    <Link className="back-link" to="/games" onClick={saveFailedRun}>All games</Link>
    <div className="game-heading">
      <div><span className="pill">{game.genre.toUpperCase()}</span><h1>{game.title}</h1><p>{game.description}</p></div>
      <div className="game-heading-actions">
        <div className="game-quickstats">
          <span>SCORE <b>{Math.floor(stats.score)}</b></span>
          {kind !== 'kingdom' && <span>{guide.unit.toUpperCase()} <b>{levelBreak && !stats.over ? levelBreak.completed : stats.level}</b></span>}
          {user && !localPlaytest && <span>POINTS <b>{balance}</b></span>}
        </div>
        <button type="button" className="button button-quiet" onClick={openGuide}><BookOpen size={16} /> How to play</button>
      </div>
    </div>
    <div ref={stage} className={`game-stage${stageThemes[kind] ?? ''}${!canPlay && !started ? ' game-stage-locked' : ''}`}
      style={{ '--locked-art': `url("${arcadeArtwork(slug)}")` }}>
      {(canPlay || started) && <Suspense fallback={<div className="game-loading">Loading game...</div>}>
        <ArcadeGame key={run} kind={kind} onStats={update} onReady={ready} />
      </Suspense>}
      <div className="game-viewport-actions">
        {isFullscreen && <button type="button" className="fullscreen-guide" onClick={openGuide}>How to play</button>}
        <button className="fullscreen-exit" type="button" aria-label={isFullscreen ? 'Exit game fullscreen' : 'Play game fullscreen'} onClick={toggleFullscreen}>
          {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        </button>
      </div>
      {!started && !stats.over && <div className="game-cover">
        <h2>{game.title}</h2>
        <p>{localPlaytest ? 'Local playtest. Play without spending Points.' : !user ? 'Sign in to get your starter Points and play.' : !canPlay ? `You need ${LEVEL_POINTS} Points to start this game.` :
          kind === 'kingdom' ? `Each contract you complete costs ${LEVEL_POINTS} Points.` : `Each level you clear costs ${LEVEL_POINTS} Points.`}</p>
        {canPlay ? <button type="button" className="button button-primary" onClick={start}>Start game <ArrowRight size={16} /></button> :
          !user ? <Link className="button button-primary" to={signInUrl}>Sign in to play <ArrowRight size={16} /></Link> :
          <Link className="button button-primary" to="/points">View Point Box <ArrowRight size={16} /></Link>}
      </div>}
      {levelBreak && !stats.over && <LevelBreak guide={guide} progress={levelBreak} onContinue={continueLevel} canPlay={canPlay}
        payment={payment} onRetry={settleClear} nextWave={kind === 'survival' ? getSurvivalWave(levelBreak.next) : undefined}
        nextRoom={kind === 'puzzle' ? puzzleTheme(levelBreak.next).name : undefined} />}
      {stats.over && <div className="game-over">
        <h2>{retrying ? `${guide.unit} ${stats.level} failed` : stats.place ? 'Race complete' : stats.won ? 'Victory!' : 'Run complete'}</h2>
        <p>{retrying ? `Retry this ${guide.unit.toLowerCase()} to continue your run.` : `Score ${Math.floor(stats.score)}`}</p>
        {stats.failureMessage && <p>{stats.failureMessage}</p>}
        {stats.kingdomMessage && <p>{stats.kingdomMessage}</p>}
        {stats.place && <p>Place {stats.place} of 4 Â· {Math.max(0, Math.floor(stats.raceTime || 0))} seconds</p>}
        <ClearCharge payment={payment} onRetry={settleClear} />
        {(canPlay || failedLevel) ? <button type="button" className="button button-primary" onClick={failedWave ? retryWave : failedLevel ? retryLevel : restart} disabled={Boolean(payment)} autoFocus={retrying}>
          {retrying ? <>Retry {guide.unit.toLowerCase()} {stats.level} <RotateCcw size={15} /></> : <>{kind === 'racing' ? 'Race again' : 'Play again'} <ArrowRight size={15} /></>}
        </button> :
          <Link className="button button-primary" to="/points">View Point Box <ArrowRight size={16} /></Link>}
      </div>}
      {guideOpen && <GameGuide title={game.title} steps={guide.steps} onClose={closeGuide} />}
    </div>
    <div className="game-controls">
      <button className="button button-quiet" type="button" disabled={!started || Boolean(levelBreak) || stats.over} onClick={() => {
        const scene = activeScene.current;
        if (scene?.paused) scene.paused = false;
        else pauseScene(scene);
      }}>Pause / resume</button>
      <button className="button button-quiet" type="button" disabled={!canPlay && !started} onClick={() => setMsg(activeScene.current?.toggleSound() ? 'Sound on' : 'Sound off')}>Sound on/off</button>
      <button className="button button-quiet" type="button" onClick={restart} disabled={!canPlay || Boolean(payment) || failedWave}>Restart</button>
      <button className="button button-quiet" type="button" disabled={Boolean(payment) || !started || stats.over} onClick={() => activeScene.current?.finish()}>{localPlaytest ? 'End run' : 'Save run & exit'}</button>
      <Link className="button button-quiet" to="/games" onClick={saveFailedRun}>Exit game</Link>
      <span role="status">{msg || (localPlaytest ? 'Playtest runs are unsaved.' : user ? 'Progress saves to your player profile when a run ends.' : 'Sign in to save your progress.')}</span>
    </div>
  </main>;
}
