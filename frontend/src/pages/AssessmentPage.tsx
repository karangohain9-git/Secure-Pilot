import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileCheck2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  Save,
  Check,
  ChevronRight,
  Shield,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { NistBadge, SeverityBadge } from '../components/Badges';
import { LoadingSpinner } from '../components/CommonComponents';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { AssessmentQuestion, AssessmentResponse } from '../types';

export const AssessmentPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, { answer: string; notes?: string }>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('All');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const qData = await api.getAssessmentQuestions();
        setQuestions(qData.questions || []);

        const existingResponses: AssessmentResponse[] = await api.getAssessmentResponses();
        const map: Record<string, { answer: string; notes?: string }> = {};
        for (const resp of existingResponses) {
          map[resp.question_id] = { answer: resp.answer, notes: resp.notes || '' };
        }
        setAnswers(map);
      } catch (err: any) {
        showToast(err.message || 'Error loading assessment questions.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSelectAnswer = (qId: string, answer: string) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: { ...prev[qId], answer },
    }));
  };

  const handleSaveAssessment = async () => {
    setSaving(true);
    try {
      const payload = Object.entries(answers).map(([qId, val]) => ({
        question_id: qId,
        answer: val.answer,
        notes: val.notes,
      }));

      await api.submitAssessment(payload);
      showToast('Assessment submitted and saved successfully!', 'success');
      navigate('/assessments/results');
    } catch (err: any) {
      showToast(err.message || 'Failed to submit assessment.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Cybersecurity Assessment">
        <LoadingSpinner message="Loading assessment questions..." />
      </DashboardLayout>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const totalCount = questions.length;
  const progressPct = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

  const categories = ['All', ...Array.from(new Set(questions.map((q) => q.category)))];
  const filteredQuestions = questions.filter((q) => activeCategory === 'All' || q.category === activeCategory);

  return (
    <DashboardLayout
      title="Business Cybersecurity Assessment"
      subtitle="Structured self-reported cybersecurity questionnaire evaluating internal policies, controls, and backup resiliency aligned with NIST CSF 2.0."
      action={
        <button
          onClick={handleSaveAssessment}
          disabled={saving || answeredCount === 0}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-navy-950 font-bold text-xs uppercase tracking-wider transition-all shadow-md disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save & View Analysis'}</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* Progress & Disclaimer Header */}
        <div className="bg-navy-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-cyan-400">Progress</span>
              <h3 className="text-lg font-bold text-slate-100">
                {answeredCount} of {totalCount} Questions Answered ({progressPct}%)
              </h3>
            </div>
            <span className="text-[11px] font-mono text-slate-400 bg-navy-950 px-3 py-1.5 rounded-lg border border-slate-800">
              Note: Answers are recorded as self-reported controls.
            </span>
          </div>

          <div className="w-full h-2.5 bg-navy-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 transition-all duration-500 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                activeCategory === cat
                  ? 'bg-cyan-500 text-navy-950 font-bold shadow-md shadow-cyan-500/20'
                  : 'bg-navy-900/80 border border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Questions List */}
        <div className="space-y-5">
          {filteredQuestions.map((q, idx) => {
            const currentAnswer = answers[q.id]?.answer;

            return (
              <div
                key={q.id}
                className="bg-navy-900/80 border border-slate-800 rounded-xl p-5 sm:p-6 shadow-lg transition-all hover:border-slate-700/80"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-cyan-400">Q{idx + 1}</span>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{q.category}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <SeverityBadge severity={q.criticality} />
                    <NistBadge fn={q.nist_function} />
                  </div>
                </div>

                <h4 className="text-sm sm:text-base font-bold text-slate-100 mb-2">{q.question}</h4>
                <p className="text-xs text-slate-400 mb-4 leading-relaxed">{q.explanation}</p>

                {/* Risk and Recommendation Preview Box */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5 p-3.5 rounded-lg bg-navy-950/60 border border-slate-800/80 text-xs">
                  <div>
                    <span className="text-slate-300 font-semibold block mb-0.5">Associated Business Risk:</span>
                    <span className="text-slate-400 leading-relaxed">{q.risk_impact}</span>
                  </div>
                  <div>
                    <span className="text-cyan-300 font-semibold block mb-0.5">Recommended Practice:</span>
                    <span className="text-slate-400 leading-relaxed">{q.recommendation}</span>
                  </div>
                </div>

                {/* Answer Options */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Yes, Fully Enforced', value: 'YES', activeClass: 'bg-emerald-500/20 border-emerald-500 text-emerald-300' },
                    { label: 'Partially Implemented', value: 'PARTIAL', activeClass: 'bg-amber-500/20 border-amber-500 text-amber-300' },
                    { label: 'No / Not Implemented', value: 'NO', activeClass: 'bg-rose-500/20 border-rose-500 text-rose-300' },
                    { label: 'Not Applicable', value: 'NOT_APPLICABLE', activeClass: 'bg-slate-700/30 border-slate-500 text-slate-300' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectAnswer(q.id, opt.value)}
                      className={`py-2 px-3 rounded-lg border text-xs font-semibold text-center transition-all ${
                        currentAnswer === opt.value
                          ? opt.activeClass + ' shadow-md'
                          : 'bg-navy-950/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      {currentAnswer === opt.value && '✓ '}
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-4 flex justify-end">
          <button
            onClick={handleSaveAssessment}
            disabled={saving || answeredCount === 0}
            className="px-6 py-3 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-navy-950 font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center gap-2"
          >
            <span>Save Assessment & View Analysis</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
};
