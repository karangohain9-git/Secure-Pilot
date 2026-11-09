import React, { useState, useEffect } from 'react';
import {
  Activity,
  Plus,
  RefreshCw,
  Bell,
  CheckCircle,
  AlertTriangle,
  Clock,
  Shield,
  ArrowRight,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { MonitoringTarget, MonitoringAlert } from '../types';
import { LoadingSpinner, EmptyState, Modal } from '../components/CommonComponents';

export const MonitoringPage: React.FC = () => {
  const { showToast } = useToast();
  const [targets, setTargets] = useState<MonitoringTarget[]>([]);
  const [alerts, setAlerts] = useState<MonitoringAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [recheckingId, setRecheckingId] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [newUrl, setNewUrl] = useState('');
  const [interval, setInterval] = useState(24);

  const fetchData = async () => {
    try {
      const [tList, aList] = await Promise.all([
        api.getMonitoringTargets(),
        api.getMonitoringAlerts(),
      ]);
      setTargets(tList);
      setAlerts(aList);
    } catch (err: any) {
      showToast(err.message || 'Error loading monitoring targets.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;

    try {
      await api.addMonitoringTarget({
        target_url: newUrl.trim(),
        check_interval_hours: interval,
      });
      showToast(`Added ${newUrl} to continuous monitoring schedule.`, 'success');
      setModalOpen(false);
      setNewUrl('');
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Error adding monitoring target.', 'error');
    }
  };

  const handleRecheck = async (targetId: number) => {
    setRecheckingId(targetId);
    try {
      const res = await api.triggerRecheck(targetId);
      showToast(`Re-check complete for ${res.target_url}. Score: ${res.new_score}/100`, 'success');
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Error running check.', 'error');
    } finally {
      setRecheckingId(null);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Continuous Monitoring">
        <LoadingSpinner message="Loading monitoring schedules and alerts..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Continuous Monitoring & Alerts"
      subtitle="Scheduled background health re-checks. Automatically tracks certificate expiration dates, DNS shifts, header alterations, and triggers notifications on score degradation."
      action={
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-xs uppercase tracking-wider transition-all shadow-md"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Monitored Domain</span>
        </button>
      }
    >
      <div className="space-y-8">
        {/* Monitored Targets List */}
        <div className="bg-navy-900/80 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <span>Monitored Domains & Schedules</span>
            </h3>
            <span className="text-xs font-mono text-slate-400">{targets.length} active monitors</span>
          </div>

          {targets.length > 0 ? (
            <div className="space-y-3">
              {targets.map((t) => (
                <div
                  key={t.id}
                  className="p-4 rounded-xl bg-navy-950/70 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-100 font-mono">{t.target_url}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        {t.last_status || 'ACTIVE'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 flex items-center gap-4">
                      <span>Interval: Every {t.check_interval_hours} hours</span>
                      <span>•</span>
                      <span>
                        Last Check:{' '}
                        {t.last_check_at ? new Date(t.last_check_at).toLocaleString() : 'Pending first cycle'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                    {t.last_score !== null && t.last_score !== undefined && (
                      <span className="font-mono text-sm font-bold text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded border border-cyan-500/20">
                        {t.last_score}/100
                      </span>
                    )}
                    <button
                      onClick={() => handleRecheck(t.id)}
                      disabled={recheckingId === t.id}
                      className="px-3 py-1.5 rounded-lg bg-navy-850 hover:bg-navy-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${recheckingId === t.id ? 'animate-spin' : ''}`} />
                      <span>{recheckingId === t.id ? 'Rechecking...' : 'Run Check Now'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No domains monitored yet"
              description="Add your primary business website to receive automated notifications when certificates approach expiration."
              icon={Activity}
              action={
                <button
                  onClick={() => setModalOpen(true)}
                  className="px-4 py-2 rounded-lg bg-cyan-500 text-navy-950 font-bold text-xs uppercase tracking-wider"
                >
                  Add Monitored Domain
                </button>
              }
            />
          )}
        </div>

        {/* Monitoring Alert Feed */}
        <div className="bg-navy-900/60 border border-slate-800 rounded-xl p-5 shadow-lg">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-4">
            <Bell className="w-4 h-4 text-amber-400" />
            <span>Alerts & Change Notifications ({alerts.length})</span>
          </h3>

          {alerts.length > 0 ? (
            <div className="space-y-2.5">
              {alerts.map((a) => (
                <div
                  key={a.id}
                  className="p-3.5 rounded-xl bg-navy-950/70 border border-slate-800 flex items-start gap-3"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-200">{a.title}</span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {new Date(a.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{a.message}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No security degradation alerts"
              description="Monitored domains are operating normally without detectable certificate or configuration shifts."
              icon={CheckCircle}
            />
          )}
        </div>
      </div>

      {/* Add Target Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Monitored Domain">
        <form onSubmit={handleAddTarget} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
              Website URL or Domain
            </label>
            <input
              type="text"
              required
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://yourstore.com"
              className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
              Re-check Interval
            </label>
            <select
              value={interval}
              onChange={(e) => setInterval(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400 font-mono"
            >
              <option value={12}>Every 12 Hours</option>
              <option value={24}>Every 24 Hours (Daily)</option>
              <option value={168}>Every 7 Days (Weekly)</option>
            </select>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-navy-800 text-xs font-semibold text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-cyan-500 text-navy-950 text-xs font-bold uppercase tracking-wider"
            >
              Save Schedule
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
