import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, FileText, CheckCircle2 } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-navy-950 border-t border-slate-900 pt-16 pb-12 text-slate-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 pb-12 border-b border-slate-900">
          {/* Brand Col */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-navy-900 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Shield className="w-4 h-4" />
              </div>
              <span className="text-sm font-extrabold text-slate-100 tracking-wider">
                SECURE<span className="text-cyan-400">PILOT</span>
              </span>
            </div>
            <p className="text-slate-400 leading-relaxed max-w-sm">
              Navigate Cyber Threats. Secure Your Business. AI-assisted cybersecurity management platform helping small businesses discover weaknesses, prioritize risks, and remediate vulnerabilities.
            </p>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>NIST Cybersecurity Framework 2.0 Aligned</span>
            </div>
          </div>

          {/* Product */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3">Product</h4>
            <ul className="space-y-2">
              <li><Link to="/features" className="hover:text-cyan-400 transition-colors">Features Overview</Link></li>
              <li><Link to="/scanner" className="hover:text-cyan-400 transition-colors">Website Health Check</Link></li>
              <li><Link to="/assessments" className="hover:text-cyan-400 transition-colors">Risk Assessment</Link></li>
              <li><Link to="/assistant" className="hover:text-cyan-400 transition-colors">AI Cybersecurity Advisor</Link></li>
              <li><Link to="/incidents" className="hover:text-cyan-400 transition-colors">Incident Playbooks</Link></li>
            </ul>
          </div>

          {/* Framework & Standards */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3">Security</h4>
            <ul className="space-y-2">
              <li><Link to="/nist-framework" className="hover:text-cyan-400 transition-colors">NIST CSF 2.0</Link></li>
              <li><Link to="/malware-protection" className="hover:text-cyan-400 transition-colors">Threat Repositories</Link></li>
              <li><Link to="/monitoring" className="hover:text-cyan-400 transition-colors">Continuous Monitoring</Link></li>
              <li><Link to="/reports" className="hover:text-cyan-400 transition-colors">Security Reports</Link></li>
            </ul>
          </div>

          {/* Company & Legal */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3">Company</h4>
            <ul className="space-y-2">
              <li><Link to="/about" className="hover:text-cyan-400 transition-colors">About Secure Pilot</Link></li>
              <li><Link to="/privacy" className="hover:text-cyan-400 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-cyan-400 transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Disclaimers */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
          <p>© {new Date().getFullYear()} Secure Pilot. All rights reserved.</p>
          <p className="max-w-xl text-center md:text-right text-slate-400">
            Disclaimer: Secure Pilot is a posture assessment and risk management tool. It complements existing security controls and does not replace firewalls, antivirus endpoint solutions, or professional penetration testing.
          </p>
        </div>
      </div>
    </footer>
  );
};
