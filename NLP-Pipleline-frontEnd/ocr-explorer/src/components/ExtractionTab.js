import { useEffect, useRef } from 'react';

// Data Extraction Studio (jrf-task-data-extract-repo), embedded as a microfrontend.
const EXTRACTION_APP_URL = process.env.REACT_APP_EXTRACTION_APP_URL
  || (process.env.NODE_ENV === 'development'
    ? 'http://localhost:3001'
    : 'https://main.dky6xgmkywjbd.amplifyapp.com');

export default function ExtractionTab({ auth }) {
  const frameRef = useRef(null);
  const appOrigin = (() => {
    try {
      const url = new URL(EXTRACTION_APP_URL);
      return ['https:', 'http:'].includes(url.protocol) ? url.origin : '';
    } catch { return ''; }
  })();

  // Same handshake as the Research Atlas: the child announces READY, the shell
  // answers with the signed-in session. Origin and source are both checked and
  // the token is never put in the iframe URL.
  useEffect(() => {
    if (!appOrigin || !auth?.token) return undefined;
    const forwardAuth = (event) => {
      if (
        event.origin !== appOrigin
        || event.source !== frameRef.current?.contentWindow
        || event.data?.type !== 'BREATHE_EXTRACTION_READY'
      ) return;
      event.source.postMessage({
        type: 'BREATHE_EXTRACTION_AUTH',
        token: auth.token,
        username: auth.username,
      }, appOrigin);
    };
    window.addEventListener('message', forwardAuth);
    return () => window.removeEventListener('message', forwardAuth);
  }, [appOrigin, auth?.token, auth?.username]);

  if (!appOrigin) {
    return (
      <section className="atlas-page">
        <p className="section-kicker">Independent microfrontend</p>
        <h2>Data Extraction app is not configured</h2>
        <p className="atlas-intro">Set <code>REACT_APP_EXTRACTION_APP_URL</code> to the extraction app URL. For local development, run it on port 3001.</p>
      </section>
    );
  }

  return (
    <iframe
      ref={frameRef}
      src={EXTRACTION_APP_URL}
      title="BREATHE Data Extraction Studio"
      className="atlas-app-frame extraction-app-frame"
      allow="clipboard-read; clipboard-write; fullscreen"
      referrerPolicy="strict-origin"
    />
  );
}
