import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';

/**
 * Embeds a separately deployed app as a tab. When the app has a handshake,
 * the child posts `ready` and the shell replies with the signed-in session.
 * Origin and source are both checked; the token never goes in the URL.
 */
export default function MicroFrontend({ app, auth }) {
  const frameRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const origin = useMemo(() => {
    try {
      const u = new URL(app.url);
      return ['https:', 'http:'].includes(u.protocol) ? u.origin : '';
    } catch { return ''; }
  }, [app.url]);

  useEffect(() => {
    setLoaded(false); setSlow(false);
    const t = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(t);
  }, [app.url]);

  useEffect(() => {
    if (!origin || !app.handshake || !auth?.token) return undefined;
    const onMessage = (event) => {
      if (event.origin !== origin
        || event.source !== frameRef.current?.contentWindow
        || event.data?.type !== app.handshake.ready) return;
      event.source.postMessage({ type: app.handshake.auth, token: auth.token, username: auth.username }, origin);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [origin, app.handshake, auth?.token, auth?.username]);

  if (!origin) {
    return (
      <div className="mf-state">
        <Icon name="plug" size={22} />
        <h2>{app.title} is not configured</h2>
        <p>Set <code>{app.env}</code> to the app's URL.</p>
      </div>
    );
  }

  return (
    <div className="mf-shell">
      {!loaded && (
        <div className="mf-loading">
          <span className="spinner" />
          <span>Loading {app.title}…</span>
          {slow && (
            <small>
              Still waiting for <code>{app.url}</code>.{app.localHint && <> Is it running? {app.localHint}</>}
            </small>
          )}
        </div>
      )}
      <iframe
        ref={frameRef}
        src={app.url}
        title={app.title}
        className="mf-frame"
        onLoad={() => setLoaded(true)}
        allow="clipboard-read; clipboard-write; fullscreen"
        referrerPolicy="strict-origin"
      />
    </div>
  );
}
