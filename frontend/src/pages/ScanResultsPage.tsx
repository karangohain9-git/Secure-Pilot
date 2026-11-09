import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Radar,
  ArrowLeft,
  CheckCircle,
  AlertTriangle,
  XCircle,
  FileDown,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Check,
  Terminal,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ScoreGauge } from '../components/ScoreGauge';
import { SeverityBadge, StatusBadge, NistBadge } from '../components/Badges';
import { LoadingSpinner } from '../components/CommonComponents';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Scan, ScanFinding } from '../types';

export const ScanResultsPage: React.FC = () => {
  const { scanId } = useParams<{ scanId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [scan, setScan] = useState<Scan | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'FAIL' | 'WARNING' | 'PASS'>('ALL');
  const [expandedFinding, setExpandedFinding] = useState<number | null>(null);
  const [reverifyingId, setReverifyingId] = useState<number | null>(null);

  const fetchScanDetails = async () => {
    if (!scanId) return;
    try {
      const data = await api.getScan(scanId);
      setScan(data);
    } catch (err: any) {
      showToast(err.message || 'Error loading scan details.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScanDetails();
  }, [scanId]);

  const handleMarkResolved = async (finding: ScanFinding) => {
    try {
      const newStatus = finding.verification_status === 'RESOLVED_BY_USER' ? 'UNVERIFIED' : 'RESOLVED_BY_USER';
      await api.updateFindingStatus(finding.id, newStatus);
      showToast(
        newStatus === 'RESOLVED_BY_USER'
          ? `Marked "${finding.check_name}" as resolved by user.`
          : `Marked "${finding.check_name}" as active.`,
        'info'
      );
      fetchScanDetails();
    } catch (err: any) {
      showToast(err.message || 'Failed to update finding status.', 'error');
    }
  };

  const handleReverify = async (findingId: number) => {
    setReverifyingId(findingId);
    try {
      const res = await api.reverifyFinding(findingId);
      if (res.verified_resolved) {
        showToast(res.message, 'success');
      } else {
        showToast(res.message, 'warning');
      }
      fetchScanDetails();
    } catch (err: any) {
      showToast(err.message || 'Re-verification error.', 'error');
    } finally {
      setReverifyingId(null);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Scan Results">
        <LoadingSpinner message="Retrieving scan findings..." />
      </DashboardLayout>
    );
  }

  if (!scan) {
    return (
      <DashboardLayout title="Scan Results">
        <div className="text-center py-16">
          <p className="text-sm text-slate-400">Scan not found or access denied.</p>
          <button
            onClick={() => navigate('/scanner')}
            className="mt-4 px-4 py-2 rounded-lg bg-navy-800 text-xs font-semibold text-slate-200"
          >
            Back to Scanner
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const filteredFindings = (scan.findings || []).filter((f) => {
    if (filter === 'ALL') return true;
    return f.status === filter;
  });

  return (
    <DashboardLayout
      title="Scan Results"
      subtitle={`Assessed: ${scan.target_url} • Timestamp: ${new Date(scan.created_at).toLocaleString()}`}
      action={
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/scanner')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-800 border border-slate-700 hover:border-slate-600 text-slate-300 text-xs font-medium transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>New Scan</span>
          </button>
          <button
            onClick={() => window.open(api.getPdfDownloadUrl(scan.id), '_blank')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-semibold shadow-md transition-all"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Download Report PDF</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Executive Overview Header Card */}
        <div className="bg-navy-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <ScoreGauge score={scan.overall_score} size={120} strokeWidth={10} label="Website Posture" />
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-slate-400">Target Assessed</div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-100 font-mono mt-0.5">{scan.target_url}</h2>
              <p className="text-xs text-slate-400 mt-1">
                Duration: <span className="font-mono text-cyan-400">{scan.scan_duration_ms}ms</span> • Checks performed:{' '}
                <span className="font-mono text-slate-200">{scan.findings.length}</span>
              </p>
            </div>
          </div>

          {/* Quick Counter Badges */}
          <div className="grid grid-cols-3 gap-3 w-full md:w-auto">
            <div className="bg-navy-950 border border-emerald-500/30 p-3 rounded-xl text-center">
              <span className="text-2xl font-extrabold text-emerald-400 font-mono">{scan.passed_count}</span>
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mt-0.5">Passed</span>
            </div>
            <div className="bg-navy-950 border border-amber-500/30 p-3 rounded-xl text-center">
              <span className="text-2xl font-extrabold text-amber-400 font-mono">{scan.warning_count}</span>
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mt-0.5">Warnings</span>
            </div>
            <div className="bg-navy-950 border border-rose-500/30 p-3 rounded-xl text-center">
              <span className="text-2xl font-extrabold text-rose-400 font-mono">{scan.failed_count}</span>
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mt-0.5">Failed</span>
            </div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            {(['ALL', 'FAIL', 'WARNING', 'PASS'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide uppercase transition-all ${
                  filter === st
                    ? 'bg-cyan-500 text-navy-950 font-bold shadow-md shadow-cyan-500/20'
                    : 'bg-navy-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {st === 'ALL' ? 'All Findings' : st}
              </button>
            ))}
          </div>
          <span className="text-xs font-mono text-slate-400">
            Showing {filteredFindings.length} of {scan.findings.length} findings
          </span>
        </div>

        {/* Findings List */}
        <div className="space-y-4">
          {filteredFindings.map((finding) => {
            const isExpanded = expandedFinding === finding.id;
            const isReverifying = reverifyingId === finding.id;

            return (
              <div
                key={finding.id}
                className="bg-navy-900/80 border border-slate-800 rounded-xl overflow-hidden shadow-lg transition-all hover:border-slate-700/80"
              >
                {/* Header row */}
                <div
                  onClick={() => setExpandedFinding(isExpanded ? null : finding.id)}
                  className="p-4 sm:p-5 flex items-center justify-between cursor-pointer select-none gap-4"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <StatusBadge status={finding.status} />
                    <SeverityBadge severity={finding.severity} />
                    <span className="text-sm font-bold text-slate-200 truncate">{finding.check_name}</span>
                    <NistBadge fn={finding.nist_function} />
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    {finding.verification_status === 'RESOLVED_BY_USER' && (
                      <span className="hidden sm:inline text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        Resolved by Owner
                      </span>
                    )}
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </div>

                {/* Expanded details */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-2 border-t border-slate-800/80 space-y-4 bg-navy-950/40 text-xs">
                    <div>
                      <span className="font-semibold text-slate-300 block mb-1">Description</span>
                      <p className="text-slate-400 leading-relaxed">{finding.description}</p>
                    </div>

                    {finding.technical_evidence && (
                      <div>
                        <span className="font-semibold text-slate-300 flex items-center gap-1.5 mb-1.5">
                          <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Technical Evidence</span>
                        </span>
                        <div className="p-3 rounded-lg bg-navy-950 border border-slate-800 font-mono text-[11px] text-cyan-300 overflow-x-auto">
                          {finding.technical_evidence}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {finding.business_impact && (
                        <div className="p-3.5 rounded-lg bg-navy-900/80 border border-slate-800">
                          <span className="font-semibold text-slate-200 block mb-1">Business Impact</span>
                          <p className="text-slate-400 leading-relaxed">{finding.business_impact}</p>
                        </div>
                      )}

                      {finding.remediation && (
                        <div className="p-3.5 rounded-lg bg-cyan-950/20 border border-cyan-500/20">
                          <span className="font-semibold text-cyan-300 block mb-1">Recommended Remediation</span>
                          <p className="text-slate-300 leading-relaxed font-mono text-[11px]">{finding.remediation}</p>
                        </div>
                      )}
                    </div>

                    {/* Action Bar */}
                    <div className="pt-3 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-[11px] text-slate-400 font-mono">
                        NIST Category: <span className="text-slate-300">{finding.nist_category}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Ask AI button */}
                        <button
                          onClick={() => navigate(`/assistant?q=${encodeURIComponent(`How do I fix ${finding.check_name}?`)}`)}
                          className="px-3 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 text-xs font-semibold transition-all"
                        >
                          Ask AI Advisor
                        </button>

                        {/* Mark resolved by user */}
                        <button
                          onClick={() => handleMarkResolved(finding)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                            finding.verification_status === 'RESOLVED_BY_USER'
                              ? 'bg-slate-800 border-slate-700 text-slate-300'
                              : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                          }`}
                        >
                          {finding.verification_status === 'RESOLVED_BY_USER'
                            ? 'Mark as Active'
                            : 'Mark Resolved (Self-Reported)'}
                        </button>

                        {/* Technical Re-verification */}
                        <button
                          onClick={() => handleReverify(finding.id)}
                          disabled={isReverifying}
                          className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 text-xs font-bold transition-all shadow-md flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isReverifying ? 'animate-spin' : ''}`} />
                          <span>{isReverifying ? 'Verifying Live...' : 'Technically Re-Verify'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};
