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
  RotateCcw,
  Store,
  Layers,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';

interface Message {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
}

interface AIProviderStatus {
  status: 'checking' | 'connected' | 'unavailable';
  provider: string;
  model: string;
  configured: boolean;
  message: string;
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
  const [errorState, setErrorState] = useState<{ message: string; lastFailedQuery?: string } | null>(null);

  const [providerStatus, setProviderStatus] = useState<AIProviderStatus>({
    status: 'checking',
    provider: 'Checking...',
    model: 'gemini-1.5-flash',
    configured: false,
    message: 'Checking provider connection...',
  });

  const chatEndRef = useRef<HTMLDivElement>(null);
  const hasAutoSubmittedQuery = useRef<boolean>(false);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const fetchStatus = async () => {
    try {
      const statusRes = await api.getAssistantStatus();
      setProviderStatus(statusRes);
    } catch (err: any) {
      setProviderStatus({
        status: 'unavailable',
        provider: 'Secure Pilot Local Advisor',
        model: 'local-rules',
        configured: false,
        message: 'Could not connect to external AI provider status. Local advisor active.',
      });
    }
  };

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

  useEffect(() => {
    fetchStatus();
    fetchHistory();
  }, []);

  // Handle URL query param auto-submission if provided
  useEffect(() => {
    if (initialQuery && !hasAutoSubmittedQuery.current) {
      hasAutoSubmittedQuery.current = true;
      handleSendMessage(initialQuery);
    }
  }, [initialQuery]);

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = (queryText !== undefined ? queryText : input).trim();
    if (!textToSend || loading) return;

    setErrorState(null);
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
      setProviderStatus((prev) => ({
        ...prev,
        status: resp.is_fallback ? 'unavailable' : 'connected',
        provider: resp.provider,
        configured: resp.configured,
        message: resp.status_message || (resp.is_fallback ? 'Local Advisor active.' : 'Connected to Gemini API.'),
      }));
    } catch (err: any) {
      const errMsg = err.message || 'Error communicating with AI assistant.';
      showToast(errMsg, 'error');
      setErrorState({
        message: errMsg,
        lastFailedQuery: textToSend,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'I encountered an error communicating with the server. Please check your backend connection or click Retry.',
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
          content: 'Conversation history cleared. How can I assist you with your cybersecurity today?',
        },
      ]);
      setErrorState(null);
      showToast('Conversation history cleared.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to clear history.', 'error');
    }
  };

  const suggestedPrompts = [
    {
      label: 'What is MFA?',
      query: 'What is MFA?',
      icon: KeyRound,
    },
    {
      label: 'Explain SPF Findings',
      query: 'Explain the SPF finding from my website scan.',
      icon: Shield,
    },
    {
      label: 'What should I fix first?',
      query: 'What should I fix first?',
      icon: AlertTriangle,
    },
    {
      label: 'Protect Online Store',
      query: 'How do I protect my online store?',
      icon: Store,
    },
    {
      label: 'Antivirus vs EDR',
      query: 'What is the difference between antivirus and EDR?',
      icon: Layers,
    },
    {
      label: 'Company Security Policy',
      query: 'Can you generate a practical 5-point cybersecurity policy template for our business?',
      icon: FileText,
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
        <div className="px-6 py-3 border-b border-slate-800 bg-navy-950/70 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="font-semibold text-slate-200">Secure Pilot Context Engine</span>
            <span className="text-[11px] text-slate-500 hidden sm:inline">• Active Business Context Loaded</span>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="text-slate-400 font-mono">Provider:</span>
            {providerStatus.status === 'checking' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                Checking...
              </span>
            )}
            {providerStatus.status === 'connected' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {providerStatus.provider} (Connected)
              </span>
            )}
            {providerStatus.status === 'unavailable' && (
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-medium"
                title={providerStatus.message}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                {providerStatus.configured ? 'External AI Offline (Local Advisor)' : 'Local Cyber Advisor (Active)'}
              </span>
            )}
          </div>
        </div>

        {/* Inline Error / Retry Banner */}
        {errorState && (
          <div className="mx-4 sm:mx-6 mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-xs text-rose-300">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{errorState.message}</span>
            </div>
            {errorState.lastFailedQuery && (
              <button
                type="button"
                onClick={() => {
                  const q = errorState.lastFailedQuery!;
                  setErrorState(null);
                  handleSendMessage(q);
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-medium transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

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
                disabled={loading}
                onClick={() => handleSendMessage(p.query)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-navy-850 hover:bg-navy-800 border border-slate-700/60 text-slate-300 hover:text-cyan-400 text-[11px] whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
              className="flex-1 px-4 py-3 bg-navy-900 border border-slate-700 rounded-xl text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-colors disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold transition-all shadow-md shadow-cyan-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};
