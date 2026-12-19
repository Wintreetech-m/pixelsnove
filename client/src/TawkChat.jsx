import React, { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';

const widgetPath = '6b251203da3acc4403d3bb48/1ka4csode';

export default function TawkChat({ onOpen }) {
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    if (status !== 'loading') return;
    const timer = window.setTimeout(() => setStatus('unavailable'), 8000);
    return () => window.clearTimeout(timer);
  }, [status]);

  function openChat() {
    onOpen();
    if (status === 'ready') {
      window.Tawk_API.showWidget();
      window.Tawk_API.maximize();
      return;
    }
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
      onChatMinimized() {
        window.Tawk_API.hideWidget();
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

  return status === 'unavailable' ? (
      <a className="rail-item" href={`https://tawk.to/chat/${widgetPath}`} target="_blank" rel="noopener noreferrer" onClick={onOpen}
        aria-label="Open live chat in a new tab" title="Open live chat in a new tab">
        <MessageCircle size={19} aria-hidden="true" /><span className="rail-label">Open chat in a new tab</span>
      </a>
    ) : (
      <button type="button" className="rail-item" onClick={openChat} disabled={status === 'loading'}
        aria-label={status === 'loading' ? 'Opening live chat' : 'Open live chat'} title="Open live chat">
        <MessageCircle size={19} aria-hidden="true" /><span className="rail-label">{status === 'loading' ? 'Opening chat' : 'Chat'}</span>
      </button>
    );
}
