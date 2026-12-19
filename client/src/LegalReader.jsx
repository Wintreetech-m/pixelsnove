import React, { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { PixelsnoveMark } from './SiteHeader.jsx';
import { PolicyDocument } from './SupportPages.jsx';

const policies = [
  ['Terms of use', 'terms'],
  ['Privacy policy', 'privacy'],
  ['Browser storage policy', 'storage'],
  ['Refunds and cancellations', 'demo', 'refunds'],
  ['Payment and delivery policy', 'demo'],
  ['Arcade Points policy', 'demo', 'credits'],
  ['Responsible purchase', 'demo', 'responsible-purchase'],
  ['Account deletion', 'privacy', 'account-deletion'],
  ['Acceptable use', 'terms', 'fair-use'],
];

export default function LegalReader() {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const article = useRef(null);
  const [selected, setSelected] = useState(0);
  const [title, policy, section] = policies[selected];

  function select(index) {
    setSelected(index);
    article.current.scrollTop = 0;
  }

  return <div>
    <button ref={trigger} className="button button-quiet" type="button" aria-haspopup="dialog" onClick={() => {
      select(0);
      dialog.current.showModal();
    }}>Legal</button>
    <dialog ref={dialog} className="legal-reader" aria-label="Pixelsnove legal policies" onClose={() => trigger.current.focus()}>
      <div className="legal-reader-layout">
        <header className="legal-reader-header">
          <span className="platform-brand"><PixelsnoveMark /><span>Pixelsnove</span></span>
          <button className="button button-quiet" type="button" onClick={() => dialog.current.close()}><X size={18} aria-hidden="true" /> Close</button>
        </header>
        <nav className="legal-reader-nav" aria-label="Choose a legal policy">
          {policies.map(([label], index) => <button key={label} type="button" className="button button-quiet" aria-pressed={selected === index} onClick={() => select(index)}>{label}</button>)}
        </nav>
        <div ref={article} className="legal-reader-scroll" role="region" aria-labelledby="legal-reader-title" tabIndex={0}>
          <article>
            <h1 id="legal-reader-title">{title}</h1>
            <PolicyDocument policy={policy} section={section} inReader onNavigate={() => dialog.current.close()} />
          </article>
        </div>
      </div>
    </dialog>
  </div>;
}
