import React, { useState, ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Menu, ShieldAlert, Sparkles, Radar, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

interface DashboardLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  title,
  subtitle,
  action,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { business } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main body wrapper */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top bar */}
        <header className="h-16 border-b border-slate-800 bg-navy-900/50 backdrop-blur-md sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400 hidden sm:inline">CONSOLE</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
              <h1 className="text-sm sm:text-base font-bold text-slate-100 truncate">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4">
            {/* Quick scan shortcut */}
            <button
              onClick={() => navigate('/scanner')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-800 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 text-xs font-medium transition-all"
            >
              <Radar className="w-3.5 h-3.5" />
              <span>Run Quick Scan</span>
            </button>

            {/* AI Advisor pill */}
            <Link
              to="/assistant"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/20 text-cyan-300 hover:border-cyan-500/40 text-xs font-medium transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">AI Cyber Advisor</span>
            </Link>
          </div>
        </header>

        {/* Page Subtitle & Action Bar if provided */}
        {(subtitle || action) && (
          <div className="bg-navy-900/30 border-b border-slate-800/60 px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            {subtitle && <p className="text-xs text-slate-400 max-w-2xl">{subtitle}</p>}
            {action && <div className="flex items-center gap-2">{action}</div>}
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
