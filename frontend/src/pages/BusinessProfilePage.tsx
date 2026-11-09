import React, { useState } from 'react';
import { Building2, Save, Globe, Users, Shield, CheckCircle } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';

export const BusinessProfilePage: React.FC = () => {
  const { business, refreshBusiness } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(business?.name || '');
  const [industry, setIndustry] = useState(business?.industry || '');
  const [websiteUrl, setWebsiteUrl] = useState(business?.website_url || '');
  const [employeesCount, setEmployeesCount] = useState(business?.employees_count || 1);
  const [hosting, setHosting] = useState(business?.hosting_provider || '');
  const [emailProvider, setEmailProvider] = useState(business?.email_provider || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateBusiness({
        name,
        industry,
        website_url: websiteUrl,
        employees_count: Number(employeesCount),
        hosting_provider: hosting,
        email_provider: emailProvider,
      });
      await refreshBusiness();
      showToast('Business details updated successfully.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Error updating profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Business Profile"
      subtitle="Manage your business asset records, website domains, and primary contact configurations."
    >
      <div className="max-w-3xl mx-auto bg-navy-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
                Organization Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
                Industry Sector
              </label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. Retail, Healthcare, SaaS"
                className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
              Primary Website URL
            </label>
            <input
              type="text"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://yourstore.com"
              className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400 font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
                Staff Count
              </label>
              <input
                type="number"
                min={1}
                value={employeesCount}
                onChange={(e) => setEmployeesCount(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
                Hosting Provider
              </label>
              <input
                type="text"
                value={hosting}
                onChange={(e) => setHosting(e.target.value)}
                placeholder="Cloudflare / AWS"
                className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
                Email Suite
              </label>
              <input
                type="text"
                value={emailProvider}
                onChange={(e) => setEmailProvider(e.target.value)}
                placeholder="Google Workspace / M365"
                className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};
