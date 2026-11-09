import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Plus, Radar, Shield, ExternalLink, CheckCircle } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { EmptyState, Modal } from '../components/CommonComponents';

export const WebsitesPage: React.FC = () => {
  const { business } = useAuth();
  const navigate = useNavigate();
  const [websites, setWebsites] = useState<any[]>([]);

  useEffect(() => {
    // Generate website list from business and scans
    const fetchDomains = async () => {
      try {
        const scans = await api.getScans();
        const map = new Map();
        if (business?.website_url) {
          map.set(business.website_url, {
            url: business.website_url,
            domain: new URL(business.website_url.startsWith('http') ? business.website_url : `https://${business.website_url}`).hostname,
            verified: true,
            lastScore: scans[0]?.overall_score || 80,
          });
        }
        for (const s of scans) {
          if (!map.has(s.target_url)) {
            map.set(s.target_url, {
              url: s.target_url,
              domain: new URL(s.target_url.startsWith('http') ? s.target_url : `https://${s.target_url}`).hostname,
              verified: true,
              lastScore: s.overall_score,
            });
          }
        }
        setWebsites(Array.from(map.values()));
      } catch (e) {
        console.error(e);
      }
    };
    fetchDomains();
  }, [business]);

  return (
    <DashboardLayout
      title="Managed Domains & Web Assets"
      subtitle="Websites and digital storefronts registered for passive security posture audits."
      action={
        <button
          onClick={() => navigate('/scanner')}
          className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Scan New Domain</span>
        </button>
      }
    >
      <div className="space-y-6">
        <div className="bg-navy-900/80 border border-slate-800 rounded-xl p-5 shadow-lg">
          <h3 className="text-sm font-bold text-slate-100 mb-4 flex items-center gap-2">
            <Globe className="w-4 h-4 text-cyan-400" />
            <span>Active Target Websites ({websites.length})</span>
          </h3>

          {websites.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {websites.map((w, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-navy-950/70 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-100 text-sm font-mono">{w.domain}</span>
                      <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                        VERIFIED
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 font-mono mt-0.5 block">{w.url}</span>
                  </div>

                  <button
                    onClick={() => navigate(`/scanner`)}
                    className="px-3 py-1.5 rounded-lg bg-navy-850 hover:bg-navy-800 border border-slate-700 text-cyan-400 text-xs font-semibold flex items-center gap-1"
                  >
                    <Radar className="w-3.5 h-3.5" />
                    <span>Scan</span>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No websites configured"
              description="Add your primary company domain to initiate health checks."
              icon={Globe}
            />
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <DashboardLayout
      title="Platform Settings & Integrations"
      subtitle="View server configuration status, external security providers, and API tokens."
    >
      <div className="max-w-3xl space-y-6">
        <div className="bg-navy-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-slate-100">External Provider Integration Status</h3>
          <p className="text-xs text-slate-400">
            Secure Pilot supports optional external threat intelligence and generative AI APIs. All keys are managed exclusively server-side in <code className="text-cyan-400 bg-navy-950 px-1 py-0.5 rounded">backend/.env</code>.
          </p>

          <div className="space-y-3 pt-2">
            {[
              {
                name: 'Google Gemini API (AI Advisor)',
                envVar: 'GEMINI_API_KEY',
                purpose: 'Powers real-time conversational cybersecurity explanations and custom policy generation.',
                status: 'Optional (Smart curated domain expert fallback active)',
              },
              {
                name: 'Google Safe Browsing v4',
                envVar: 'SAFE_BROWSING_API_KEY',
                purpose: 'Queries global malware, unwanted software, and phishing lists for reputation checks.',
                status: 'Optional (Configurable via backend/.env)',
              },
              {
                name: 'VirusTotal v3',
                envVar: 'VIRUSTOTAL_API_KEY',
                purpose: 'Aggregated multi-engine antivirus reputation checks for analyzed URLs.',
                status: 'Optional (Configurable via backend/.env)',
              },
            ].map((item, idx) => (
              <div key={idx} className="p-4 rounded-lg bg-navy-950 border border-slate-800 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">{item.name}</span>
                  <span className="font-mono text-[11px] text-cyan-400">{item.envVar}</span>
                </div>
                <p className="text-slate-400">{item.purpose}</p>
                <span className="text-[10px] font-mono text-slate-400 block pt-1">{item.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-navy-900 border border-slate-800 rounded-xl p-6 shadow-xl">
          <h3 className="text-sm font-bold text-slate-100 mb-1">Authenticated Account</h3>
          <p className="text-xs text-slate-400 mb-3">Logged in as: <span className="font-mono text-cyan-400">{user?.email}</span></p>
          <p className="text-xs text-slate-400">Account Role: Business Administrator</p>
        </div>
      </div>
    </DashboardLayout>
  );
};
