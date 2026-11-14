import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  Radar,
  FileCheck2,
  Sparkles,
  Flame,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Activity,
  CheckCircle,
  ExternalLink,
  RefreshCw,
  FileDown
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ScoreGauge } from '../components/ScoreGauge';
import { MetricCard, LoadingSpinner, EmptyState } from '../components/CommonComponents';
import { SeverityBadge, StatusBadge, NistBadge } from '../components/Badges';
import { SubscriptionCard } from '../components/SubscriptionCard';
import { api } from '../services/api';
import { DashboardOverview } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';

export const DashboardPage: React.FC = () => {
  const { business } = useAuth();
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  const fetchOverview = async () => {
    try {
      const res = await api.getDashboardOverview();
      setData(res);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchOverview();
  };

  if (loading) {
    return (
      <DashboardLayout title="Security Dashboard">
        <LoadingSpinner message="Calculating security posture score..." />
      </DashboardLayout>
    );
  }

  const overallScore = data?.overall_score || 0;
  const criticalCount = data?.critical_findings_count || 0;
  const highCount = data?.high_findings_count || 0;
  const assessmentPct = data?.assessment_completion_percent || 0;

  return (
    <DashboardLayout
      title="Security Dashboard"
      subtitle={`Cybersecurity posture overview for ${business?.name || 'your business'}. Real-time composite scoring and prioritized remediations.`}
      action={
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-800 border border-slate-700 hover:border-slate-600 text-slate-300 text-xs font-medium transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => window.open(api.getPdfDownloadUrl(), '_blank')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-semibold shadow-md transition-all"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Metric Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Gauge Card */}
          <div className="bg-navy-900/80 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col items-center justify-center">
            <ScoreGauge score={overallScore} size={110} strokeWidth={9} label="Composite Posture" />
          </div>

          <MetricCard
            title="Critical & High Risks"
            value={criticalCount + highCount}
            subtitle={`${criticalCount} critical, ${highCount} high severity risks requiring action`}
            icon={AlertTriangle}
            iconColor={criticalCount > 0 ? 'text-rose-400' : 'text-amber-400'}
            trend={criticalCount > 0 ? 'Needs Attention' : 'Healthy'}
            trendPositive={criticalCount === 0}
          />

          <MetricCard
            title="Policy Assessment"
            value={`${assessmentPct}%`}
            subtitle="NIST CSF 2.0 operational questionnaire completion"
            icon={FileCheck2}
            iconColor="text-emerald-400"
            trend={assessmentPct >= 80 ? 'Completed' : 'In Progress'}
            trendPositive={assessmentPct >= 80}
          />

          <MetricCard
            title="Website Status"
            value={data?.website_status === 'SECURE' ? 'Protected' : (data?.website_status === 'ATTENTION' ? 'Warnings' : 'Not Scanned')}
            subtitle={data?.latest_scan ? `Last check: ${data.latest_scan.target_url}` : 'No public scan initiated yet'}
            icon={Radar}
            iconColor="text-cyan-400"
          />
        </div>

        {/* Charts & Quick Action Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trend Chart (2 cols) */}
          <div className="lg:col-span-2 bg-navy-900/70 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-cyan-400" />
                  <span>Security Posture Trend</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Historical improvement across successive assessments</p>
              </div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Score History
              </span>
            </div>

            <div className="h-60 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.score_history || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#00E5FF" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis dataKey="date" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="#64748B" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0B1120', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                    itemStyle={{ color: '#00E5FF' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#00E5FF"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#scoreGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right-Hand Column: Subscription Card & Quick Actions */}
          <div className="space-y-6 flex flex-col">
            {/* Modern Compact Subscription & Payment Gateway Card */}
            <SubscriptionCard />

            {/* Quick Actions Panel */}
            <div className="bg-navy-900/70 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-100 mb-1">Quick Actions</h3>
                <p className="text-xs text-slate-400 mb-4">Fast shortcuts to core cybersecurity modules</p>

                <div className="space-y-2.5">
                  <button
                    onClick={() => navigate('/scanner')}
                    className="w-full p-3 rounded-lg bg-navy-800/80 border border-slate-700/70 hover:border-cyan-500/50 flex items-center justify-between text-left transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <Radar className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
                      <div>
                        <div className="text-xs font-semibold text-slate-200">Launch Website Scan</div>
                        <div className="text-[10px] text-slate-400">Evaluate TLS, headers, DNS & SPF</div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors" />
                  </button>

                  <button
                    onClick={() => navigate('/assessments')}
                    className="w-full p-3 rounded-lg bg-navy-800/80 border border-slate-700/70 hover:border-emerald-500/50 flex items-center justify-between text-left transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <FileCheck2 className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                      <div>
                        <div className="text-xs font-semibold text-slate-200">Policy Assessment</div>
                        <div className="text-[10px] text-slate-400">MFA, backups & employee training</div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-400 transition-colors" />
                  </button>

                  <button
                    onClick={() => navigate('/assistant')}
                    className="w-full p-3 rounded-lg bg-navy-800/80 border border-slate-700/70 hover:border-sky-500/50 flex items-center justify-between text-left transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <Sparkles className="w-4 h-4 text-sky-400 group-hover:scale-110 transition-transform" />
                      <div>
                        <div className="text-xs font-semibold text-slate-200">Ask AI Cybersecurity Advisor</div>
                        <div className="text-[10px] text-slate-400">Contextual remediation & policy drafts</div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-400 transition-colors" />
                  </button>

                  <button
                    onClick={() => navigate('/incidents')}
                    className="w-full p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 hover:border-rose-500/60 flex items-center justify-between text-left transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <Flame className="w-4 h-4 text-rose-400 group-hover:scale-110 transition-transform" />
                      <div>
                        <div className="text-xs font-semibold text-rose-200">Emergency Incident Playbooks</div>
                        <div className="text-[10px] text-rose-300/70">Compromised email, ransomware, wire fraud</div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-rose-400" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Priority Action Items Table */}
        <div className="bg-navy-900/70 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Priority Remediation Roadmap</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Issues ranked strictly by financial, operational, and customer trust impact
              </p>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              {data?.priority_actions?.length || 0} active recommendations
            </span>
          </div>

          {data?.priority_actions && data.priority_actions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-mono uppercase text-[10px]">
                    <th className="py-2.5 px-3">Severity</th>
                    <th className="py-2.5 px-3">Finding / Gap</th>
                    <th className="py-2.5 px-3">Potential Business Impact</th>
                    <th className="py-2.5 px-3">Recommended Fix</th>
                    <th className="py-2.5 px-3">NIST</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data.priority_actions.map((act) => (
                    <tr key={act.id} className="hover:bg-navy-800/40 transition-colors">
                      <td className="py-3 px-3">
                        <SeverityBadge severity={act.severity} />
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-200 max-w-xs">
                        {act.title}
                      </td>
                      <td className="py-3 px-3 text-slate-400 max-w-sm">
                        {act.impact || 'Misconfiguration increases vulnerability to automated attacks.'}
                      </td>
                      <td className="py-3 px-3 text-cyan-300 max-w-sm font-mono text-[11px]">
                        {act.remediation || 'Review and apply recommended configuration.'}
                      </td>
                      <td className="py-3 px-3">
                        <NistBadge fn={act.nist_function || 'PROTECT'} />
                      </td>
                      <td className="py-3 px-3 text-right">
                        {act.type === 'TECHNICAL_VULNERABILITY' ? (
                          <button
                            onClick={() => navigate('/scanner')}
                            className="px-2.5 py-1 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-[11px] font-semibold"
                          >
                            Inspect
                          </button>
                        ) : (
                          <button
                            onClick={() => navigate('/assessments')}
                            className="px-2.5 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[11px] font-semibold"
                          >
                            Update
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No critical vulnerabilities detected"
              description="Your baseline security posture is resilient. Continue running periodic checks and monitoring certificate expiration."
              icon={CheckCircle}
            />
          )}
        </div>

        {/* Recent Activity Audit Trail */}
        {data?.recent_activity && data.recent_activity.length > 0 && (
          <div className="bg-navy-900/50 border border-slate-800 rounded-xl p-5 shadow-lg">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <span>Audit Trail & Activity Log</span>
            </h3>
            <div className="space-y-2">
              {data.recent_activity.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between text-xs py-2 px-3 rounded-lg bg-navy-850/60 border border-slate-800/80"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[10px] text-cyan-400 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20">
                      {act.action}
                    </span>
                    <span className="text-slate-300">{act.details}</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">{act.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
