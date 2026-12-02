import { PDFJS_LIB, PDFJS_WORKER } from './pdfjsCode';

/**
 * Page loaded into a hidden, offline WebView. pdf.js runs on the main thread (fake worker via window.pdfjsWorker),
 * isEvalSupported is false (mitigates CVE-2024-4367), and the page has no network access of its own.
 * Output: text lines per page, rebuilt from positioned text items.
 */
const RUNNER = `
(function(){
  var post = function(o){ (window.ReactNativeWebView || window.parent).postMessage(JSON.stringify(o), '*'); };
  function b64ToBytes(b64){ var bin = atob(b64); var n = bin.length; var u = new Uint8Array(n); for (var i=0;i<n;i++) u[i] = bin.charCodeAt(i); return u; }
  async function extract(id, b64, pw){
    try {
      var task = pdfjsLib.getDocument({ data: b64ToBytes(b64), password: pw || undefined, isEvalSupported: false, disableFontFace: true, useSystemFonts: false, stopAtErrors: false });
      var doc = await task.promise;
      var pages = [];
      var max = Math.min(doc.numPages, 30);
      for (var p = 1; p <= max; p++) {
        var page = await doc.getPage(p);
        var tc = await page.getTextContent();
        var rows = [];
        tc.items.forEach(function(it){
          if (!it.str || !it.str.trim()) return;
          var x = it.transform[4], y = it.transform[5], h = Math.abs(it.transform[3]) || it.height || 8;
          var row = null;
          for (var k=0;k<rows.length;k++){ if (Math.abs(rows[k].y - y) <= Math.max(2, h*0.35)) { row = rows[k]; break; } }
          if (!row) { row = { y: y, items: [] }; rows.push(row); }
          row.items.push({ x: x, w: it.width || 0, s: it.str, h: h });
        });
        rows.sort(function(a,b){ return b.y - a.y; });
        var lines = rows.map(function(r){
          r.items.sort(function(a,b){ return a.x - b.x; });
          var out = ''; var end = null;
          r.items.forEach(function(it){
            if (end !== null) { var gap = it.x - end; out += gap > it.h * 1.2 ? '   ' : (gap > it.h * 0.15 ? ' ' : ''); }
            out += it.s; end = it.x + it.w;
          });
          return out.replace(/\\s+$/,'');
        });
        pages.push(lines);
      }
      post({ id: id, ok: true, pages: pages, numPages: doc.numPages });
      doc.destroy();
    } catch (e) {
      var code = e && e.name === 'PasswordException' ? (e.code === 2 ? 'wrongPassword' : 'needPassword') : (e && e.name === 'InvalidPDFException' ? 'invalid' : 'error');
      post({ id: id, ok: false, error: code, message: String(e && e.message || e) });
    }
  }
  window.__extract = extract;
  post({ ready: true });
})();
`;

export const PDF_HTML = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';"></head><body>
<script>${PDFJS_WORKER.replace(/<\/script/gi, '<\\/script')}</script>
<script>${PDFJS_LIB.replace(/<\/script/gi, '<\\/script')}</script>
<script>${RUNNER}</script>
</body></html>`;
