import React, { useEffect, useState } from 'react';
import './App.css';
import './theme.css';
import { AuthProvider, useAuth } from './AuthContext';
import LoginPage from './components/LoginPage';
import ExtractTab from './components/ExtractTab';
import HistoryTab from './components/HistoryTab';
import TaxonomyTab from './components/TaxonomyTab';
import AdminPanel from './components/AdminPanel';
import MicroFrontend from './components/MicroFrontend';
import Icon from './components/Icon';
import { MICROFRONTENDS } from './microfrontends';

// `perm` is the permission key stored on each user (unchanged from before,
// so existing grants keep working). The Knowledge Vault keeps the `database`
// key but now opens the data-extraction microfrontend.
const NAV = [
  { group: 'Digitise', items: [
    { id: 'extract', perm: 'extract', label: 'Upload & Digitize', icon: 'upload', hint: 'OCR new documents' },
    { id: 'history', perm: 'history', label: 'Document Library', icon: 'library', hint: 'Browse digitised files' },
  ] },
  { group: 'Research', items: [
    { id: 'vault', perm: 'database', label: 'Knowledge Vault', icon: 'vault', hint: 'Themes, evidence, compare', frame: true },
    { id: 'atlas', perm: 'atlas', label: 'Knowledge Atlas', icon: 'map', hint: 'Facts on a map', frame: true },
    { id: 'llm', perm: 'llm', label: 'Research Assistant', icon: 'chat', hint: 'Chat with the archive', frame: true },
  ] },
  { group: 'Configure', items: [
    { id: 'taxonomy', perm: 'taxonomy', label: 'Entity Schema', icon: 'schema', hint: 'Extraction themes' },
    { id: 'admin', perm: null, label: 'Users', icon: 'users', hint: 'Access control', adminOnly: true },
  ] },
];
const ALL_ITEMS = NAV.flatMap(g => g.items);
const STORE = 'archivelens_tab';

function AppShell() {
  const { auth, logout, can } = useAuth();
  const [tab, setTab] = useState(() => localStorage.getItem(STORE) || 'extract');
  const [collapsed, setCollapsed] = useState(false);

  const isAdmin = auth?.role === 'admin';
  const allowed = item => (item.adminOnly ? isAdmin : can(item.perm));
  const visible = ALL_ITEMS.filter(i => auth && allowed(i));
  const current = visible.find(i => i.id === tab) || visible[0];

  useEffect(() => { if (current) localStorage.setItem(STORE, current.id); }, [current]);

  if (!auth) return <LoginPage />;

  const railOnly = collapsed || !!current?.frame;

  return (
    <div className={`shell${railOnly ? ' is-rail' : ''}`}>
      <aside className="nav">
        <div className="nav-top">
          <div className="nav-brand">
            <span className="nav-mark">B</span>
            <span className="nav-brand-text"><strong>ArchiveLens</strong><small>BREATHE · WP1</small></span>
          </div>
          <button type="button" className="nav-collapse" onClick={() => setCollapsed(c => !c)} title={railOnly ? 'Expand menu' : 'Collapse menu'} aria-label={railOnly ? 'Expand menu' : 'Collapse menu'}>
            <Icon name="sidebar" size={16} />
          </button>
        </div>

        <nav className="nav-groups" aria-label="Main">
          {NAV.map(g => {
            const items = g.items.filter(i => visible.includes(i));
            if (!items.length) return null;
            return (
              <div key={g.group} className="nav-group">
                <span className="nav-group-label">{g.group}</span>
                {items.map(i => (
                  <button
                    key={i.id}
                    type="button"
                    className={`nav-item${current?.id === i.id ? ' is-active' : ''}`}
                    onClick={() => { setTab(i.id); if (collapsed && !i.frame) setCollapsed(false); }}
                    title={i.label}
                    aria-current={current?.id === i.id ? 'page' : undefined}
                  >
                    <Icon name={i.icon} size={17} />
                    <span className="nav-item-text"><strong>{i.label}</strong><small>{i.hint}</small></span>
                  </button>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="nav-user">
          <span className="nav-avatar">{auth.username?.[0]?.toUpperCase() || 'U'}</span>
          <span className="nav-user-text">
            <strong>{auth.username}</strong>
            <small>{isAdmin ? 'Administrator' : 'Researcher'}</small>
          </span>
          <button type="button" className="nav-logout" onClick={logout} title="Sign out" aria-label="Sign out">
            <Icon name="logout" size={16} />
          </button>
        </div>
      </aside>

      <main className={`page${current?.frame ? ' is-frame' : ''}`}>
        {!current && (
          <div className="mf-state">
            <Icon name="alert" size={22} />
            <h2>No sections enabled yet</h2>
            <p>An administrator needs to grant your account access to at least one section.</p>
          </div>
        )}
        {current?.id === 'extract' && <div className="page-inner"><ExtractTab /></div>}
        {current?.id === 'history' && <div className="page-inner"><HistoryTab onDatabase={() => setTab('vault')} /></div>}
        {current?.id === 'taxonomy' && <div className="page-inner"><TaxonomyTab /></div>}
        {current?.id === 'admin' && <div className="page-inner"><AdminPanel /></div>}
        {current?.frame && <MicroFrontend key={current.id} app={MICROFRONTENDS[current.id]} auth={auth} />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
