import React, { useEffect, useState } from 'react';
import {
  Compass,
  Shield,
  Search,
  Lock,
  Activity,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { LoadingSpinner } from '../components/CommonComponents';
import { api } from '../services/api';

export const NistFrameworkPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.getNistOverview();
        setData(res);
      } catch (err) {
        console.error('Error fetching NIST data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="NIST CSF 2.0">
        <LoadingSpinner message="Calculating NIST CSF 2.0 maturity mappings..." />
      </DashboardLayout>
    );
  }

  const functions = data?.functions || [];

  return (
    <DashboardLayout
      title="NIST Cybersecurity Framework 2.0"
      subtitle="National Institute of Standards and Technology (NIST CSF 2.0) alignment. Groups all scanner findings and policy assessments into the 6 foundational cybersecurity functions."
    >
      <div className="space-y-8">
        {/* Transparent Disclaimer Banner */}
        <div className="p-4 rounded-xl bg-navy-900 border border-cyan-500/30 text-xs text-slate-300 flex items-start gap-3">
          <Compass className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-slate-100 block mb-0.5">Framework Alignment & Prioritization</span>
            <span>
              Secure Pilot maps findings and assessments against NIST CSF 2.0 categories to help small business owners prioritize risk reduction. Secure Pilot does not officially certify or guarantee government regulatory compliance.
            </span>
          </div>
        </div>

        {/* 6 Core Functions Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {functions.map((fn: any) => {
            const score = fn.maturity_score || 0;
            return (
              <div
                key={fn.key}
                className="bg-navy-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between hover:border-slate-700 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono font-bold tracking-wider" style={{ color: fn.color }}>
                      {fn.title}
                    </span>
                    <span className="text-xs font-mono font-extrabold text-slate-200">{score}% Maturity</span>
                  </div>

                  <div className="w-full h-2 bg-navy-950 rounded-full overflow-hidden mb-4 border border-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${score}%`, backgroundColor: fn.color }}
                    />
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed mb-4">{fn.description}</p>

                  {/* Categories list */}
                  <div className="space-y-1.5 pt-3 border-t border-slate-800/60">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-1">
                      Key Categories
                    </span>
                    {fn.categories?.map((cat: any, cIdx: number) => (
                      <div key={cIdx} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                        <span className="font-mono text-cyan-400 text-[10px]">{cat.code}:</span>
                        <span className="truncate">{cat.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Active gaps count */}
                <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Evaluated items: {fn.total_items}</span>
                  <span className={fn.active_gaps?.length > 0 ? 'text-amber-400 font-bold' : 'text-emerald-400'}>
                    {fn.active_gaps?.length} active {fn.active_gaps?.length === 1 ? 'gap' : 'gaps'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};
