import { useEffect, useState } from 'react';
import OverlayWindow from './windows/OverlayWindow';
import HudWindow from './windows/HudWindow';

export default function App() {
  const [route, setRoute] = useState<string>(window.location.hash);

  useEffect(() => {
    const handleHashChange = () => setRoute(window.location.hash);
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  if (route === '#overlay') {
    return <OverlayWindow />;
  }

  return <HudWindow />;
}