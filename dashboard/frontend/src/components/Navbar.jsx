import React, { useState, useRef, useEffect } from 'react';
import {
  Activity,
  HardDrive,
  Terminal,
  Compass,
  Menu,
  X,
  UserCheck,
  Play,
  Pause,
  ChevronDown,
  Check,
} from 'lucide-react';

const ROLES = [
  {
    id: 'operator',
    label: 'SOC Operator',
    scope: 'Live triage, alerts & feeder isolation',
  },
  {
    id: 'auditor',
    label: 'Forensic Auditor',
    scope: 'Read-only inspection & Merkle verification',
  },
  {
    id: 'admin',
    label: 'System Admin',
    scope: 'Full grid, policy & simulation control',
  },
];

export default function Navbar({
  activeTab,
  setActiveTab,
  userRole,
  setUserRole,
  isAutoSim,
  onToggleAutoSim,
  alertCount = 0,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const roleMenuRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target)) {
        setRoleMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const navItems = [
    { id: 'home', label: 'Overview', icon: Compass, variant: 'paper' },
    { id: 'dashboard', label: 'Operations', icon: Activity, variant: 'paper', badge: alertCount > 0 ? alertCount : null },
    { id: 'forensics', label: 'Evidence Vault', icon: HardDrive, variant: 'forest' },
    { id: 'simulation', label: 'Attack Studio', icon: Terminal, variant: 'crimson' },
  ];

  const handleNavClick = (tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  const getNavBtnClass = (item) => {
    const isActive = activeTab === item.id;
    if (item.variant === 'crimson') {
      return `btn btn-sm btn-crimson-on-dark ${isActive ? 'is-active' : ''}`;
    }
    if (item.variant === 'forest') {
      return `btn btn-sm btn-forest-on-dark ${isActive ? 'is-active' : ''}`;
    }
    return `btn btn-sm btn-paper-on-dark ${isActive ? 'is-active' : ''}`;
  };

  const currentRoleObj = ROLES.find((r) => r.id === userRole) || ROLES[0];

  return (
    <header className="top-nav">
      <div className="top-nav-inner">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="btn btn-paper-on-dark"
          style={{
            borderColor: 'transparent',
            padding: '0.25rem 0.6rem 0.25rem 0.25rem',
            minHeight: '40px',
            textAlign: 'left',
          }}
          aria-label="AEGISGRID Overview Home"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          >
            <rect x="1" y="1" width="26" height="26" rx="4" stroke="#F6F5F1" strokeWidth="1" />
            <path d="M14 5L21 9V15C21 19.2 17.9 22.3 14 23.5C10.1 22.3 7 19.2 7 15V9L14 5Z" stroke="#F87171" strokeWidth="1.25" />
            <circle cx="14" cy="14" r="2.5" fill="#4ADE80" />
          </svg>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <span
              className="font-display"
              style={{ fontSize: '1.08rem', color: '#F6F5F1', letterSpacing: '0.02em', lineHeight: 1.1 }}
            >
              AEGISGRID
            </span>
            <span
              className="font-mono"
              style={{ fontSize: '0.625rem', color: '#A3ACA6', letterSpacing: '0.09em' }}
            >
              FORENSIC SOC
            </span>
          </div>
        </button>

        {/* Desktop Navigation */}
        <nav className="nav-links-desktop" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={getNavBtnClass(item)}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{item.label}</span>
                {item.badge !== null && item.badge !== undefined && (
                  <span
                    className="font-mono tabular-nums"
                    style={{
                      fontSize: '0.6875rem',
                      padding: '0.05rem 0.35rem',
                      borderRadius: '3px',
                      border: '1px solid #F87171',
                      color: '#F87171',
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Desktop Controls */}
        <div className="nav-controls-desktop">
          <button
            type="button"
            onClick={onToggleAutoSim}
            className={`btn btn-sm ${isAutoSim ? 'btn-forest-on-dark is-active' : 'btn-paper-on-dark'}`}
          >
            <span
              className={`live-dot ${isAutoSim ? 'live-dot-pulse' : ''}`}
              style={{ backgroundColor: isAutoSim ? '#4ADE80' : '#A3ACA6' }}
            />
            {isAutoSim ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
            <span>{isAutoSim ? 'Live Stream' : 'Paused'}</span>
          </button>

          {/* Elevated Role Selector */}
          <div ref={roleMenuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setRoleMenuOpen((prev) => !prev)}
              aria-expanded={roleMenuOpen}
              aria-haspopup="listbox"
              className={`btn btn-sm ${roleMenuOpen ? 'btn-forest-on-dark is-active' : 'btn-forest-on-dark'}`}
              style={{ gap: '0.55rem', paddingLeft: '0.85rem', paddingRight: '0.75rem' }}
            >
              <UserCheck size={14} aria-hidden="true" />
              <span>Role: {currentRoleObj.label}</span>
              <ChevronDown
                size={14}
                aria-hidden="true"
                style={{
                  transform: roleMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform var(--transition-fast)',
                }}
              />
            </button>

            {roleMenuOpen && (
              <div className="role-popover" role="listbox" aria-label="Select Operator Role">
                <div
                  style={{
                    paddingBottom: '0.45rem',
                    borderBottom: '1px solid #262B28',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span className="font-mono" style={{ fontSize: '0.6875rem', color: '#A3ACA6', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    Access Perspective
                  </span>
                </div>

                {ROLES.map((role) => {
                  const isSelected = role.id === userRole;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        setUserRole(role.id);
                        setRoleMenuOpen(false);
                      }}
                      className={`btn ${isSelected ? 'btn-forest-on-dark is-active' : 'btn-paper-on-dark'}`}
                      style={{
                        width: '100%',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        textAlign: 'left',
                        padding: '0.65rem 0.85rem',
                        height: 'auto',
                        whiteSpace: 'normal',
                      }}
                    >
                      <span style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>{role.label}</span>
                        <span style={{ fontSize: '0.7rem', opacity: 0.78, fontWeight: 400 }}>{role.scope}</span>
                      </span>
                      {isSelected && <Check size={15} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.1rem' }} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="btn btn-sm btn-paper-on-dark nav-mobile-toggle"
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          <span>Menu</span>
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="nav-mobile-drawer">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.625rem' }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={getNavBtnClass(item)}
                  style={{ width: '100%', justifyContent: 'flex-start' }}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.625rem',
              paddingTop: '0.75rem',
              borderTop: '1px solid #262B28',
            }}
          >
            <button
              type="button"
              onClick={onToggleAutoSim}
              className={`btn btn-sm ${isAutoSim ? 'btn-forest-on-dark is-active' : 'btn-paper-on-dark'}`}
              style={{ width: '100%' }}
            >
              <span
                className={`live-dot ${isAutoSim ? 'live-dot-pulse' : ''}`}
                style={{ backgroundColor: isAutoSim ? '#4ADE80' : '#A3ACA6' }}
              />
              <span>{isAutoSim ? 'Live Stream (1s)' : 'Stream Paused'}</span>
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <span className="font-mono" style={{ fontSize: '0.6875rem', color: '#A3ACA6', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Active Role
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.45rem' }}>
                {ROLES.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setUserRole(role.id)}
                    className={`btn btn-sm ${userRole === role.id ? 'btn-forest-on-dark is-active' : 'btn-paper-on-dark'}`}
                    style={{ padding: '0.4rem 0.5rem', fontSize: '0.72rem' }}
                  >
                    {role.label.replace('SOC ', '').replace('Forensic ', '').replace('System ', '')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
