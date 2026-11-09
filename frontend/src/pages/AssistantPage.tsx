import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Send,
  Trash2,
  Bot,
  User as UserIcon,
  Shield,
  HelpCircle,
  FileCode,
  KeyRound,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';

interface Message {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
}

export const AssistantPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const { showToast } = useToast();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        "Hello! I am your **Secure Pilot AI Cybersecurity Advisor**. I'm here to explain technical vulnerabilities in simple language, recommend practical remediation steps, help you generate company security policies, or guide you through incident containment. What can I help you protect today?",
    },
  ]);
  const [input, setInput] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [providerInfo, setProviderInfo] = useState<{
    provider: string;
    is_fallback: boolean;
    configured: boolean;
  }>({
    provider: 'Checking...',
    is_fallback: false,
    configured: false,
  });

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const hist = await api.getAssistantHistory();
        if (hist.messages && hist.messages.length > 0) {
          setMessages(hist.messages);
        }
      } catch (err) {
        console.error('Error fetching chat history:', err);
      }
    };
    fetchHistory();
  }, []);

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || input;
    if (!textToSend.trim() || loading) return;

    const userMsg: Message = { role: 'user', content: textToSend };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const resp = await api.chatAssistant(textToSend);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: resp.response },
      ]);
      setProviderInfo({
        provider: resp.provider,
        is_fallback: resp.is_fallback,
        configured: resp.configured,
      });
    } catch (err: any) {
      showToast(err.message || 'Error communicating with AI assistant.', 'error');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'I encountered an error communicating with the server. Please check your backend connection.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    try {
      await api.clearAssistantHistory();
      setMessages([
        {
          role: 'assistant',
          content: 'Conversation history cleared. How can I assist you with your security posture?',
        },
      ]);
      showToast('Conversation history cleared.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to clear history.', 'error');
    }
  };

  const suggestedPrompts = [
    {
      label: 'Explain Content-Security-Policy',
      query: 'What does missing Content-Security-Policy mean, and how does it affect my business?',
      icon: FileCode,
    },
    {
      label: 'MFA Best Practices for SMBs',
      query: 'What are the best practices for enforcing Multi-Factor Authentication (MFA) across our team?',
      icon: KeyRound,
    },
    {
      label: 'Small Business Security Policy',
      query: 'Can you generate a practical 5-point cybersecurity policy template for a 15-person company?',
      icon: FileText,
    },
    {
      label: 'DMARC & SPF Explained',
      query: 'Why is DMARC important, and how do I prevent spoofed emails using my domain?',
      icon: Shield,
    },
  ];

  return (
    <DashboardLayout
      title="AI Cybersecurity Advisor"
      subtitle="Context-aware cybersecurity consultant. Translates complex vulnerabilities into plain English and generates practical remediation guides."
      action={
        <button
          onClick={handleClearHistory}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-800 border border-slate-700 hover:border-slate-600 text-slate-300 text-xs font-medium transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear History</span>
        </button>
      }
    >
      <div className="flex flex-col h-[calc(100vh-14rem)] bg-navy-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Advisor Top Bar Status */}
        <div className="px-6 py-3 border-b border-slate-800 bg-navy-950/70 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold text-slate-200">Secure Pilot Context Engine</span>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
            <span>Provider:</span>
            <span className="text-cyan-400 font-semibold">{providerInfo.provider}</span>
            {providerInfo.is_fallback && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[10px]">
                Domain Fallback
              </span>
            )}
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 max-w-3xl ${
                m.role === 'user' ? 'ml-auto flex-row-reverse' : ''
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-navy-800 border border-cyan-500/30 text-cyan-400'
                }`}
              >
                {m.role === 'user' ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-blue-600/90 text-white rounded-tr-none'
                    : 'bg-navy-950/80 border border-slate-800 text-slate-200 rounded-tl-none shadow-md'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-start gap-3 max-w-xl">
              <div className="w-8 h-8 rounded-lg bg-navy-800 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
                <Bot className="w-4 h-4 animate-spin" />
              </div>
              <div className="p-3.5 rounded-2xl bg-navy-950/80 border border-slate-800 text-xs text-cyan-400 font-mono animate-pulse">
                Analyzing business security context and formulating response...
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Suggested Prompts Pill Tray */}
        <div className="px-4 py-2 border-t border-slate-800/60 bg-navy-950/40 flex items-center gap-2 overflow-x-auto">
          <span className="text-[10px] font-mono uppercase text-slate-400 flex-shrink-0">Suggested:</span>
          {suggestedPrompts.map((p, idx) => {
            const Icon = p.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(p.query)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-navy-850 hover:bg-navy-800 border border-slate-700/60 text-slate-300 hover:text-cyan-400 text-[11px] whitespace-nowrap transition-colors"
              >
                <Icon className="w-3 h-3 text-cyan-400" />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        {/* Chat Input Bar */}
        <div className="p-3 sm:p-4 bg-navy-950/90 border-t border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              disabled={loading}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about website findings, policies, MFA, backups, or incident guidance..."
              className="flex-1 px-4 py-3 bg-navy-900 border border-slate-700 rounded-xl text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold transition-all shadow-md shadow-cyan-500/20 disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};
