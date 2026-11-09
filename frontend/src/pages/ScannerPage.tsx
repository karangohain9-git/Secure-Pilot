import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Radar,
  ArrowRight,
  Shield,
  History,
  AlertCircle,
  CheckCircle,
  ExternalLink,
  Lock,
  Globe,
  Clock,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Scan } from '../types';
import { LoadingSpinner, EmptyState } from '../components/CommonComponents';

export const ScannerPage: React.FC = () => {
  const { business } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [url, setUrl] = useState(business?.website_url || '');
  const [scanning, setScanning] = useState(false);
  const [scanStep, setScanStep] = useState('');
  const [pastScans, setPastScans] = useState<Scan[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState('');

  const fetchScans = async () => {
    try {
      const scans = await api.getScans();
      setPastScans(scans);
    } catch (err) {
      console.error('Error fetching past scans:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchScans();
  }, []);

  const handleStartScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    let target = url.trim();
    if (!target) {
      setError('Please enter a valid website URL or domain name.');
      return;
    }

    setScanning(true);
    setScanStep('1/6: Validating target URL against SSRF security policies...');

    try {
      setTimeout(() => setScanStep('2/6: Verifying HTTPS support and 301 redirection...'), 600);
      setTimeout(() => setScanStep('3/6: Inspecting TLS/SSL peer certificate and expiry...'), 1200);
      setTimeout(() => setScanStep('4/6: Auditing security headers (HSTS, CSP, X-Frame-Options)...'), 1800);
      setTimeout(() => setScanStep('5/6: Querying DNS nameservers and SPF/DMARC records...'), 2400);

      const result = await api.runScan(target);
      showToast(`Scan complete for ${result.target_url}! Score: ${result.overall_score}/100`, 'success');
      navigate(`/scanner/results/${result.id}`);
    } catch (err: any) {
      setError(err.message || 'Scan failed to execute.');
      showToast(err.message || 'Scan execution error', 'error');
    } finally {
      setScanning(false);
    }
  };

  return (
    <DashboardLayout
      title="Website Security Scanner"
      subtitle="Safe, non-invasive automated health checks. Evaluates public HTTPS, SSL/TLS, headers, DNS, and SPF/DMARC email defenses without invasive penetration techniques."
    >
      <div className="space-y-8">
        {/* Scanner Input Hero Card */}
        <div className="bg-navy-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-mono font-medium mb-4">
              <Radar className="w-3.5 h-3.5 animate-pulse" />
              NON-INVASIVE PUBLIC HEALTH CHECK
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-100 mb-2">
              Assess Your Public Website Resilience
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mb-6 leading-relaxed">
              Enter any domain or website URL. Secure Pilot verifies encryption standards, certificates, email spoofing protections, and missing defensive headers.
            </p>

            {error && (
              <div className="mb-5 p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleStartScan} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Globe className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    value={url}
                    disabled={scanning}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://yourcompany.com"
                    className="w-full pl-10 pr-4 py-3 bg-navy-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-colors font-mono"
                  />
                </div>
                <button
                  type="submit"
                  disabled={scanning}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-navy-950 font-bold text-xs tracking-wider uppercase transition-all shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 disabled:opacity-60 flex-shrink-0"
                >
                  {scanning ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-navy-950 border-t-transparent rounded-full animate-spin" />
                      <span>Scanning...</span>
                    </>
                  ) : (
                    <>
                      <span>Start Health Check</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              {scanning && (
                <div className="mt-3 p-3 rounded-lg bg-navy-950 border border-cyan-500/30 text-cyan-300 font-mono text-xs flex items-center gap-2 animate-pulse">
                  <div className="w-2 h-2 rounded-full bg-cyan-400" />
                  <span>{scanStep}</span>
                </div>
              )}
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-[11px] text-slate-400 font-mono">
              <span className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-cyan-400" />
                SSRF Protected
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-cyan-400" />
                Zero Payload Execution
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-cyan-400" />
                NIST CSF 2.0 Tagged
              </span>
            </div>
          </div>
        </div>

        {/* Scan History Table */}
        <div className="bg-navy-900/70 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <History className="w-4 h-4 text-cyan-400" />
              <span>Historical Scan Records</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">{pastScans.length} scans recorded</span>
          </div>

          {loadingHistory ? (
            <LoadingSpinner message="Loading scan records..." />
          ) : pastScans.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-mono uppercase text-[10px]">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Target Domain</th>
                    <th className="py-2.5 px-3">Score</th>
                    <th className="py-2.5 px-3">Passed</th>
                    <th className="py-2.5 px-3">Warnings</th>
                    <th className="py-2.5 px-3">Failed</th>
                    <th className="py-2.5 px-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {pastScans.map((scan) => (
                    <tr key={scan.id} className="hover:bg-navy-800/40 transition-colors">
                      <td className="py-3 px-3 font-mono text-slate-400 whitespace-nowrap">
                        {new Date(scan.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-200 font-mono">
                        {scan.target_url}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-bold font-mono text-xs px-2 py-0.5 rounded ${
                            scan.overall_score >= 80
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                              : scan.overall_score >= 60
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {scan.overall_score}/100
                        </span>
                      </td>
                      <td className="py-3 px-3 text-emerald-400 font-mono">
                        {scan.passed_count}
                      </td>
                      <td className="py-3 px-3 text-amber-400 font-mono">
                        {scan.warning_count}
                      </td>
                      <td className="py-3 px-3 text-rose-400 font-mono">
                        {scan.failed_count}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => navigate(`/scanner/results/${scan.id}`)}
                          className="px-3 py-1 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-xs font-semibold"
                        >
                          View Results
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No previous scans found"
              description="Enter your website URL above to initiate your first security assessment."
              icon={Radar}
            />
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
