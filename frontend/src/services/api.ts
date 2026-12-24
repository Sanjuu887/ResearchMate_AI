import type { ConversationTurn, HealthResponse, ResearchMode, ResearchReport, StreamEvent } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) {
    throw new Error(`Health check failed (HTTP ${res.status})`);
  }
  return res.json();
}

export async function runResearchStream(
  payload: {
    question: string;
    mode: ResearchMode;
    conversation_history?: ConversationTurn[];
  },
  onEvent: (event: StreamEvent) => void,
  signal?: AbortSignal,
): Promise<ResearchReport | null> {
  const res = await fetch(`${API_BASE}/api/research/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    let detail = `Request failed (HTTP ${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) detail = String(errBody.detail);
    } catch {
      // ignore non-JSON body
    }
    throw new Error(detail);
  }

  if (!res.body) {
    throw new Error('Streaming response body unavailable.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalReport: ResearchReport | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

    const parts = buffer.split('\n\n');
    buffer = parts.pop() ?? '';

    const processChunk = (part: string) => {
      const line = part
        .split('\n')
        .find((l) => l.startsWith('data: '));
      if (!line) return;
      const rawJson = line.slice(6).trim();
      if (!rawJson) return;
      try {
        const event = JSON.parse(rawJson) as StreamEvent;
        onEvent(event);
        if (event.type === 'complete' && event.report) {
          finalReport = event.report;
        }
        if (event.type === 'error') {
          throw new Error(event.message || 'Research execution failed.');
        }
      } catch (err) {
        if (err instanceof Error && err.message !== 'Unexpected end of JSON input') {
          throw err;
        }
      }
    };

    for (const part of parts) {
      processChunk(part);
    }
  }

  if (buffer.trim()) {
    const line = buffer.replace(/\r\n/g, '\n').split('\n').find((l) => l.startsWith('data: '));
    if (line) {
      const rawJson = line.slice(6).trim();
      if (rawJson) {
        const event = JSON.parse(rawJson) as StreamEvent;
        onEvent(event);
        if (event.type === 'complete' && event.report) {
          finalReport = event.report;
        }
        if (event.type === 'error') {
          throw new Error(event.message || 'Research execution failed.');
        }
      }
    }
  }

  return finalReport;
}

export async function exportReportFile(
  format: 'pdf' | 'markdown' | 'json',
  report: ResearchReport,
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/export/${format}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ report }),
  });

  if (!res.ok) {
    let detail = `Export failed (HTTP ${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) detail = String(errBody.detail);
    } catch {
      // ignore
    }
    throw new Error(detail);
  }

  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/);
  const ext = format === 'markdown' ? 'md' : format;
  const filename = match?.[1] || `researchmate-report.${ext}`;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
