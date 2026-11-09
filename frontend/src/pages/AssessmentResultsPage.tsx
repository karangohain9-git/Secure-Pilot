import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileCheck2,
  CheckCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Shield,
  FileDown,
  Sparkles,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { SeverityBadge, NistBadge } from '../components/Badges';
import { LoadingSpinner, EmptyState } from '../components/CommonComponents';
import { api } from '../services/api';

export const AssessmentResultsPage: React.FC = () => {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const data = await api.getAssessmentSummary();
        setSummary(data);
      } catch (err) {
        console.error('Error fetching assessment summary:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Assessment Results">
        <LoadingSpinner message="Evaluating questionnaire analysis..." />
      </DashboardLayout>
    );
  }

  const completionRate = summary?.completion_rate || 0;
  const counts = summary?.counts || { yes: 0, no: 0, partial: 0 };
  const strengths = summary?.strengths || [];
  const attentionAreas = summary?.areas_needing_attention || [];

  return (
    <DashboardLayout
      title="Assessment Analysis & Findings"
      subtitle="Comprehensive breakdown of self-reported cybersecurity policies, identifying key operational strengths and prioritized security gaps."
      action={
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/assessments')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-800 border border-slate-700 hover:border-slate-600 text-slate-300 text-xs font-medium transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Edit Responses</span>
          </button>
          <button
            onClick={() => window.open(api.getPdfDownloadUrl(), '_blank')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold shadow-md transition-all"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Metric Overview Row */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-navy-900 border border-slate-800 rounded-xl p-5 text-center">
            <span className="text-3xl font-extrabold text-cyan-400 font-mono">{completionRate}%</span>
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider block mt-1">Completion Rate</span>
          </div>
          <div className="bg-navy-900 border border-emerald-500/30 rounded-xl p-5 text-center">
            <span className="text-3xl font-extrabold text-emerald-400 font-mono">{counts.yes}</span>
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider block mt-1">Verified Controls</span>
          </div>
          <div className="bg-navy-900 border border-amber-500/30 rounded-xl p-5 text-center">
            <span className="text-3xl font-extrabold text-amber-400 font-mono">{counts.partial}</span>
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider block mt-1">Partial Controls</span>
          </div>
          <div className="bg-navy-900 border border-rose-500/30 rounded-xl p-5 text-center">
            <span className="text-3xl font-extrabold text-rose-400 font-mono">{counts.no}</span>
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider block mt-1">Critical Gaps</span>
          </div>
        </div>

        {/* Priority Gaps Requiring Attention */}
        <div className="bg-navy-900/80 border border-slate-800 rounded-xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Areas Requiring Immediate Attention ({attentionAreas.length})</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Self-Reported Gaps</span>
          </div>

          {attentionAreas.length > 0 ? (
            <div className="space-y-3">
              {attentionAreas.map((area: any, idx: number) => (
                <div key={idx} className="p-4 rounded-xl bg-navy-950/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-200">{area.category}</span>
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={area.risk_level} />
                      <NistBadge fn={area.nist} />
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 font-medium">{area.question}</p>
                  <p className="text-xs text-slate-400 leading-relaxed"><span className="text-slate-300 font-semibold">Impact:</span> {area.business_impact}</p>
                  <div className="p-2.5 rounded-lg bg-cyan-950/20 border border-cyan-500/20 text-cyan-300 text-xs font-mono">
                    <span className="font-bold">Recommended Action:</span> {area.recommendation}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="All evaluated controls are in place!"
              description="No immediate policy or operational vulnerabilities were self-reported."
              icon={CheckCircle}
            />
          )}
        </div>

        {/* Operational Strengths */}
        {strengths.length > 0 && (
          <div className="bg-navy-900/50 border border-slate-800 rounded-xl p-6 shadow-xl">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-4">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>Demonstrated Organizational Strengths ({strengths.length})</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {strengths.map((str: any, idx: number) => (
                <div key={idx} className="p-3.5 rounded-lg bg-navy-950/50 border border-emerald-500/20 flex items-start gap-2.5">
                  <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-semibold text-slate-200 block">{str.category}</span>
                    <span className="text-[11px] text-slate-400">{str.question}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
