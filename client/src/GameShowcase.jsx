import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Info, Play, Star, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { games } from './data/games.js';
import { arcadeArtwork } from './data/arcadeArtwork.js';
import { gameGuides } from './games/gameGuides.js';
import './showcase.css';

function Rating({ value }) {
  return <span className="showcase-rating" role="img" aria-label={`Rating ${value} out of 5`}>
    <Star size={15} fill="currentColor" aria-hidden="true" /> {value}
  </span>;
}

function GameDetails({ game, onClose }) {
  const dialog = useRef(null);
  const guide = gameGuides[game.slug];
  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);
  return <dialog ref={dialog} className="showcase-details panel" aria-labelledby="showcase-detail-title" onClose={onClose}>
    <button className="game-guide-close" type="button" aria-label="Close details" onClick={() => dialog.current.close()}><X size={20} /></button>
    <img src={arcadeArtwork(game.slug)} alt="" />
    <div className="showcase-details-content">
      <h2 id="showcase-detail-title">{game.title}</h2>
      <p>{game.description}</p>
      <p className="showcase-meta"><span>{game.genre}</span><span>{guide.levels ?? 'Endless'} {guide.unit.toLowerCase()}s</span><Rating value={game.rating} /></p>
      <ul>{guide.steps.map(step => <li key={step}>{step}</li>)}</ul>
      <Link className="button button-primary" to={`/games/${game.slug}`}><Play size={16} /> Play now</Link>
    </div>
  </dialog>;
}

export default function GameShowcase() {
  const [selected, setSelected] = useState(games[0].slug);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const game = games.find(entry => entry.slug === selected);
  const collection = useRef(null);

  function scrollCollection(direction) {
    const strip = collection.current;
    if (!strip) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollBy({ left: direction * strip.clientWidth * .75, behavior: reducedMotion ? 'instant' : 'smooth' });
  }

  return <>
    <section id="featured-games" className="showcase layout-width" aria-label="Featured games">
      <div className="showcase-hero" style={{ '--game-accent': game.colors[1] }}>
        <img key={game.slug} className="showcase-art" src={arcadeArtwork(game.slug)} alt="" />
        <div key={game.slug + '-summary'} className="showcase-summary" aria-live="polite">
          <p className="showcase-meta"><span>{game.genre}</span><Rating value={game.rating} /></p>
          <h2>{game.title}</h2>
          <p className="showcase-description">{game.description}</p>
          <div className="showcase-actions">
            <Link className="button button-primary" to={`/games/${game.slug}`}><Play size={16} fill="currentColor" /> Play now</Link>
            <button className="button button-quiet" type="button" onClick={() => setDetailsOpen(true)}><Info size={16} /> View details</button>
          </div>
        </div>
      </div>

      <div className="showcase-selector" role="group" aria-label="Select a featured game">
        {games.map(entry => <button
          key={entry.slug}
          type="button"
          aria-pressed={selected === entry.slug}
          onClick={() => setSelected(entry.slug)}
          style={{ '--game-accent': entry.colors[1] }}
        >
          <img src={arcadeArtwork(entry.slug)} alt="" />
          <span><strong>{entry.title}</strong><small>{entry.genre}</small></span>
          <ArrowRight className="showcase-selector-arrow" size={17} aria-hidden="true" />
        </button>)}
      </div>
      {detailsOpen && <GameDetails game={game} onClose={() => setDetailsOpen(false)} />}
    </section>

    <section id="games" className="showcase-collection layout-width" aria-labelledby="collection-title">
      <div className="showcase-section-heading">
        <div><h2 id="collection-title">Explore more games</h2><Link to="/games">Browse the library <ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className="showcase-scroll-actions">
          <button type="button" aria-label="Scroll games left" onClick={() => scrollCollection(-1)}><ArrowLeft size={19} /></button>
          <button type="button" aria-label="Scroll games right" onClick={() => scrollCollection(1)}><ArrowRight size={19} /></button>
        </div>
      </div>
      <div className="showcase-strip" ref={collection}>
        {games.map(entry => <Link className="showcase-card" key={entry.slug} to={`/games/${entry.slug}`} aria-label={`Play ${entry.title}`}>
          <img src={arcadeArtwork(entry.slug)} alt="" loading="lazy" />
          <div className="showcase-card-copy">
            <span className="showcase-meta"><span>{entry.genre}</span><Rating value={entry.rating} /></span>
            <h3>{entry.title}</h3>
            <div className="showcase-card-extra"><p>{entry.description}</p><span><Play size={13} fill="currentColor" /> Play now</span></div>
          </div>
        </Link>)}
      </div>
    </section>
  </>;
}
