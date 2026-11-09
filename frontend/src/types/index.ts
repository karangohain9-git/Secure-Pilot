export type FindingSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFORMATIONAL';
export type FindingStatus = 'PASS' | 'FAIL' | 'WARNING' | 'UNKNOWN' | 'NOT_APPLICABLE';
export type VerificationStatus = 'VERIFIED' | 'UNVERIFIED' | 'RESOLVED_BY_USER';
export type NistFunction = 'GOVERN' | 'IDENTIFY' | 'PROTECT' | 'DETECT' | 'RESPOND' | 'RECOVER';

export interface User {
  id: number;
  email: string;
  full_name?: string;
  is_active: boolean;
  created_at: string;
}

export interface Business {
  id: number;
  name: string;
  industry?: string;
  website_url?: string;
  size?: string;
  employees_count?: number;
  hosting_provider?: string;
  email_provider?: string;
  uses_online_payments: boolean;
  stores_customer_data: boolean;
  mfa_enabled: boolean;
  regular_backups: boolean;
  antivirus_installed: boolean;
  onboarding_completed: boolean;
  created_at: string;
}

export interface ScanFinding {
  id: number;
  check_id: string;
  check_name: string;
  category: string;
  status: FindingStatus;
  severity: FindingSeverity;
  description: string;
  technical_evidence?: string;
  business_impact?: string;
  remediation?: string;
  verification_status: VerificationStatus;
  nist_function: NistFunction;
  nist_category: string;
  created_at: string;
}

export interface Scan {
  id: number;
  business_id: number;
  website_id?: number;
  target_url: string;
  status: string;
  overall_score: number;
  passed_count: number;
  failed_count: number;
  warning_count: number;
  unknown_count: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  scan_duration_ms: number;
  error_message?: string;
  created_at: string;
  findings: ScanFinding[];
}

export interface AssessmentQuestion {
  id: string;
  category: string;
  question: string;
  explanation: string;
  risk_impact: string;
  recommendation: string;
  nist_function: NistFunction;
  nist_category: string;
  criticality: FindingSeverity;
}

export interface AssessmentResponse {
  id: number;
  question_id: string;
  category: string;
  question_text: string;
  answer: 'YES' | 'NO' | 'PARTIAL' | 'NOT_APPLICABLE';
  risk_level: FindingSeverity;
  business_impact?: string;
  recommendation?: string;
  nist_function: NistFunction;
  nist_category: string;
  is_addressed: boolean;
  notes?: string;
  created_at: string;
}

export interface IncidentScenario {
  id: string;
  title: string;
  severity: string;
  description: string;
  steps: {
    id: string;
    phase: string;
    title: string;
    instructions: string;
    warning: string;
  }[];
}

export interface IncidentRecord {
  id: number;
  scenario_type: string;
  title: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  checklist_data: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MonitoringTarget {
  id: number;
  business_id: number;
  target_url: string;
  check_interval_hours: number;
  is_active: boolean;
  last_check_at?: string;
  last_score?: number;
  last_status: string;
  created_at: string;
}

export interface MonitoringAlert {
  id: number;
  monitoring_target_id?: number;
  alert_type: string;
  title: string;
  message: string;
  severity: string;
  is_read: boolean;
  created_at: string;
}

export interface DashboardOverview {
  overall_score: number;
  assessment_completion_percent: number;
  active_findings_count: number;
  critical_findings_count: number;
  high_findings_count: number;
  medium_findings_count: number;
  low_findings_count: number;
  website_status: string;
  latest_scan?: Scan;
  score_history: { date: string; score: number; passed: number; failed: number }[];
  priority_actions: {
    id: string;
    type: string;
    title: string;
    severity: FindingSeverity;
    impact?: string;
    remediation?: string;
    nist_function: string;
    status: string;
  }[];
  recent_activity: { id: number; action: string; details: string; timestamp: string }[];
}
