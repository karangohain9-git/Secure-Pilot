import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Building2,
  Globe,
  Users,
  Server,
  Mail,
  CreditCard,
  Database,
  Lock,
  Archive,
  Laptop,
  ArrowRight,
  Check,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const OnboardingPage: React.FC = () => {
  const { business, refreshBusiness } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: business?.name || '',
    industry: business?.industry || 'E-Commerce & Retail',
    website_url: business?.website_url || '',
    size: business?.size || '2-10',
    employees_count: business?.employees_count || 5,
    hosting_provider: business?.hosting_provider || 'Cloudflare + AWS',
    email_provider: business?.email_provider || 'Google Workspace',
    uses_online_payments: business?.uses_online_payments ?? true,
    stores_customer_data: business?.stores_customer_data ?? true,
    mfa_enabled: business?.mfa_enabled ?? true,
    regular_backups: business?.regular_backups ?? true,
    antivirus_installed: business?.antivirus_installed ?? true,
  });

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateBusiness({
        ...formData,
        onboarding_completed: true,
      });
      await refreshBusiness();
      showToast('Business profile and onboarding completed!', 'success');
      navigate('/dashboard');
    } catch (err: any) {
      showToast(err.message || 'Error saving onboarding profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Business Onboarding Wizard"
      subtitle="Configure your organization profile to calibrate contextual risk calculations, threat prioritizations, and tailored policy guidance."
    >
      <div className="max-w-3xl mx-auto bg-navy-900 border border-slate-800 rounded-2xl p-6 sm:p-10 shadow-2xl">
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-slate-800">
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100">Organization Security Profile</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Fill in your core operational infrastructure details. You can update these anytime.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Business Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
                Business Name
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
                Industry
              </label>
              <select
                value={formData.industry}
                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
              >
                <option value="E-Commerce & Retail">E-Commerce & Retail</option>
                <option value="SaaS & Technology">SaaS & Technology</option>
                <option value="Healthcare & Medical">Healthcare & Medical</option>
                <option value="Professional & Financial Services">Professional & Financial Services</option>
                <option value="Manufacturing & Logistics">Manufacturing & Logistics</option>
                <option value="Local Small Business">Local Small Business</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
              Primary Website URL
            </label>
            <input
              type="text"
              value={formData.website_url}
              onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
              placeholder="https://yourbusiness.com"
              className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400 font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
                Company Size (Employees)
              </label>
              <input
                type="number"
                min={1}
                value={formData.employees_count}
                onChange={(e) => setFormData({ ...formData, employees_count: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
                Hosting Provider
              </label>
              <input
                type="text"
                value={formData.hosting_provider}
                onChange={(e) => setFormData({ ...formData, hosting_provider: e.target.value })}
                placeholder="AWS, Vercel, Cloudflare, Shopify..."
                className="w-full px-3.5 py-2.5 bg-navy-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Checkboxes for key baseline practices */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Current Security Controls
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { key: 'uses_online_payments', label: 'Processes Online Card Payments' },
                { key: 'stores_customer_data', label: 'Stores Customer Data / PII' },
                { key: 'mfa_enabled', label: 'MFA Enabled for Admin Accounts' },
                { key: 'regular_backups', label: 'Maintains Regular Backups' },
                { key: 'antivirus_installed', label: 'Workstations Have Antivirus/EDR' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-3 p-3 rounded-lg bg-navy-950 border border-slate-800 hover:border-slate-700 cursor-pointer select-none text-xs text-slate-200"
                >
                  <input
                    type="checkbox"
                    checked={(formData as any)[item.key]}
                    onChange={(e) => setFormData({ ...formData, [item.key]: e.target.checked })}
                    className="w-4 h-4 rounded text-cyan-500 focus:ring-0 bg-navy-900 border-slate-700"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-5 py-2.5 rounded-lg bg-navy-800 text-xs font-semibold text-slate-300"
            >
              Skip for Now
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-navy-950 font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center gap-2"
            >
              <span>{saving ? 'Saving...' : 'Complete Profile'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};
