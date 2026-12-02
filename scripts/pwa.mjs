// Turns the Expo web export into an installable PWA (iPhone: Safari → Paylaş → Ana Ekrana Ekle).
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
const out = process.argv[2] || 'dist';
copyFileSync('assets/icon.png', `${out}/icon-1024.png`);
copyFileSync('assets/pwa-192.png', `${out}/icon-192.png`);
copyFileSync('assets/pwa-512.png', `${out}/icon-512.png`);
copyFileSync('assets/apple-touch-icon.png', `${out}/apple-touch-icon.png`);
writeFileSync(`${out}/manifest.webmanifest`, JSON.stringify({
  name: 'Güvercin', short_name: 'Güvercin', lang: 'tr', start_url: '/', scope: '/', display: 'standalone',
  background_color: '#F2F2F0', theme_color: '#F2F2F0',
  icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
}, null, 2));
let html = readFileSync(`${out}/index.html`, 'utf8');
html = html.replace('<html lang="en">', '<html lang="tr">')
  .replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />')
  .replace('</head>', [
    '<meta name="theme-color" content="#F2F2F0" />',
    '<meta name="apple-mobile-web-app-capable" content="yes" />',
    '<meta name="mobile-web-app-capable" content="yes" />',
    '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
    '<meta name="apple-mobile-web-app-title" content="Güvercin" />',
    '<meta name="format-detection" content="telephone=no" />',
    '<link rel="manifest" href="/manifest.webmanifest" />',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
    '<style>html,body{background:#F2F2F0;overscroll-behavior:none;-webkit-tap-highlight-color:transparent}input,textarea{font-size:16px}</style>',
    '</head>'].join(''));
writeFileSync(`${out}/index.html`, html);
console.log('PWA ready in', out);
