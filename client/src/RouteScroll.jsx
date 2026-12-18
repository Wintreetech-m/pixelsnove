import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function RouteScroll() {
  const { key, hash } = useLocation();
  useLayoutEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) {
      if (target instanceof HTMLDetailsElement) target.open = true;
      target.scrollIntoView({ behavior: 'instant' });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [key, hash]);
  return null;
}
