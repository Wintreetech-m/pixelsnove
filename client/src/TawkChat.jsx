import React, { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import './tawkChat.css';

const widgetPath = '6b251203da3acc4403d3bb48/1ka4csode';

export default function TawkChat() {
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    if (status !== 'loading') return;
    const timer = window.setTimeout(() => setStatus('unavailable'), 8000);
    return () => window.clearTimeout(timer);
  }, [status]);

  function openChat() {
    setStatus('loading');
    window.Tawk_LoadStart = new Date();
    window.Tawk_API = {
      customStyle: {
        visibility: {
          desktop: { position: 'br', xOffset: 86, yOffset: 16 },
          mobile: { position: 'br', xOffset: 16, yOffset: 16 },
        },
      },
      onLoad() {
        window.Tawk_API.showWidget();
        window.Tawk_API.maximize();
        setStatus('ready');
      },
    };
    const script = document.createElement('script');
    script.src = `https://embed.tawk.to/${widgetPath}`;
    script.async = true;
    script.charset = 'UTF-8';
    script.crossOrigin = 'anonymous';
    script.onerror = () => setStatus('unavailable');
    document.head.append(script);
  }

  if (status === 'ready') return null;

  return <div className="tawk-chat">
    {status === 'unavailable' ? (
      <a className="tawk-chat-launcher" href={`https://tawk.to/chat/${widgetPath}`} target="_blank" rel="noopener noreferrer"
        aria-label="Open live chat in a new tab" title="Open live chat in a new tab">
        <MessageCircle size={22} aria-hidden="true" /><span>Open chat</span>
      </a>
    ) : (
      <button type="button" className="tawk-chat-launcher" onClick={openChat} disabled={status === 'loading'}
        aria-label={status === 'loading' ? 'Opening live chat' : 'Open live chat'} title="Open live chat">
        <MessageCircle size={22} aria-hidden="true" /><span>{status === 'loading' ? 'Opening…' : 'Chat'}</span>
      </button>
    )}
  </div>;
}
