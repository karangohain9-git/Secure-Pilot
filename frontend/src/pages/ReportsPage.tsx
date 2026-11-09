import React, { useEffect, useState } from 'react';
import {
  FileDown,
  FileText,
  Shield,
  CheckCircle,
  ExternalLink,
  Calendar,
  Building2,
  Lock,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Scan } from '../types';
import { LoadingSpinner, EmptyState } from '../components/CommonComponents';

export const ReportsPage: React.FC = () => {
  const { business } = useAuth();
  const [scans, setScans] = useState<Scan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchScans = async () => {
      try {
        const data = await api.getScans();
        setScans(data);
      } catch (err) {
        console.error('Error fetching scans for reports:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchScans();
  }, []);

  const handleDownload = (scanId?: number) => {
    const url = api.getPdfDownloadUrl(scanId);
    window.open(url, '_blank');
  };

  return (
    <DashboardLayout
      title="Downloadable Security Reports"
      subtitle="Generate and download actual publication-grade PDF executive reports. Ideal for compliance audits, board meetings, cyber insurance applications, and enterprise vendor reviews."
    >
      <div className="space-y-8">
        {/* Main Report Generation Banner */}
        <div className="bg-navy-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-mono font-medium">
              <FileText className="w-3.5 h-3.5" />
              NIST CSF 2.0 EXECUTIVE REPORT
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-100">
              Generate Comprehensive Posture Report (PDF)
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Consolidates technical scan findings, self-reported questionnaire controls, composite scoring, and prioritized remediation actions into a clean, formatted PDF document.
            </p>
          </div>

          <button
            onClick={() => handleDownload()}
            className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold text-xs uppercase tracking-wider shadow-xl shadow-cyan-600/20 flex items-center gap-2 transition-all flex-shrink-0"
          >
            <FileDown className="w-4 h-4" />
            <span>Generate & Download PDF</span>
          </button>
        </div>

        {/* Report Contents Specification Card */}
        <div className="bg-navy-900/60 border border-slate-800 rounded-xl p-6 shadow-lg">
          <h3 className="text-sm font-bold text-slate-100 mb-4">What's Included in Your Report</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300">
            <div className="p-4 rounded-lg bg-navy-950/70 border border-slate-800 space-y-1.5">
              <span className="font-bold text-cyan-400 block">1. Executive Summary</span>
              <p className="text-slate-400">
                Composite 0-100 score, high-level posture grade, business identity, and assessment date.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-navy-950/70 border border-slate-800 space-y-1.5">
              <span className="font-bold text-cyan-400 block">2. Verified Technical Findings</span>
              <p className="text-slate-400">
                Itemized breakdown of HTTPS, TLS expiry, CSP, HSTS, and SPF/DMARC email defenses with raw technical evidence.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-navy-950/70 border border-slate-800 space-y-1.5">
              <span className="font-bold text-cyan-400 block">3. NIST CSF 2.0 Alignment</span>
              <p className="text-slate-400">
                Categorization across Govern, Identify, Protect, Detect, Respond, and Recover, clearly separating verified facts from self-reported data.
              </p>
            </div>
          </div>
        </div>

        {/* Historical Scans Available for Download */}
        <div className="bg-navy-900/70 border border-slate-800 rounded-xl p-5 shadow-lg">
          <h3 className="text-sm font-bold text-slate-100 mb-4">Historical Scan Report Archives</h3>
          {loading ? (
            <LoadingSpinner message="Loading archives..." />
          ) : scans.length > 0 ? (
            <div className="space-y-2.5">
              {scans.map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-xl bg-navy-950/70 border border-slate-800 flex items-center justify-between text-xs font-mono"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-cyan-400 font-bold">{s.target_url}</span>
                    <span className="text-slate-400">Score: {s.overall_score}/100</span>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-500">{new Date(s.created_at).toLocaleDateString()}</span>
                  </div>
                  <button
                    onClick={() => handleDownload(s.id)}
                    className="flex items-center gap-1.5 px-3 py-1 rounded bg-navy-850 hover:bg-navy-800 border border-slate-700 text-slate-200 text-xs font-semibold transition-colors"
                  >
                    <FileDown className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Download PDF</span>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No scan records found"
              description="Execute a website scan to generate your first technical security report."
              icon={FileText}
            />
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
