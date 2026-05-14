/**
 * Layout — Sidebar navigation + Header with dark mode toggle.
 */

import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  HiOutlineHome, HiOutlineUpload, HiOutlineClock,
  HiOutlineLogin, HiOutlineLogout, HiOutlineMoon,
  HiOutlineSun, HiOutlineMenu, HiOutlineX, HiOutlineEye,
} from 'react-icons/hi';

export default function Layout({ children }) {
  const [dark, setDark] = useState(() => localStorage.getItem('vp_dark') === 'true');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logoutUser } = useAuth();
  const location = useLocation();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('vp_dark', dark);
  }, [dark]);

  const navItems = [
    { path: '/', icon: HiOutlineHome, label: 'Dashboard' },
    { path: '/upload', icon: HiOutlineUpload, label: 'Upload & OCR' },
    { path: '/history', icon: HiOutlineClock, label: 'History' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50 w-64 flex flex-col
          transform transition-transform duration-300 ease-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
        style={{ background: 'var(--bg-secondary)', borderRight: '1px solid var(--border-color)' }}
      >
        {/* Logo */}
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
            <HiOutlineEye className="text-white" size={22} />
          </div>
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-primary-500 to-accent-500 bg-clip-text text-transparent">
              VisionParse
            </h1>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>AI-Powered OCR</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-2">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium
                    transition-all duration-200 no-underline
                    ${isActive(item.path)
                      ? 'bg-primary-500/10 text-primary-500'
                      : 'hover:bg-surface-100 dark:hover:bg-surface-800'
                    }
                  `}
                  style={!isActive(item.path) ? { color: 'var(--text-secondary)' } : {}}
                >
                  <item.icon size={20} />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Bottom actions */}
        <div className="p-4 space-y-2" style={{ borderTop: '1px solid var(--border-color)' }}>
          {user ? (
            <>
              <div className="px-4 py-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                👋 {user.username}
              </div>
              <button
                onClick={logoutUser}
                className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium transition-all hover:bg-danger-500/10 text-danger-500 cursor-pointer"
              >
                <HiOutlineLogout size={20} /> Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium transition-all hover:bg-primary-500/10 text-primary-500 no-underline"
            >
              <HiOutlineLogin size={20} /> Login
            </Link>
          )}
        </div>
      </aside>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header
          className="h-16 flex items-center justify-between px-6 shrink-0"
          style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' }}
        >
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 cursor-pointer"
            style={{ color: 'var(--text-primary)' }}
          >
            {sidebarOpen ? <HiOutlineX size={22} /> : <HiOutlineMenu size={22} />}
          </button>

          <div className="flex-1" />

          {/* Dark mode toggle */}
          <button
            onClick={() => setDark(!dark)}
            className="p-2.5 rounded-xl transition-all hover:bg-surface-100 dark:hover:bg-surface-800 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {dark ? <HiOutlineSun size={20} /> : <HiOutlineMoon size={20} />}
          </button>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
