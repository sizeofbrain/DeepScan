import React, { useState } from 'react';
import { NavPageId } from '../types/deepscan';
import { SparkBoltIcon } from '../components/icons/SvgIcons';
import { StatusDot } from '../components/common/Primitives';

interface OptimizePageProps {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
}

interface OptimizationTask {
  id: string;
  category: NavPageId;
  title: string;
  description: string;
  safety: string;
}

const TASKS: OptimizationTask[] = [
  {
    id: 'temp-clean',
    category: 'optimize',
    title: 'Clear User Temporary Files',
    description: 'Safely removes unlocked files in %TEMP% without touching user documents or registry keys.',
    safety: 'Safe • Reversible',
  },
  {
    id: 'dns-flush',
    category: 'optimize-network',
    title: 'Flush Windows DNS Resolver Cache',
    description: 'Clears stale DNS records via ipconfig /flushdns to resolve routing and latency hiccups.',
    safety: 'Safe • Zero Downtime',
  },
  {
    id: 'standby-ram',
    category: 'optimize-ram',
    title: 'Trim Idle Background Working Sets',
    description: 'Requests Windows memory manager to trim idle background process working sets.',
    safety: 'Requires Windows Host',
  },
  {
    id: 'debloat-startup',
    category: 'optimize-debloat',
    title: 'Audit Non-Essential Startup Apps',
    description: 'Scans HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run for high-impact startup entries.',
    safety: 'Read-Only Audit',
  },
  {
    id: 'sfc-verify',
    category: 'optimize-tools',
    title: 'System File Integrity Check (SFC)',
    description: 'Schedules Windows System File Checker verification for protected OS binaries.',
    safety: 'Requires Admin Elevation',
  },
];

export const OptimizePage: React.FC<OptimizePageProps> = ({ activePage, onNavigate }) => {
  const [runningId, setRunningId] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, { ok: boolean; message: string }>>({});

  const tabs: Array<{ id: NavPageId; label: string }> = [
    { id: 'optimize', label: 'Optimize' },
    { id: 'optimize-debloat', label: 'Debloat' },
    { id: 'optimize-network', label: 'Network' },
    { id: 'optimize-ram', label: 'RAM' },
    { id: 'optimize-tools', label: 'Tools' },
  ];

  const handleRun = async (taskId: string) => {
    setRunningId(taskId);
    try {
      if (window.deepScanAPI?.runOptimization) {
        const res = await window.deepScanAPI.runOptimization(taskId);
        setResults((prev) => ({ ...prev, [taskId]: { ok: res.ok, message: res.message } }));
      } else {
        setResults((prev) => ({
          ...prev,
          [taskId]: {
            ok: false,
            message: 'Browser preview cannot execute OS-level optimizations. Compile & run the Windows Electron build.',
          },
        }));
      }
    } finally {
      setRunningId(null);
    }
  };

  const visibleTasks =
    activePage === 'optimize'
      ? TASKS
      : TASKS.filter((t) => t.category === activePage);

  return (
    <div className="subpage-container">
      <div className="tab-bar" role="tablist" aria-label="Optimization sections">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activePage === tab.id}
            className={`tab-pill ${activePage === tab.id ? 'active' : ''}`}
            onClick={() => onNavigate(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="subpage-grid-2">
        {visibleTasks.map((task) => {
          const res = results[task.id];
          const isRunning = runningId === task.id;
          return (
            <div className="panel-card" key={task.id}>
              <div className="panel-card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <SparkBoltIcon size={16} color="#10D48E" />
                  <h2 className="panel-card-title">{task.title}</h2>
                </div>
                <span className="sample-badge">{task.safety}</span>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {task.description}
              </p>

              {res && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 11.5,
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: res.ok ? 'rgba(16, 212, 142, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                    border: `1px solid ${res.ok ? 'rgba(16, 212, 142, 0.25)' : 'rgba(245, 158, 11, 0.25)'}`,
                    color: 'var(--text-primary)',
                  }}
                >
                  <StatusDot tone={res.ok ? 'optimal' : 'warning'} />
                  <span>{res.message}</span>
                </div>
              )}

              <div>
                <button
                  type="button"
                  className="ds-btn primary"
                  disabled={isRunning}
                  onClick={() => handleRun(task.id)}
                >
                  {isRunning ? 'Running...' : 'Run Safe Action'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
