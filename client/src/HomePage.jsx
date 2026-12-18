import React, { useState } from 'react';
import { ArrowDown, ArrowRight, BookOpen, Gift, Trophy } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { games } from './data/games.js';
import { arcadeArtwork } from './data/arcadeArtwork.js';
import { FaqList } from './SupportPages.jsx';
import GameShowcase from './GameShowcase.jsx';
import './home.css';

function WorldCard({ game, user, Heading }) {
  const progress = user?.progress?.[game.slug];
  return <Link className="world-card" to={`/games/${game.slug}`} style={{ '--world-accent': game.colors[1] }}>
    <img src={arcadeArtwork(game.slug)} alt="" loading="lazy" />
    <div className="world-card-info">
      <div>
        <span className="world-genre">{game.genre}</span>
        <Heading>{game.title}</Heading>
        {progress && <small>Best score {progress.best}</small>}
      </div>
      <span className="world-play"><ArrowRight size={19} aria-hidden="true" /></span>
    </div>
  </Link>;
}

function WorldGallery({ user, entries = games, featured = true, heading = 'h3' }) {
  const leadCount = featured ? 2 : 0;
  const lead = entries.slice(0, leadCount);
  const rest = entries.slice(leadCount);
  const renderCard = game => <WorldCard key={game.slug} game={game} user={user} Heading={heading} />;
  return <>
    {lead.length > 0 && <div className="arcade-featured">{lead.map(renderCard)}</div>}
    {rest.length > 0 && <div className="arcade-grid">{rest.map(renderCard)}</div>}
  </>;
}

export function GamesPage({ user }) {
  const [query, setQuery] = useState('');
  const [params, setParams] = useSearchParams();
  const requestedGenre = params.get('genre');
  const genre = games.some(game => game.genre === requestedGenre) ? requestedGenre : '';
  function setGenre(value) {
    setParams(current => {
      const next = new URLSearchParams(current);
      if (value) next.set('genre', value);
      else next.delete('genre');
      return next;
    }, { replace: true });
  }
  const search = query.trim().toLowerCase();
  const visible = games.filter(game =>
    (!genre || game.genre === genre) && `${game.title} ${game.description}`.toLowerCase().includes(search)
  );
  return <main className="arcade-home arcade-library">
    <section className="arcade-worlds" aria-labelledby="game-library-title">
      <div className="arcade-worlds-heading"><h1 id="game-library-title">Game library</h1></div>
      <div className="arcade-library-tools">
        <label>Search games<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find a game" /></label>
        <label>Category<select value={genre} onChange={event => setGenre(event.target.value)}>
          <option value="">All games</option>
          {games.map(game => <option key={game.slug}>{game.genre}</option>)}
        </select></label>
      </div>
      {visible.length ? <WorldGallery entries={visible} featured={!genre && !search} heading="h2" user={user} />
        : <div className="arcade-no-games"><p role="status">No games match your search.</p><button type="button" className="button button-quiet" onClick={() => { setGenre(''); setQuery(''); }}>Clear filters</button></div>}
    </section>
  </main>;
}

const playerLinks = [
  { href: '/faq', title: 'Get started', desc: 'Find the controls, learn how levels work, and get help if a game gets stuck.', Icon: BookOpen },
  { href: '/leaderboard', title: 'Chase a high score', desc: 'See how players rank and pick a score to beat on your next run.', Icon: Trophy },
  { href: '/rewards', title: 'Daily rewards', desc: 'Sign in to claim daily Points for level clears or arcade cosmetics.', Icon: Gift },
];

export default function HomePage({ user }) {
  return <main className="arcade-home discovery-home">
    <section className="gateway-hero" aria-labelledby="gateway-title">
      <img
        src="/game-art/pixelsnove-twilight-gateway.webp"
        alt=""
        width={1672}
        height={941}
        fetchpriority="high"
      />
      <div className="gateway-copy layout-width">
        <h1 id="gateway-title">Enter the arcade</h1>
        <p>Survive the night, solve puzzles, or hunt for treasure. Sign in for 40 free Points.</p>
        <Link className="button button-primary" to="/#featured-games">Explore games <ArrowDown size={17} aria-hidden="true" /></Link>
      </div>
    </section>
    <GameShowcase />

    <section className="arcade-spotlight" aria-labelledby="arcade-spotlight-title">
      <img src={arcadeArtwork('zombie-survival')} alt="A teal-suited scout faces green zombies on a rain-soaked city street" loading="lazy" />
      <div>
        <span className="world-genre">Zombie Survival</span>
        <h2 id="arcade-spotlight-title">How long can you survive?</h2>
        <p>Fight off tougher zombie waves, grab hearts when they drop, and catch your breath before starting the next wave.</p>
        <Link className="arcade-cta" to="/games/zombie-survival">Play Zombie Survival <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
    </section>

    <section className="arcade-worlds arcade-about" aria-labelledby="arcade-about-title">
      <h2 id="arcade-about-title">About Pixelsnove</h2>
      <div>
        <p>Pixelsnove is an independent browser arcade with six games. The lineup includes strategy, racing, survival, puzzles, and adventure.</p>
        <p>Each game has its own controls and progression. Sign in to use your Arcade Points, save completed runs, and see how your scores compare.</p>
        <Link to="/about">More about Pixelsnove <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
    </section>

    <section className="arcade-worlds arcade-player-info" aria-labelledby="arcade-player-title">
      <div className="arcade-worlds-heading"><h2 id="arcade-player-title">Make the most of each run</h2></div>
      <div className="arcade-player-grid">
        {playerLinks.map(({ href, title, desc, Icon }) => <Link to={href} key={href}>
          <Icon size={24} aria-hidden="true" />
          <h3>{title}</h3>
          <p>{desc}</p>
          <ArrowRight size={18} aria-hidden="true" />
        </Link>)}
      </div>
      <div className="arcade-account">
        <p>{user ? 'Review your saved scores and rewards.' : 'Want to save your scores? A Pixelsnove account is free.'}</p>
        <Link to={user ? '/dashboard' : '/register'}>
          {user ? 'Player dashboard' : 'Create an account'} <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </section>

    <section className="arcade-worlds arcade-home-faq" aria-labelledby="arcade-faq-title">
      <div className="arcade-worlds-heading">
        <h2 id="arcade-faq-title">Frequently asked questions</h2>
      </div>
      <FaqList />
      <Link to="/contact">Contact Pixelsnove <ArrowRight size={17} aria-hidden="true" /></Link>
    </section>
  </main>;
}
