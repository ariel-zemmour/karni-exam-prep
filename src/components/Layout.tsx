import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  applyDocumentLanguage,
  format,
  getCurrentLanguageCode,
  he,
} from '../i18n/he';
import { useStoreVersion } from '../hooks/useStoreVersion';
import { getName, getReducedMotionForced, setName } from '../lib/storage';
import { getAuthProfile } from '../auth/profile';
import { syncProgress } from '../auth/progressSync';
import Mascot from './Mascot';
import ProfileButton from './ProfileButton';
import { isGiftedView } from '../lib/siteTrack';

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94L14.4 2.81c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"
      />
    </svg>
  );
}

function buildNavItems(giftedView: boolean) {
  // §56.3: the Gifted view's sidebar shows only Gifted-set destinations
  // (the תעודות guide is a Karni-set page, so it is hidden there).
  const items: { to: string; label: string; icon: string; end: boolean }[] = [
    { to: '/', label: he.nav.home, icon: '🏠', end: true },
    { to: '/exams', label: he.nav.exams, icon: '📝', end: false },
    { to: '/games', label: he.nav.games, icon: '🎲', end: false },
    { to: '/review', label: he.nav.review, icon: '📚', end: false },
    { to: '/videos', label: he.nav.videos, icon: '🎬', end: false },
  ];
  if (!giftedView) {
    items.push({ to: '/reports', label: he.nav.reports, icon: '📋', end: false });
  }
  items.push({ to: '/parents', label: he.nav.parents, icon: '👨‍👩‍👧', end: false });
  return items;
}

export default function Layout() {
  const storeVersion = useStoreVersion();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

  const name = getName();

  // Site-wide forced reduced motion (§21): toggled from the settings page.
  useEffect(() => {
    document.documentElement.classList.toggle(
      'force-reduced-motion',
      getReducedMotionForced(),
    );
  }, [storeVersion]);

  // Interface language (§22): lang/dir/title/meta follow the setting.
  useEffect(() => {
    applyDocumentLanguage();
  }, [storeVersion]);

  // Progress sync (§23.9/§29.2): debounced upload right after each
  // change while signed in; offline changes stay queued in localStorage
  // and are sent once the connection returns.
  useEffect(() => {
    if (!getAuthProfile()) return;
    const run = () => void syncProgress().catch(() => undefined);
    const timer = window.setTimeout(run, 1500);
    const onOnline = () => run();
    window.addEventListener('online', onOnline);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('online', onOnline);
    };
  }, [storeVersion]);
  const langCode = getCurrentLanguageCode();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key === 'Tab') {
        // Keep keyboard focus inside the open drawer (§24.3).
        const root = sidebarRef.current;
        if (!root) return;
        const focusable = Array.from(
          root.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled])',
          ),
        ).filter((el) => el.offsetParent !== null);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const startEditingName = () => {
    setNameDraft(name);
    setEditingName(true);
  };

  const saveName = () => {
    setName(nameDraft);
    setEditingName(false);
  };

  const focusContent = () => {
    document.getElementById('content')?.focus();
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#content" onClick={(e) => { e.preventDefault(); focusContent(); }}>
        {he.common.skipToContent}
      </a>

      {drawerOpen ? (
        <button
          type="button"
          className="drawer-overlay"
          aria-label={he.nav.closeMenu}
          onClick={() => setDrawerOpen(false)}
        />
      ) : null}

      <aside ref={sidebarRef} className={drawerOpen ? 'sidebar open' : 'sidebar'}>
        <button
          type="button"
          className="drawer-close-btn"
          aria-label={he.nav.closeMenu}
          onClick={() => {
            setDrawerOpen(false);
            menuButtonRef.current?.focus();
          }}
        >
          ✕
        </button>
        <Link to="/" className="brand" onClick={() => setDrawerOpen(false)}>
          <Mascot className="brand-mascot" />
          <span className="brand-name">{he.brand.name}</span>
        </Link>

        {/* §67.1: active-track badge directly under the logo/title. */}
        <p
          className={
            isGiftedView() ? 'track-badge gifted' : 'track-badge karni'
          }
          aria-label={
            isGiftedView() ? 'מסלול פעיל: מחוננים' : 'מסלול פעיל: קרני'
          }
        >
          {isGiftedView() ? 'מסלול: מחוננים' : 'מסלול: קרני'}
        </p>

        <nav aria-label={he.nav.primary} className="main-nav">
          <ul>
            {buildNavItems(isGiftedView()).map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                  onClick={() => setDrawerOpen(false)}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  {item.label}
                </NavLink>
              </li>
            ))}
            <li>
              <NavLink
                to="/settings"
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                onClick={() => setDrawerOpen(false)}
              >
                <GearIcon />
                {he.nav.settings}
              </NavLink>
            </li>
          </ul>
        </nav>

        <div className="sidebar-foot">
          {editingName ? (
            <div className="name-editor">
              <label htmlFor="child-name">{he.sidebar.nameLabel}</label>
              <input
                id="child-name"
                type="text"
                value={nameDraft}
                placeholder={he.sidebar.namePlaceholder}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveName();
                }}
              />
              <div className="name-editor-actions">
                <button type="button" className="button small primary" onClick={saveName}>
                  {he.common.save}
                </button>
                <button type="button" className="button small" onClick={() => setEditingName(false)}>
                  {he.common.cancel}
                </button>
              </div>
            </div>
          ) : (
            <div className="name-box">
              <p className="hello-line">
                {he.sidebar.hello}
                {name ? `, ${name}!` : '!'}
              </p>
              <button type="button" className="chip-button" onClick={startEditingName}>
                ✏️ {he.sidebar.editName}
              </button>
            </div>
          )}

          <p className="offline-note">{he.common.offlineNote}</p>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button
            type="button"
            ref={menuButtonRef}
            className="menu-button"
            aria-label={drawerOpen ? he.nav.closeMenu : he.nav.openMenu}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((v) => !v)}
          >
            ☰
          </button>
          <Link to="/" className="topbar-brand">
            <Mascot className="topbar-mascot" />
            <span>{he.brand.short}</span>
          </Link>
          <span className="topbar-greeting">
            {name ? format(he.home.greeting, { name }) : he.home.greetingNoName}
          </span>
          {/* §73.1: character editor button next to the profile circle. */}
          <span className="topbar-character">
            <Link
              to="/dressup"
              className="character-edit-btn"
              aria-label="עריכת הדמות"
              title="עריכת הדמות"
            >
              <Mascot className="character-edit-mascot" mood="happy" />
              <span className="character-edit-label">הדמות שלי</span>
            </Link>
          </span>
          <span className="topbar-profile">
            <ProfileButton />
          </span>
        </header>

        <main id="content" className="content" tabIndex={-1}>
          <Outlet key={langCode} />
        </main>

        {/* §54.5: footer disclaimer. */}
        <footer className="site-footer">
          <p>{he.parents.disclaimer}</p>
        </footer>
      </div>
    </div>
  );
}
