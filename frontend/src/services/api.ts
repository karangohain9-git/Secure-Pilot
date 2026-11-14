const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('secure_pilot_token');
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorDetail = 'Request failed';
    try {
      const errorJson = await response.json();
      errorDetail = errorJson.detail || errorDetail;
    } catch {
      errorDetail = `Error ${response.status}: ${response.statusText}`;
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

export const api = {
  // Auth
  register: (data: any) => request<any>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: any) => request<any>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => request<any>('/auth/me'),

  // Business
  getBusiness: () => request<any>('/businesses/me'),
  updateBusiness: (data: any) => request<any>('/businesses/me', { method: 'PUT', body: JSON.stringify(data) }),

  // Scanner
  runScan: (target_url: string) => request<any>('/scanner/scan', { method: 'POST', body: JSON.stringify({ target_url }) }),
  getScans: () => request<any[]>('/scanner/scans'),
  getScan: (id: string | number) => request<any>(`/scanner/scans/${id}`),
  updateFindingStatus: (findingId: number, status: string) =>
    request<any>(`/scanner/findings/${findingId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ verification_status: status }),
    }),
  reverifyFinding: (findingId: number) =>
    request<any>(`/scanner/findings/${findingId}/reverify`, { method: 'POST' }),

  // Assessment
  getAssessmentQuestions: () => request<any>('/assessment/questions'),
  getAssessmentResponses: () => request<any[]>('/assessment/responses'),
  submitAssessment: (answers: any[]) => request<any>('/assessment/submit', { method: 'POST', body: JSON.stringify({ answers }) }),
  getAssessmentSummary: () => request<any>('/assessment/summary'),

  // AI Assistant
  getAssistantStatus: () => request<{
    status: 'checking' | 'connected' | 'unavailable';
    provider: string;
    model: string;
    configured: boolean;
    message: string;
  }>('/assistant/status'),
  chatAssistant: (message: string, conversationId?: number, contextData?: any) =>
    request<any>('/assistant/chat', {
      method: 'POST',
      body: JSON.stringify({ message, conversation_id: conversationId, context_data: contextData }),
    }),
  getAssistantHistory: (conversationId?: number) =>
    request<any>(`/assistant/history${conversationId ? `?conversation_id=${conversationId}` : ''}`),
  clearAssistantHistory: () => request<any>('/assistant/history', { method: 'DELETE' }),

  // Malware & Threat Reputation
  checkMalware: (target_url: string) =>
    request<any>('/malware/check', { method: 'POST', body: JSON.stringify({ target_url }) }),

  // Incidents
  getIncidentScenarios: () => request<any[]>('/incidents/scenarios'),
  getIncidentRecords: () => request<any[]>('/incidents/records'),
  createIncidentRecord: (data: any) => request<any>('/incidents/records', { method: 'POST', body: JSON.stringify(data) }),
  updateIncidentRecord: (id: number, data: any) =>
    request<any>(`/incidents/records/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Monitoring
  getMonitoringTargets: () => request<any[]>('/monitoring/targets'),
  addMonitoringTarget: (data: any) => request<any>('/monitoring/targets', { method: 'POST', body: JSON.stringify(data) }),
  getMonitoringAlerts: () => request<any[]>('/monitoring/alerts'),
  triggerRecheck: (targetId: number) => request<any>(`/monitoring/targets/${targetId}/check`, { method: 'POST' }),

  // NIST
  getNistOverview: () => request<any>('/nist/overview'),

  // Dashboard
  getDashboardOverview: () => request<any>('/dashboard/overview'),

  // Payments & Subscriptions
  getPaymentConfig: () => request<any>('/payments/config'),
  getSubscription: () => request<any>('/payments/subscription'),
  createPaymentOrder: (plan_name: string) =>
    request<any>('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({ plan_name }),
    }),
  verifyPayment: (data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    plan_name: string;
  }) =>
    request<any>('/payments/verify', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  recordPaymentFailure: (data: {
    razorpay_order_id?: string;
    error_code?: string;
    error_description?: string;
  }) =>
    request<any>('/payments/failed', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // PDF Report
  getPdfDownloadUrl: (scanId?: number) => `${API_BASE_URL}/reports/download-pdf${scanId ? `?scan_id=${scanId}` : ''}`,
};
