import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Shield,
  LayoutDashboard,
  Globe,
  Radar,
  FileCheck2,
  Bot,
  ShieldAlert,
  Compass,
  Activity,
  Flame,
  FileDown,
  Building2,
  Settings,
  LogOut,
  ChevronRight,
  ClipboardList
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: any;
  badge?: string;
  badgeColor?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user, business, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navSections: NavSection[] = [
    {
      title: 'OVERVIEW',
      items: [
        { to: '/dashboard', label: 'Security Dashboard', icon: LayoutDashboard },
        { to: '/business/profile', label: 'Business Profile', icon: Building2 },
        { to: '/onboarding', label: 'Onboarding Wizard', icon: ClipboardList, badge: !business?.onboarding_completed ? 'Pending' : undefined },
      ]
    },
    {
      title: 'SECURITY MODULES',
      items: [
        { to: '/scanner', label: 'Website Scanner', icon: Radar },
        { to: '/websites', label: 'Managed Domains', icon: Globe },
        { to: '/assessments', label: 'Risk Assessment', icon: FileCheck2 },
        { to: '/assistant', label: 'AI Cyber Advisor', icon: Bot, badge: 'AI' },
        { to: '/malware-protection', label: 'Threat Reputation', icon: ShieldAlert },
        { to: '/nist-framework', label: 'NIST CSF 2.0', icon: Compass },
      ]
    },
    {
      title: 'OPERATIONS',
      items: [
        { to: '/monitoring', label: 'Monitoring & Alerts', icon: Activity },
        { to: '/incidents', label: 'Cyber Emergency', icon: Flame, badge: 'SOS', badgeColor: 'bg-rose-500/20 text-rose-300' },
        { to: '/reports', label: 'Security Reports (PDF)', icon: FileDown },
        { to: '/settings', label: 'Settings & Integrations', icon: Settings },
      ]
    }
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/80 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-navy-900 border-r border-slate-800 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
          <NavLink to="/dashboard" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
              <Shield className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-extrabold tracking-wider text-slate-100">
                SECURE<span className="text-cyan-400">PILOT</span>
              </span>
              <span className="text-[9px] font-mono tracking-widest text-slate-400 -mt-1 uppercase">
                Console
              </span>
            </div>
          </NavLink>
        </div>

        {/* Business Selector card */}
        <div className="p-3 mx-3 my-3 bg-navy-850 border border-slate-800 rounded-lg">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Target Organization</div>
          <div className="text-xs font-semibold text-slate-100 truncate mt-0.5">{business?.name || 'My Organization'}</div>
          <div className="text-[11px] text-cyan-400 font-mono truncate">{business?.website_url || 'No URL configured'}</div>
        </div>

        {/* Navigation list */}
        <div className="flex-1 px-3 py-2 space-y-6 overflow-y-auto">
          {navSections.map((section, idx) => (
            <div key={idx} className="space-y-1">
              <div className="px-3 text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                {section.title}
              </div>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => onClose()}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-navy-800/60'
                      }`
                    }
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold uppercase ${
                          item.badgeColor || 'bg-cyan-500/20 text-cyan-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>

        {/* User profile & logout */}
        <div className="p-3 border-t border-slate-800 bg-navy-950/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-slate-200 flex-shrink-0">
              {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="overflow-hidden">
              <div className="text-xs font-semibold text-slate-200 truncate">{user?.full_name || 'User'}</div>
              <div className="text-[10px] text-slate-400 truncate">{user?.email}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Sign Out"
            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </>
  );
};
