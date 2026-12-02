import { useEffect } from 'react';
import { PDF_HTML } from './html';

export type ExtractResult = { ok: true; pages: string[][]; numPages: number } | { ok: false; error: 'needPassword' | 'wrongPassword' | 'invalid' | 'error' | 'unavailable'; message?: string };

/** Web: the same offline pdf.js page runs in a hidden same-origin iframe (srcdoc). */
type Win = Window & { __extract?: (id: number, b64: string, pw: string) => void };
let frame: HTMLIFrameElement | null = null;
let ready: Promise<void> | null = null;
const pending = new Map<number, (r: ExtractResult) => void>();
let seq = 1;

function ensure(): Promise<void> {
  if (ready) return ready;
  ready = new Promise((resolve) => {
    const onMsg = (e: MessageEvent) => {
      if (!frame || e.source !== frame.contentWindow) return;
      let m: { ready?: boolean; id?: number } & Record<string, unknown>;
      try { m = JSON.parse(String(e.data)); } catch { return; }
      if (m.ready) { resolve(); return; }
      const p = m.id != null ? pending.get(m.id) : undefined;
      if (p) { pending.delete(m.id!); p(m as unknown as ExtractResult); }
    };
    window.addEventListener('message', onMsg);
    frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;border:0;left:-10px;top:-10px';
    frame.srcdoc = PDF_HTML;
    document.body.appendChild(frame);
  });
  return ready;
}

export async function extractPdf(b64: string, password?: string): Promise<ExtractResult> {
  try { await ensure(); } catch { return { ok: false, error: 'unavailable' }; }
  return new Promise((resolve) => {
    const id = seq++;
    const timer = setTimeout(() => { pending.delete(id); resolve({ ok: false, error: 'error', message: 'Zaman aşımı' }); }, 45000);
    pending.set(id, (r) => { clearTimeout(timer); resolve(r); });
    const w = frame!.contentWindow as Win | null;
    if (w && w.__extract) w.__extract(id, b64, password || '');
    else { pending.delete(id); clearTimeout(timer); resolve({ ok: false, error: 'unavailable' }); }
  });
}

export function PdfEngine() {
  useEffect(() => { ensure(); }, []);
  return null;
}
