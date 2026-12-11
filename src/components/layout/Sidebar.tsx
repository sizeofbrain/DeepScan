import React, { useState } from 'react';
import { NavPageId, ThemeId } from '../../types/deepscan';
import {
  ActivityPulseIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  GridFourIcon,
  SlidersBarsIcon,
  ThemeSwatchIcon,
  UserAvatarSvg,
} from '../icons/SvgIcons';

interface SidebarProps {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
}

const THEME_OPTIONS: Array<{ id: ThemeId; label: string; primary: string; secondary: string }> = [
  { id: 'neos-noir', label: "Neo's Noir", primary: '#10D48E', secondary: '#1A2421' },
  { id: 'obsidian-cyan', label: 'Obsidian Cyan', primary: '#22D3EE', secondary: '#14222D' },
  { id: 'deep-emerald', label: 'Deep Emerald', primary: '#34D399', secondary: '#10241B' },
];

const INTELLIGENCE_ITEMS: Array<[NavPageId, string]> = [
  ['hardware-explorer', 'Hardware'],
  ['devices', 'Devices'],
  ['sensors', 'Sensors'],
  ['driver-intelligence', 'Drivers'],
  ['diagnostics', 'Diagnostics'],
  ['stress-tests', 'Stress Tests'],
  ['storage-health', 'Storage Health'],
  ['network-analyzer', 'Network'],
  ['processes', 'Processes'],
  ['kernel-system', 'Event Timeline'],
  ['digital-components', 'Digital Components'],
  ['root-cause', 'Root Cause'],
  ['failure-prediction', 'Predictions'],
  ['repair-center', 'Repair Center'],
  ['benchmark-lab', 'Benchmark Lab'],
  ['system-changes', 'System Changes'],
  ['security-center', 'Security'],
  ['reports', 'Reports'],
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  theme,
  onThemeChange,
}) => {
  const [myPcExpanded, setMyPcExpanded] = useState(false);
  const [optimizeExpanded, setOptimizeExpanded] = useState(true);
  const [intelExpanded, setIntelExpanded] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);

  const currentTheme = THEME_OPTIONS.find((t) => t.id === theme) || THEME_OPTIONS[0];

  const isMyPcActive = activePage === 'mypc' || activePage.startsWith('mypc-');
  const isOptimizeActive = activePage === 'optimize' || activePage.startsWith('optimize-');
  const isIntelActive = INTELLIGENCE_ITEMS.some(([id]) => id === activePage);

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar-top">
        <div className="brand-row">
          <span className="brand-name">DeepScan</span>
          <span className="beta-pill">beta</span>
        </div>

        <button
          type="button"
          className={`home-nav-pill ${activePage === 'home' ? '' : 'inactive'}`}
          onClick={() => onNavigate('home')}
        >
          <UserAvatarSvg size={22} />
          <span>Home</span>
        </button>

        <div>
          <div className="nav-section-label">MAIN</div>
          <nav className="nav-group">
            {/* My PC */}
            <button
              type="button"
              className={`nav-item-btn ${isMyPcActive ? 'active' : ''}`}
              onClick={() => {
                setMyPcExpanded((prev) => !prev);
                onNavigate('mypc');
              }}
              aria-expanded={myPcExpanded}
            >
              <span className="nav-item-left">
                <GridFourIcon size={15} color={isMyPcActive ? '#10D48E' : '#8C92A3'} />
                <span>My PC</span>
              </span>
              {myPcExpanded ? (
                <ChevronUpIcon size={12} color="#8C92A3" />
              ) : (
                <ChevronDownIcon size={12} color="#8C92A3" />
              )}
            </button>

            {myPcExpanded && (
              <div className="submenu-list">
                {(
                  [
                    ['mypc', 'Overview'],
                    ['mypc-processor', 'Processor'],
                    ['mypc-ram', 'RAM'],
                    ['mypc-storage', 'Storage'],
                    ['mypc-gpu', 'Video Card'],
                    ['mypc-network', 'Network'],
                  ] as Array<[NavPageId, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`submenu-item-btn ${activePage === id ? 'active' : ''}`}
                    onClick={() => onNavigate(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {/* Optimize */}
            <button
              type="button"
              className={`nav-item-btn ${isOptimizeActive ? 'active' : ''}`}
              onClick={() => {
                setOptimizeExpanded((prev) => !prev);
                onNavigate('optimize');
              }}
              aria-expanded={optimizeExpanded}
            >
              <span className="nav-item-left">
                <SlidersBarsIcon size={15} color={isOptimizeActive ? '#10D48E' : '#8C92A3'} />
                <span>Optimize</span>
              </span>
              {optimizeExpanded ? (
                <ChevronUpIcon size={12} color="#8C92A3" />
              ) : (
                <ChevronDownIcon size={12} color="#8C92A3" />
              )}
            </button>

            {optimizeExpanded && (
              <div className="submenu-list">
                {(
                  [
                    ['optimize', 'Optimize'],
                    ['optimize-debloat', 'Debloat'],
                    ['optimize-network', 'Network'],
                    ['optimize-ram', 'RAM'],
                    ['optimize-tools', 'Tools'],
                  ] as Array<[NavPageId, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`submenu-item-btn ${activePage === id ? 'active' : ''}`}
                    onClick={() => onNavigate(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {/* Intelligence (collapsible, collapsed by default to match reference) */}
            <button
              type="button"
              className={`nav-item-btn ${isIntelActive ? 'active' : ''}`}
              onClick={() => setIntelExpanded((prev) => !prev)}
              aria-expanded={intelExpanded}
            >
              <span className="nav-item-left">
                <ActivityPulseIcon size={15} color={isIntelActive ? '#10D48E' : '#8C92A3'} />
                <span>Intelligence</span>
              </span>
              {intelExpanded ? (
                <ChevronUpIcon size={12} color="#8C92A3" />
              ) : (
                <ChevronDownIcon size={12} color="#8C92A3" />
              )}
            </button>

            {intelExpanded && (
              <div className="submenu-list">
                {INTELLIGENCE_ITEMS.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`submenu-item-btn ${activePage === id ? 'active' : ''}`}
                    onClick={() => onNavigate(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </nav>
        </div>
      </div>

      <div className="sidebar-bottom">
        {/* Theme Selector */}
        <div
          className="theme-selector-card"
          role="button"
          tabIndex={0}
          aria-haspopup="listbox"
          aria-expanded={themeMenuOpen}
          onClick={() => setThemeMenuOpen((o) => !o)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setThemeMenuOpen((o) => !o);
            }
          }}
        >
          <div className="theme-label">Themes</div>
          <div className="theme-value-row">
            <span className="theme-value-left">
              <span>{currentTheme.label}</span>
              <ThemeSwatchIcon primary={currentTheme.primary} secondary={currentTheme.secondary} size={13} />
            </span>
            <ChevronDownIcon size={12} color="#8C92A3" />
          </div>

          {themeMenuOpen && (
            <div className="theme-dropdown" role="listbox" onClick={(e) => e.stopPropagation()}>
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={opt.id === theme}
                  className={`theme-option ${opt.id === theme ? 'selected' : ''}`}
                  onClick={() => {
                    onThemeChange(opt.id);
                    setThemeMenuOpen(false);
                  }}
                >
                  <span>{opt.label}</span>
                  <ThemeSwatchIcon primary={opt.primary} secondary={opt.secondary} size={13} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Support Card */}
        <div className="support-sidebar-card">
          <div className="support-sidebar-title">Need help?</div>
          <div className="support-sidebar-sub">24/7 assistance available</div>
          <button
            type="button"
            className="support-cta-btn"
            onClick={() => onNavigate('support')}
          >
            Talk to a professional
          </button>
        </div>
      </div>
    </aside>
  );
};
