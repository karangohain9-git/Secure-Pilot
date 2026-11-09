import React from 'react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { Link } from 'react-router-dom';
import {
  Radar,
  Sparkles,
  Compass,
  FileCheck2,
  Flame,
  FileDown,
  ShieldCheck,
  Activity,
  ArrowRight,
  Check,
} from 'lucide-react';

export const FeaturesPage: React.FC = () => {
  const modules = [
    {
      icon: Radar,
      title: 'Module 1: Website Security Health Check',
      badge: 'Defensive Scanner',
      desc: 'Real, safe, non-invasive assessment of external web assets without invasive penetration testing.',
      capabilities: [
        'HTTPS support & automatic 301 redirection verification',
        'TLS/SSL Certificate validity, expiration date, and hostname matching',
        'Comprehensive security header audit: HSTS, CSP, X-Content-Type-Options, Referrer-Policy, Clickjacking protection',
        'DNS resilience checks: A/AAAA IPv6 readiness, MX records, and redundant nameservers',
        'Email authentication checks: SPF syntax evaluation & DMARC policy enforcement',
        'Safe public information exposure detection (sensitive robots.txt paths, security.txt RFC 9116 compliance)',
      ],
    },
    {
      icon: Sparkles,
      title: 'Module 2: AI Cybersecurity Advisor',
      badge: 'Context-Aware AI',
      desc: 'Conversational cybersecurity guidance tailored specifically for non-technical business owners and administrators.',
      capabilities: [
        'Explains technical scanner findings in plain English with real-world business risk contexts',
        'Generates actionable remediation code snippets (Nginx, Apache, Cloudflare, DNS records)',
        'Answers questions regarding MFA, password management, phishing, backups, and encryption',
        'Generates customized, practical small-business security policy templates',
        'Server-side Gemini integration with intelligent domain-expert offline fallback',
      ],
    },
    {
      icon: ShieldCheck,
      title: 'Module 3: Threat & Malware Reputation',
      badge: 'Threat Intelligence',
      desc: 'Clear, unvarnished visibility into domain reputation feeds and known threat blocklists.',
      capabilities: [
        'Configurable integration layer supporting Google Safe Browsing and VirusTotal APIs',
        'Strictly distinguishes between website configuration, reputation feeds, server file scanning, and endpoint antivirus',
        'Never fabricates malware scans; explicitly displays unconfigured states when API keys are absent',
        'Safe non-invasive URL reputation verification without downloading malicious payloads to the host',
      ],
    },
    {
      icon: FileCheck2,
      title: 'Module 4: Business Security Assessment',
      badge: 'Risk Questionnaire',
      desc: 'Structured risk assessment evaluating offline governance and operational defenses.',
      capabilities: [
        '12 structured questions covering MFA, password managers, device antivirus, backups, and phishing training',
        'Explicitly distinguishes self-reported questionnaire findings from technically verified scan facts',
        'Calculates real completion rates, operational strengths, and prioritized areas requiring immediate attention',
        'Full historical recording of changes and improvements over time',
      ],
    },
    {
      icon: Compass,
      title: 'Module 5: NIST CSF 2.0 Integration',
      badge: 'Framework Alignment',
      desc: 'Organized under the updated National Institute of Standards and Technology Cybersecurity Framework 2.0.',
      capabilities: [
        'Maps findings across all six core functions: GOVERN, IDENTIFY, PROTECT, DETECT, RESPOND, RECOVER',
        'Calculates function-by-function maturity scores based on scan data and questionnaire answers',
        'Provides small-business-specific recommendations for each NIST category',
        'Transparent disclaimer: guides prioritization without claiming official certification',
      ],
    },
    {
      icon: Activity,
      title: 'Module 6: Security Dashboard & Continuous Monitoring',
      badge: 'Continuous Hygiene',
      desc: 'Unified security cockpit with composite posture scoring and scheduled change detection.',
      capabilities: [
        'Composite 0-100 score combining technical verification (60%) with governance policies (40%)',
        'Interactive Recharts visualizations tracking security posture trends over time',
        'Active findings management: mark as user-resolved or trigger technical re-verification',
        'Monitoring engine tracking certificate expiration dates, header changes, and score deterioration alerts',
      ],
    },
    {
      icon: Flame,
      title: 'Module 7: Cyber Emergency Assistant',
      badge: 'Incident Response',
      desc: 'Emergency response playbooks guiding small business owners through active cyber crises.',
      capabilities: [
        '6 real-world scenarios: Business Email Compromise, Defaced Website, Data Leak, Ransomware, Invoice Fraud, Stolen Device',
        'Step-by-step interactive response checklists: immediate containment, log preservation, bank wire fraud reporting',
        'Direct contact guidance for FBI IC3, wire recall desks, and qualified incident response professionals',
        'Preserves legal and forensic evidence without destructive rash actions',
      ],
    },
    {
      icon: FileDown,
      title: 'Module 8: Publication-Grade PDF Reports',
      badge: 'Executive Reporting',
      desc: 'Generate actual, downloadable PDF reports ready for insurance, banks, and stakeholders.',
      capabilities: [
        'Generates actual, valid PDF documents via Python ReportLab (not fake download buttons)',
        'Contains executive summary, composite posture score, verified findings, assessment answers, and NIST mapping',
        'Clearly separates technical facts from self-reported data and AI recommendations',
        'Documents assessment scope, methodology, and legal security disclaimers',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 pt-32 pb-24 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono font-medium mb-4">
            PLATFORM ARCHITECTURE & CAPABILITIES
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-100">
            Engineered for Practical Security Management
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-300">
            Secure Pilot brings together non-invasive technical scanning, self-reported risk assessments, NIST CSF 2.0 alignment, emergency incident playbooks, and contextual AI advice.
          </p>
        </div>

        <div className="space-y-8">
          {modules.map((m, idx) => {
            const Icon = m.icon;
            return (
              <div
                key={idx}
                className="bg-navy-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 hover:border-slate-700/80 transition-all shadow-xl"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-navy-800 border border-cyan-500/30 text-cyan-400">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-100">{m.title}</h2>
                      <p className="text-xs text-slate-400 mt-0.5">{m.desc}</p>
                    </div>
                  </div>
                  <span className="self-start sm:self-auto text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-semibold">
                    {m.badge}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-6 pt-6 border-t border-slate-800/80">
                  {m.capabilities.map((cap, cIdx) => (
                    <div key={cIdx} className="flex items-start gap-2.5 text-xs text-slate-300">
                      <Check className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                      <span>{cap}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-16 text-center">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-navy-950 font-bold text-xs tracking-wider uppercase shadow-xl shadow-cyan-500/25 transition-all"
          >
            <span>Start Free Assessment</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
};
