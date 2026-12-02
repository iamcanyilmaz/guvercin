import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { PDF_HTML } from './html';

export type ExtractResult = { ok: true; pages: string[][]; numPages: number } | { ok: false; error: 'needPassword' | 'wrongPassword' | 'invalid' | 'error' | 'unavailable'; message?: string };

type Pending = { resolve: (r: ExtractResult) => void; timer: ReturnType<typeof setTimeout> };
type WebHandle = { injectJavaScript: (js: string) => void };
let webRef: WebHandle | null = null;
let ready = false;
const queue: (() => void)[] = [];
const pending = new Map<number, Pending>();
let seq = 1;

/** Extract text lines from a base64 PDF, fully on device. Requires <PdfEngine /> to be mounted. */
export function extractPdf(b64: string, password?: string): Promise<ExtractResult> {
  if (Platform.OS === 'web') return Promise.resolve({ ok: false, error: 'unavailable', message: 'PDF okuma telefonda çalışır' });
  return new Promise((resolve) => {
    const id = seq++;
    const timer = setTimeout(() => { pending.delete(id); resolve({ ok: false, error: 'error', message: 'Zaman aşımı' }); }, 45000);
    pending.set(id, { resolve, timer });
    const run = () => webRef?.injectJavaScript(`window.__extract(${id}, ${JSON.stringify(b64)}, ${JSON.stringify(password || '')}); true;`);
    if (ready) run(); else queue.push(run);
  });
}

export function PdfEngine() {
  useEffect(() => () => { webRef = null; ready = false; }, []);
  if (Platform.OS === 'web') return null;
  const onMessage = (e: WebViewMessageEvent) => {
    let m: { ready?: boolean; id?: number } & Record<string, unknown>;
    try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m.ready) { ready = true; queue.splice(0).forEach((f) => f()); return; }
    const p = m.id != null ? pending.get(m.id) : undefined;
    if (!p) return;
    clearTimeout(p.timer); pending.delete(m.id!);
    p.resolve(m as unknown as ExtractResult);
  };
  return (
    <View style={{ width: 1, height: 1, position: 'absolute', opacity: 0 }} pointerEvents="none">
      <WebView
        ref={(r: unknown) => { webRef = (r as WebHandle | null) || null; }}
        source={{ html: PDF_HTML }}
        originWhitelist={['about:*']}
        onMessage={onMessage}
        javaScriptEnabled
        incognito
        cacheEnabled={false}
        allowFileAccess={false}
        allowsLinkPreview={false}
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={(req) => req.url === 'about:blank' || req.url.startsWith('about:')}
      />
    </View>
  );
}
