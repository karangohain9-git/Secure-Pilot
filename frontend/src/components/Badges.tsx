import React from 'react';
import { FindingSeverity, FindingStatus, NistFunction } from '../types';

export const SeverityBadge: React.FC<{ severity: FindingSeverity }> = ({ severity }) => {
  const styles: Record<FindingSeverity, string> = {
    CRITICAL: 'bg-red-500/10 text-red-400 border-red-500/30',
    HIGH: 'bg-orange-500/10 text-orange-400 border-orange-500/30',
    MEDIUM: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    LOW: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    INFORMATIONAL: 'bg-slate-500/10 text-slate-400 border-slate-500/30',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold tracking-wide uppercase border ${
        styles[severity] || styles.INFORMATIONAL
      }`}
    >
      {severity}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: FindingStatus }> = ({ status }) => {
  const styles: Record<FindingStatus, string> = {
    PASS: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    FAIL: 'bg-red-500/10 text-red-400 border-red-500/30',
    WARNING: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    UNKNOWN: 'bg-slate-500/10 text-slate-400 border-slate-500/30',
    NOT_APPLICABLE: 'bg-slate-700/20 text-slate-400 border-slate-700',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold tracking-wide uppercase border ${
        styles[status] || styles.UNKNOWN
      }`}
    >
      {status === 'PASS' && '● '}
      {status === 'FAIL' && '▲ '}
      {status === 'WARNING' && '◆ '}
      {status}
    </span>
  );
};

export const NistBadge: React.FC<{ fn: NistFunction | string }> = ({ fn }) => {
  const colors: Record<string, string> = {
    GOVERN: 'border-blue-500/40 text-blue-400 bg-blue-500/10',
    IDENTIFY: 'border-cyan-500/40 text-cyan-400 bg-cyan-500/10',
    PROTECT: 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10',
    DETECT: 'border-amber-500/40 text-amber-400 bg-amber-500/10',
    RESPOND: 'border-rose-500/40 text-rose-400 bg-rose-500/10',
    RECOVER: 'border-purple-500/40 text-purple-400 bg-purple-500/10',
  };

  const style = colors[fn.toUpperCase()] || 'border-slate-500/40 text-slate-400 bg-slate-500/10';

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-medium border ${style}`}>
      NIST {fn.toUpperCase()}
    </span>
  );
};
