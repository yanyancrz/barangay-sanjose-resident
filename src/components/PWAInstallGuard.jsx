import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import barangayLogo from '../assets/barangay-san-jose.png';
import './PWAInstallGuard.css';

const appModes = ['standalone', 'fullscreen', 'minimal-ui'];

export default function PWAInstallGuard({ children }) {
  const [inApp, setInApp] = useState(import.meta.env.DEV);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installMessage, setInstallMessage] = useState('');

  useEffect(() => {
    if (import.meta.env.DEV) return;

    const modes = appModes.map(mode => window.matchMedia(`(display-mode: ${mode})`));
    const checkMode = () => setInApp(navigator.standalone === true || modes.some(mode => mode.matches));
    const rememberPrompt = event => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setInstallMessage('Kabarangay is installed. Open it from your Home Screen or app launcher.');
      checkMode();
    };

    for (const mode of modes) mode.addEventListener('change', checkMode);
    window.addEventListener('beforeinstallprompt', rememberPrompt);
    window.addEventListener('appinstalled', onInstalled);
    checkMode();

    return () => {
      for (const mode of modes) mode.removeEventListener('change', checkMode);
      window.removeEventListener('beforeinstallprompt', rememberPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function install() {
    const prompt = installPrompt;
    setInstallPrompt(null);
    try {
      const { outcome } = await prompt.prompt();
      if (outcome === 'accepted') {
        setInstallMessage('Open Kabarangay from your Home Screen or app launcher when installation finishes.');
      }
    } catch {
      setInstallMessage('Use the steps below to install Kabarangay from your browser menu.');
    }
  }

  if (inApp) return children;

  return <main className="pwa-install-screen">
    <section className="pwa-install-card" aria-labelledby="pwa-install-title">
      <img src={barangayLogo} alt="" width="72" height="72"/>
      <h1 id="pwa-install-title">Install Kabarangay</h1>
      <p>Install and open the Kabarangay app to access the Barangay San Jose portal.</p>
      {installPrompt && <button type="button" className="button primary" onClick={install}>
        <Download size={18} aria-hidden="true"/>Install Kabarangay
      </button>}
      {installMessage && <p className="pwa-install-status" role="status">{installMessage}</p>}
      <details className="pwa-install-guide">
        <summary>How to install</summary>
        <dl>
          <dt>Android</dt>
          <dd>In Chrome, open the three-dot menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</dd>
          <dt>iPhone or iPad</dt>
          <dd>In Safari, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. Turn on <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.</dd>
          <dt>Desktop</dt>
          <dd>In Chrome or Edge, use the install icon in the address bar or the browser menu. On Mac, Safari also offers <strong>File → Add to Dock</strong>.</dd>
        </dl>
      </details>
      <p className="pwa-install-hint">After installing, launch Kabarangay from your Home Screen, app launcher, or Dock.</p>
    </section>
  </main>;
}
