const API_BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

type RequestOptions = { method?: string; body?: any; token?: string };

async function apiRequest(path: string, options: RequestOptions = {}) {
  const { method = 'GET', body, token } = options;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const config: RequestInit = { method, headers, credentials: 'include' as RequestCredentials };
  if (body) config.body = JSON.stringify(body);
  const res = await fetch(`${API_BASE}/api${path}`, config);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Erro desconhecido' }));
    const detail = err.detail;
    let message = 'Erro desconhecido';
    if (typeof detail === 'string') message = detail;
    else if (Array.isArray(detail)) message = detail.map((e: any) => e.msg || JSON.stringify(e)).join(' ');
    else if (detail?.msg) message = detail.msg;
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  register: (name: string, email: string, password: string, deviceId?: string, deviceFingerprint?: string) =>
    apiRequest('/auth/register', { method: 'POST', body: { name, email, password, device_id: deviceId || '', device_fingerprint: deviceFingerprint || '' } }),
  login: (email: string, password: string) =>
    apiRequest('/auth/login', { method: 'POST', body: { email, password } }),
  logout: (token: string) => apiRequest('/auth/logout', { method: 'POST', token }),
  getMe: (token: string) => apiRequest('/auth/me', { token }),
  updateProfile: (data: any, token: string) => apiRequest('/profile', { method: 'PUT', body: data, token }),
  toggleSalesMode: (token: string) => apiRequest('/profile/sales-toggle', { method: 'PUT', token }),
  getDashboard: (token: string) => apiRequest('/dashboard', { token }),
  getInspirations: (pillar: string, token: string) => apiRequest(`/inspirations/${pillar}`, { token }),
  generateScript: (data: any, token: string) => apiRequest('/scripts/generate', { method: 'POST', body: data, token }),
  getScripts: (token: string) => apiRequest('/scripts', { token }),
  getScript: (id: string, token: string) => apiRequest(`/scripts/${id}`, { token }),
  updateScriptStatus: (id: string, data: any, token: string) =>
    apiRequest(`/scripts/${id}/status`, { method: 'PUT', body: data, token }),
  rescheduleScript: (id: string, date: string, time: string, token: string) =>
    apiRequest(`/scripts/${id}/schedule`, { method: 'PUT', body: { date, time }, token }),
  updateChecklist: (id: string, checklist: any, token: string) =>
    apiRequest(`/scripts/${id}/checklist`, { method: 'PUT', body: { checklist }, token }),
  deleteScript: (id: string, token: string) => apiRequest(`/scripts/${id}`, { method: 'DELETE', token }),
  getCalendar: (token: string, month?: string) => apiRequest(`/calendar${month ? `?month=${month}` : ''}`, { token }),
  getDayCounts: (token: string, month?: string) => apiRequest(`/calendar/day-counts${month ? `?month=${month}` : ''}`, { token }),
  createCalendarItem: (data: any, token: string) => apiRequest('/calendar', { method: 'POST', body: data, token }),
  updateCalendarItem: (id: string, data: any, token: string) => apiRequest(`/calendar/${id}`, { method: 'PUT', body: data, token }),
  deleteCalendarItem: (id: string, token: string) => apiRequest(`/calendar/${id}`, { method: 'DELETE', token }),
  getMetricsSummary: (token: string) => apiRequest('/metrics/summary', { token }),
  createMetric: (data: any, token: string) => apiRequest('/metrics', { method: 'POST', body: data, token }),
  getBestTime: (token: string, date?: string) => apiRequest(`/best-time${date ? `?date=${date}` : ''}`, { token }),
  getPlan: (token: string) => apiRequest('/plan', { token }),
  upgradePlan: (token: string) => apiRequest('/plan/upgrade', { method: 'POST', token }),
  startTrial: (token: string) => apiRequest('/plan/start-trial', { method: 'POST', token }),
  getNotifications: (token: string) => apiRequest('/notifications', { token }),
  savePushToken: (token: string, pushToken: string) => apiRequest('/notifications/push-token', { method: 'PUT', body: { push_token: pushToken }, token }),
  getTrending: (token: string) => apiRequest('/trending', { token }),
  batchGenerate: (token: string) => apiRequest('/batch/generate', { method: 'POST', token }),
  getStreak: (token: string) => apiRequest('/streak', { token }),
  getHooks: (token: string, pillar?: string, sortBy?: string) =>
    apiRequest(`/hooks${pillar || sortBy ? '?' : ''}${pillar ? `pillar=${pillar}` : ''}${pillar && sortBy ? '&' : ''}${sortBy ? `sort_by=${sortBy}` : ''}`, { token }),
  getMonthlyReport: (token: string, month?: string) =>
    apiRequest(`/report/monthly${month ? `?month=${month}` : ''}`, { token }),
  transcribeText: (text: string, duration: number, style: string, token: string) =>
    apiRequest('/subtitles/transcribe', { method: 'POST', body: { text, duration, style }, token }),
  getSubtitles: (token: string) => apiRequest('/subtitles', { token }),
  getSubtitle: (id: string, token: string) => apiRequest(`/subtitles/${id}`, { token }),
  deleteSubtitle: (id: string, token: string) => apiRequest(`/subtitles/${id}`, { method: 'DELETE', token }),
  subtitlesFromScript: (scriptId: string, duration: number, style: string, token: string) =>
    apiRequest(`/subtitles/from-script/${scriptId}`, { method: 'POST', body: { duration, style }, token }),
};
