const LOG_KEY = 'mustersheets_app_log';
const MAX_ENTRIES = 150;

export type AppLogEntry = {
  ts: string;
  level: 'info' | 'warn' | 'error';
  area: string;
  message: string;
  detail?: unknown;
};

/** ponytail: lightweight ring buffer in localStorage for field troubleshooting. */
export function appLog(
  level: AppLogEntry['level'],
  area: string,
  message: string,
  detail?: unknown
) {
  const entry: AppLogEntry = { ts: new Date().toISOString(), level, area, message, detail };
  const logFn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  logFn(`[${area}]`, message, detail ?? '');

  try {
    const prev = JSON.parse(localStorage.getItem(LOG_KEY) ?? '[]') as AppLogEntry[];
    prev.push(entry);
    localStorage.setItem(LOG_KEY, JSON.stringify(prev.slice(-MAX_ENTRIES)));
  } catch {
    /* private mode / quota */
  }
}

export function getAppLogs(): AppLogEntry[] {
  try {
    return JSON.parse(localStorage.getItem(LOG_KEY) ?? '[]') as AppLogEntry[];
  } catch {
    return [];
  }
}

export function downloadAppLogs() {
  const blob = new Blob([JSON.stringify(getAppLogs(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mustersheets-log-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}