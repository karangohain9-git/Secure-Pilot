import React from 'react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { Shield, Target, Eye, HeartHandshake } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 pt-32 pb-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono font-medium mb-4">
            MISSION & PRODUCT PHILOSOPHY
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-100">
            About Secure Pilot
          </h1>
          <p className="mt-4 text-base text-slate-300">
            Democratizing enterprise-grade cybersecurity posture for the 99% of businesses without security teams.
          </p>
        </div>

        <div className="bg-navy-900/60 border border-slate-800 rounded-2xl p-8 mb-12 shadow-xl space-y-6 text-sm text-slate-300 leading-relaxed">
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <Target className="w-5 h-5 text-cyan-400" />
            <span>Our Core Philosophy</span>
          </h2>
          <blockquote className="border-l-4 border-cyan-400 pl-4 py-1 text-base text-cyan-200 font-semibold italic">
            "Don't just detect security problems. Help businesses understand, prioritize and fix them."
          </blockquote>
          <p>
            Secure Pilot was built on a simple observation: modern cyber attacks are rarely conducted by sophisticated nation-state actors targeting small businesses directly. Instead, automated bots crawl millions of domain names looking for low-hanging fruit: missing security headers, expired TLS certificates, domain email spoofing misconfigurations, and dormant admin accounts without multi-factor authentication.
          </p>
          <p>
            Traditional cybersecurity vendors responded by building tools for fortune 500 security analysts—charging tens of thousands of dollars and dumping indecipherable CVE reports.
          </p>
          <p>
            Secure Pilot changes the equation: we perform safe, passive assessments and translate complex cybersecurity risks into practical business language, plain-English remediation guides, and actionable NIST CSF 2.0 roadmaps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <div className="p-6 rounded-xl bg-navy-900/40 border border-slate-800">
            <Eye className="w-6 h-6 text-sky-400 mb-3" />
            <h3 className="text-base font-bold text-slate-100">Transparent & Non-Invasive</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              We never perform destructive testing, credential attacks, or invasive exploitation. We assess publicly accessible configurations exactly as web browsers and mail servers observe them.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-navy-900/40 border border-slate-800">
            <HeartHandshake className="w-6 h-6 text-emerald-400 mb-3" />
            <h3 className="text-base font-bold text-slate-100">Complementary, Not A Silver Bullet</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Secure Pilot does not claim to replace firewalls, antivirus software, or human incident responders. We provide the management cockpit that makes those tools understandable and cohesive.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export const PrivacyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 pt-32 pb-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-slate-100 mb-6">Privacy Policy</h1>
        <p className="text-xs text-slate-400 mb-8 font-mono">Last updated: November 2026</p>

        <div className="space-y-6 text-xs sm:text-sm text-slate-300 leading-relaxed bg-navy-900/60 border border-slate-800 p-8 rounded-2xl">
          <h2 className="text-base font-bold text-slate-100">1. Information We Collect</h2>
          <p>
            Secure Pilot collects user account information (name, email address, company name) and website domains submitted by authorized users for passive security hygiene checks. We do not store passwords in plain text; all credentials are hashed using strong cryptographic bcrypt.
          </p>

          <h2 className="text-base font-bold text-slate-100">2. Safe Scanner Operation & Data Scope</h2>
          <p>
            Our website scanner performs non-invasive HTTP, TLS, DNS, and header queries. We do NOT download proprietary files, crawl private paths, extract databases, or execute exploits on target systems. Scans evaluate strictly public configuration records.
          </p>

          <h2 className="text-base font-bold text-slate-100">3. Business Data Isolation</h2>
          <p>
            All scan findings, questionnaire responses, and AI conversation histories are strictly isolated at the business entity level. A user from Organization A can never query or view assessment data belonging to Organization B.
          </p>

          <h2 className="text-base font-bold text-slate-100">4. Third-Party Integrations</h2>
          <p>
            When external threat reputation services or AI providers (such as the Gemini API) are invoked, requests are processed server-side with strict parameter sanitization. We never expose your private API tokens to the client browser.
          </p>

          <h2 className="text-base font-bold text-slate-100">5. Contact & Data Deletion</h2>
          <p>
            Users may delete their account and associated historical scans at any time from the settings console or by reaching out to privacy@securepilot.local.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export const TermsPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 pt-32 pb-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-slate-100 mb-6">Terms of Service</h1>
        <p className="text-xs text-slate-400 mb-8 font-mono">Effective: November 2026</p>

        <div className="space-y-6 text-xs sm:text-sm text-slate-300 leading-relaxed bg-navy-900/60 border border-slate-800 p-8 rounded-2xl">
          <h2 className="text-base font-bold text-slate-100">1. Assessment Scope & Limitations</h2>
          <p>
            Secure Pilot provides passive website configuration health checks and self-reported risk assessments aligned with NIST CSF 2.0. Secure Pilot is NOT intended to replace firewalls, antivirus software, endpoint detection systems (EDR), or certified penetration testing.
          </p>

          <h2 className="text-base font-bold text-slate-100">2. No Guarantee of Total Immunity</h2>
          <p>
            No cybersecurity software can guarantee 100% protection against all cyber threats or zero-day vulnerabilities. Secure Pilot assists organizations in discovering common misconfigurations and prioritizing remediations, but does not warrant that your business will be immune from all security breaches.
          </p>

          <h2 className="text-base font-bold text-slate-100">3. Authorized Target Scanning</h2>
          <p>
            You agree to submit only websites, domains, and systems that you own, operate, or are explicitly authorized by the owner to assess. Using Secure Pilot for unauthorized network reconnaissance against third-party entities is strictly prohibited.
          </p>

          <h2 className="text-base font-bold text-slate-100">4. Incident Response & Professional Advice</h2>
          <p>
            Guidance provided within the Cyber Emergency Assistant and AI Cybersecurity Advisor is educational and instructional. In active extortion, ransomware, or wire fraud emergencies, users are strongly advised to engage qualified digital forensics incident responders, legal counsel, and law enforcement.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};
