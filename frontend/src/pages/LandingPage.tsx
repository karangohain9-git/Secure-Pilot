import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  ArrowRight,
  Radar,
  Lock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Flame,
  FileCheck2,
  Compass,
  FileDown,
  Building,
  HelpCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [demoUrl, setDemoUrl] = useState('');
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const handleDemoScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoUrl) return;
    navigate(`/register?scan_url=${encodeURIComponent(demoUrl)}`);
  };

  const faqs = [
    {
      q: 'Does Secure Pilot replace our antivirus or web firewall?',
      a: 'No. Secure Pilot is an AI-assisted posture and risk management platform. It complements your firewalls, antivirus, and hosting controls by identifying public misconfigurations, analyzing policy gaps, and prioritizing fixes so non-technical owners can easily take action.'
    },
    {
      q: 'Are your website scans safe and non-invasive?',
      a: 'Yes, 100%. Secure Pilot strictly performs safe, passive inspections of public configuration states (HTTPS certificates, HTTP response security headers, DNS records, and email authentication). We never perform invasive exploits, penetration testing, or credential attacks.'
    },
    {
      q: 'How does Secure Pilot align with the NIST Cybersecurity Framework 2.0?',
      a: 'We map every technical finding and assessment question across the six NIST CSF 2.0 core functions: Govern, Identify, Protect, Detect, Respond, and Recover. This gives small businesses a clear, enterprise-standard security roadmap without excessive complexity.'
    },
    {
      q: 'What if we do not have an in-house IT or cybersecurity team?',
      a: 'Secure Pilot is specifically designed for small businesses without dedicated security staff. Our contextual AI Cybersecurity Advisor translates technical issues into plain English, outlines realistic business impacts, and gives step-by-step remediation commands.'
    },
    {
      q: 'Can we generate PDF reports for our insurance or board?',
      a: 'Yes. Secure Pilot generates downloadable, publication-grade PDF executive reports detailing your posture score, verified findings, questionnaire responses, and NIST CSF 2.0 alignment.'
    }
  ];

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col selection:bg-cyan-500/20 selection:text-cyan-300">
      <Navbar />

      {/* 1. HERO SECTION */}
      <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden border-b border-slate-800/60">
        {/* Subtle grid background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b12_1px,transparent_1px),linear-gradient(to_bottom,#1e293b12_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
        {/* Ambient radial glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-gradient-to-tr from-cyan-500/10 via-blue-600/10 to-transparent blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono font-medium mb-6 animate-fade-in">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            NIST CSF 2.0 ALIGNED CYBERSECURITY PLATFORM
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-100 leading-[1.15]">
            Navigate Cyber Threats. <br />
            <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500 bg-clip-text text-transparent">
              Secure Your Business.
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Cybersecurity shouldn't be complicated or expensive. Secure Pilot helps small businesses discover security weaknesses, understand cyber risks and take practical steps to protect their digital assets.
          </p>

          {/* Quick Scanner Input */}
          <div className="mt-9 max-w-xl mx-auto">
            <form onSubmit={handleDemoScan} className="flex flex-col sm:flex-row gap-2.5 p-1.5 bg-navy-900/90 border border-slate-700/80 rounded-xl shadow-2xl backdrop-blur-md">
              <input
                type="text"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="Enter your website URL (e.g. yourstore.com)"
                className="flex-1 px-4 py-3 bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-navy-950 font-bold text-xs tracking-wider uppercase transition-all shadow-lg shadow-cyan-500/20"
              >
                <span>Free Health Check</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
            <p className="mt-2 text-[11px] text-slate-400 font-mono">
              Safe, non-invasive passive check • No credit card required • Instant score
            </p>
          </div>

          {/* Core Philosophy Badge */}
          <div className="mt-12 pt-8 border-t border-slate-800/40 max-w-2xl mx-auto">
            <blockquote className="text-xs sm:text-sm font-medium text-slate-400 italic">
              "Don't just detect security problems. Help businesses understand, prioritize and fix them."
            </blockquote>
          </div>
        </div>
      </section>

      {/* 2. THE CYBERSECURITY PROBLEM FACING SMALL BUSINESSES */}
      <section className="py-20 bg-navy-900/30 border-b border-slate-800/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2">The SMB Reality</h2>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
              Why 43% of Cyber Attacks Now Target Small Businesses
            </h3>
            <p className="mt-3 text-sm text-slate-400">
              Automated bots scan the internet continuously for missing headers, expired certificates, and open email spoofing. You don't need a dedicated security operations team to stay protected.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-navy-900/60 border border-slate-800 hover:border-slate-700 transition-all">
              <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 mb-4">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h4 className="text-base font-semibold text-slate-200">Overwhelming Jargon</h4>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                Traditional enterprise scanners dump 200-page raw vulnerability reports filled with acronyms like HSTS, CSP, and DMARC without explaining what actually impacts your cash flow or customer trust.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-navy-900/60 border border-slate-800 hover:border-slate-700 transition-all">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4">
                <Building className="w-5 h-5" />
              </div>
              <h4 className="text-base font-semibold text-slate-200">Expensive Enterprise Tools</h4>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                Legacy enterprise platforms cost $10,000+ per year and require full-time certified security engineers to configure and interpret, pricing out local businesses and growing startups.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-navy-900/60 border border-slate-800 hover:border-slate-700 transition-all">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-4">
                <Shield className="w-5 h-5" />
              </div>
              <h4 className="text-base font-semibold text-slate-200">No Prioritized Action Plan</h4>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                Knowing you have 15 warnings isn't helpful if you don't know which one prevents an attacker from sending fake invoices to your clients today. Secure Pilot prioritizes by business risk.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW SECURE PILOT WORKS */}
      <section id="how-it-works" className="py-20 border-b border-slate-800/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2">Simplicity First</h2>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
              Four Steps to Bulletproof Posture
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Scan Website',
                desc: 'Enter your domain for an automated, safe health check covering HTTPS, TLS, security headers, DNS, and email spoofing defenses.',
              },
              {
                step: '02',
                title: 'Assess Policies',
                desc: 'Complete a brief 10-minute questionnaire covering MFA, backups, device encryption, and incident contacts aligned with NIST CSF 2.0.',
              },
              {
                step: '03',
                title: 'Understand & Prioritize',
                desc: 'View your unified 0-100 security score with critical risks ordered by actual business and financial impact.',
              },
              {
                step: '04',
                title: 'Fix with AI Guidance',
                desc: 'Ask our context-aware AI cybersecurity assistant for exact configuration snippets and verified one-click rechecks.',
              },
            ].map((s, idx) => (
              <div key={idx} className="relative p-6 rounded-xl bg-navy-900/50 border border-slate-800">
                <span className="text-2xl font-black font-mono text-cyan-500/30 mb-2 block">{s.step}</span>
                <h4 className="text-base font-bold text-slate-200">{s.title}</h4>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. CORE FEATURES GRID */}
      <section className="py-20 bg-navy-900/20 border-b border-slate-800/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2">Comprehensive Defense</h2>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
              Built for Practical Small Business Security
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-navy-900/70 border border-slate-800">
              <Radar className="w-6 h-6 text-cyan-400 mb-3" />
              <h4 className="text-sm font-bold text-slate-100">Safe Website Scanner</h4>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                Evaluates HTTPS redirection, TLS cert validity, HSTS, CSP, X-Frame-Options, DNS redundancy, and SPF/DMARC email authentication without invasive penetration testing.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-navy-900/70 border border-slate-800">
              <Sparkles className="w-6 h-6 text-sky-400 mb-3" />
              <h4 className="text-sm font-bold text-slate-100">AI Cybersecurity Advisor</h4>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                Context-aware AI specialist that explains technical findings in plain English, drafts basic security policies, and provides step-by-step remediation commands.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-navy-900/70 border border-slate-800">
              <Compass className="w-6 h-6 text-emerald-400 mb-3" />
              <h4 className="text-sm font-bold text-slate-100">NIST CSF 2.0 Mapping</h4>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                Automatically organizes technical checks and operational policies across the six core functions: Govern, Identify, Protect, Detect, Respond, and Recover.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-navy-900/70 border border-slate-800">
              <FileCheck2 className="w-6 h-6 text-amber-400 mb-3" />
              <h4 className="text-sm font-bold text-slate-100">Business Risk Questionnaire</h4>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                Evaluates your offline controls (MFA enforcement, employee offboarding, backup testing, and data encryption) clearly marked as self-reported findings.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-navy-900/70 border border-slate-800">
              <Flame className="w-6 h-6 text-rose-400 mb-3" />
              <h4 className="text-sm font-bold text-slate-100">Cyber Emergency Assistant</h4>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                Interactive emergency checklists for active incidents: business email compromise, ransomware, website defacement, and fraudulent wire transfers.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-navy-900/70 border border-slate-800">
              <FileDown className="w-6 h-6 text-purple-400 mb-3" />
              <h4 className="text-sm font-bold text-slate-100">Publication PDF Reports</h4>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                Generate real, styled PDF cybersecurity posture reports ready for banks, insurance carriers, board presentations, and enterprise vendor assessments.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. NIST CSF 2.0 SECTION */}
      <section id="nist" className="py-20 border-b border-slate-800/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2">Industry Standard</h2>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
              Aligned with NIST CSF 2.0
            </h3>
            <p className="mt-2 text-xs text-slate-400">
              We leverage the National Institute of Standards and Technology framework updated for modern cloud, third-party, and AI threats.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            {[
              { name: 'GOVERN', color: 'border-blue-500/40 text-blue-400', desc: 'Strategy & policy' },
              { name: 'IDENTIFY', color: 'border-cyan-500/40 text-cyan-400', desc: 'Assets & risks' },
              { name: 'PROTECT', color: 'border-emerald-500/40 text-emerald-400', desc: 'MFA & encryption' },
              { name: 'DETECT', color: 'border-amber-500/40 text-amber-400', desc: 'Health checks' },
              { name: 'RESPOND', color: 'border-rose-500/40 text-rose-400', desc: 'Incident guides' },
              { name: 'RECOVER', color: 'border-purple-500/40 text-purple-400', desc: 'Backup restore' },
            ].map((f, i) => (
              <div key={i} className={`p-4 rounded-xl bg-navy-900/60 border ${f.color} text-center`}>
                <span className="text-xs font-mono font-bold block">{f.name}</span>
                <span className="text-[11px] text-slate-400 mt-1 block">{f.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FAQ SECTION */}
      <section className="py-20 bg-navy-900/20 border-b border-slate-800/60">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2">Answers & Transparency</h2>
            <h3 className="text-2xl font-extrabold text-slate-100">Frequently Asked Questions</h3>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div key={idx} className="border border-slate-800 rounded-xl bg-navy-900/50 overflow-hidden">
                <button
                  onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold text-xs sm:text-sm text-slate-200 hover:text-cyan-400 transition-colors"
                >
                  <span>{faq.q}</span>
                  {activeFaq === idx ? (
                    <ChevronUp className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  )}
                </button>
                {activeFaq === idx && (
                  <div className="px-5 pb-4 text-xs text-slate-400 leading-relaxed border-t border-slate-800/60 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FINAL CTA */}
      <section className="py-20 relative overflow-hidden text-center">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <h2 className="text-3xl font-extrabold text-slate-100">
            Take Control of Your Cybersecurity Today
          </h2>
          <p className="mt-3 text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
            Stop guessing whether your website or business is secure. Start with a free 60-second health check and get clear remediation guidance.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/register"
              className="w-full sm:w-auto px-7 py-3.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-navy-950 font-bold text-xs tracking-wider uppercase shadow-xl shadow-cyan-500/25 transition-all"
            >
              Get Started Free
            </Link>
            <Link
              to="/features"
              className="w-full sm:w-auto px-7 py-3.5 rounded-lg bg-navy-900 border border-slate-700 hover:border-slate-600 text-slate-200 font-semibold text-xs tracking-wider uppercase transition-all"
            >
              Explore All Features
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
