import React, { useState, useEffect } from 'react';
import {
  Flame,
  AlertTriangle,
  CheckCircle2,
  PhoneCall,
  Clock,
  ShieldAlert,
  ArrowRight,
  FileText,
  HelpCircle,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { IncidentScenario, IncidentRecord } from '../types';
import { LoadingSpinner } from '../components/CommonComponents';

export const IncidentsPage: React.FC = () => {
  const { showToast } = useToast();
  const [scenarios, setScenarios] = useState<IncidentScenario[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<IncidentScenario | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [activeRecords, setActiveRecords] = useState<IncidentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const scList = await api.getIncidentScenarios();
        setScenarios(scList);
        if (scList.length > 0) {
          setSelectedScenario(scList[0]);
        }
        const records = await api.getIncidentRecords();
        setActiveRecords(records);
      } catch (err: any) {
        showToast(err.message || 'Error loading incident scenarios.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const toggleStep = (stepId: string) => {
    setCompletedSteps((prev) => {
      const updated = { ...prev, [stepId]: !prev[stepId] };
      showToast(updated[stepId] ? 'Step marked as completed.' : 'Step unchecked.', 'info');
      return updated;
    });
  };

  const handleCreateDrill = async () => {
    if (!selectedScenario) return;
    try {
      const newRec = await api.createIncidentRecord({
        scenario_type: selectedScenario.id,
        title: selectedScenario.title,
        notes: 'Simulated tabletop drill / emergency response event.',
      });
      setActiveRecords((prev) => [newRec, ...prev]);
      showToast(`Logged emergency workflow for "${selectedScenario.title}"`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Error recording incident.', 'error');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Cyber Emergency Assistant">
        <LoadingSpinner message="Loading emergency response playbooks..." />
      </DashboardLayout>
    );
  }

  const steps = selectedScenario?.steps || [];
  const completedCount = steps.filter((s) => completedSteps[s.id]).length;

  return (
    <DashboardLayout
      title="Cyber Emergency Assistant"
      subtitle="Standardized step-by-step incident response playbooks for active cyber attacks and data breaches. Designed to prevent chaotic rash actions and preserve forensic evidence."
      action={
        <button
          onClick={handleCreateDrill}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-all"
        >
          <Flame className="w-3.5 h-3.5 text-rose-400" />
          <span>Log Active Event / Tabletop Drill</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* Urgent Hotline Callout */}
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-500/20 text-rose-300">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-rose-200 block">Critical Wire Fraud / Extortion Notice</span>
              <span className="text-rose-300/80">
                If fraudulent bank transfers occurred within the last 48 hours, immediately call your bank's wire recall desk and report to the FBI IC3 (ic3.gov).
              </span>
            </div>
          </div>
          <a
            href="https://www.ic3.gov"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-rose-500 text-white font-bold text-xs uppercase tracking-wider flex-shrink-0"
          >
            IC3 Portal
          </a>
        </div>

        {/* Scenario Selectors */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {scenarios.map((sc) => {
            const isSelected = selectedScenario?.id === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setSelectedScenario(sc);
                  setCompletedSteps({});
                }}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-rose-500/15 border-rose-500 text-white shadow-lg shadow-rose-500/10'
                    : 'bg-navy-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="text-[10px] font-mono text-rose-400 uppercase font-bold block mb-1">
                  Scenario
                </span>
                <span className="text-xs font-bold leading-snug line-clamp-2">{sc.title}</span>
              </button>
            );
          })}
        </div>

        {/* Selected Playbook Step Checklist */}
        {selectedScenario && (
          <div className="bg-navy-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
              <div>
                <span className="text-xs font-mono uppercase text-rose-400 tracking-wider font-semibold block mb-1">
                  Active Playbook
                </span>
                <h3 className="text-xl font-bold text-slate-100">{selectedScenario.title}</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-2xl">{selectedScenario.description}</p>
              </div>

              <div className="text-right">
                <span className="text-xs font-mono text-slate-400">Checklist Progress:</span>
                <div className="text-lg font-mono font-bold text-cyan-400">
                  {completedCount} / {steps.length} Steps
                </div>
              </div>
            </div>

            {/* Checklist */}
            <div className="space-y-4">
              {steps.map((step, idx) => {
                const isChecked = !!completedSteps[step.id];

                return (
                  <div
                    key={step.id}
                    className={`p-5 rounded-xl border transition-all ${
                      isChecked
                        ? 'bg-emerald-950/20 border-emerald-500/40'
                        : 'bg-navy-950/70 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <button
                        onClick={() => toggleStep(step.id)}
                        className={`mt-1 w-5 h-5 rounded flex items-center justify-center border transition-colors flex-shrink-0 ${
                          isChecked
                            ? 'bg-emerald-500 border-emerald-500 text-navy-950'
                            : 'border-slate-600 hover:border-cyan-400'
                        }`}
                      >
                        {isChecked && <CheckCircle2 className="w-4 h-4 text-navy-950 stroke-[3]" />}
                      </button>

                      <div className="flex-1 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-cyan-400">Step {idx + 1}</span>
                            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                              [{step.phase}]
                            </span>
                          </div>
                          <span className="text-sm font-bold text-slate-100">{step.title}</span>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">{step.instructions}</p>

                        {step.warning && (
                          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
                            <span>{step.warning}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
