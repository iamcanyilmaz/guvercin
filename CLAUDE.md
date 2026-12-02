# Güvercin — notes for Claude Code

Read AGENTS.md first (Expo rules). Project-specific rules:

## Product rules (do not break)
- No accounts, no backend. All user data stays on device (zustand + AsyncStorage, key `guvercin.v1`). Never add analytics or network calls that send financial data.
- Never ask for bank or e-Devlet passwords. PDFs are parsed on device (`src/lib/pdf`), the cached copy is deleted after reading.
- pdf.js is pinned to 3.11.174 (UMD build, bundled via `npm run gen:pdfjs`). Keep `isEvalSupported: false` (CVE-2024-4367).
- Turkish UI text, informal "sen". Amounts formatted with `src/core/format.ts` (`1.234,56 ₺`), never `toLocaleString` for money.
- Calculations are "genel bilgilendirme"; never phrase output as investment or financial advice.
- Free tier: 2 cards (`FREE_CARDS`), calendar, simulator, budget, import. Pro: starting a debt plan, month-close tracking, >2 cards, installment wall.
- `src/lib/billing.ts` is TEST MODE: purchase only flips `settings.pro`. Replace with RevenueCat before release.

## Architecture
- `src/core/engine.ts` is pure and unit-tested (`npm test`). Put money logic there, not in components.
  - `planState(data)` → debts, budget totals, 3 strategy simulations, current allocation, end month.
  - `closeMonth(data)` → applies this period's `mPaid`, accrues interest, advances `period`, returns a report.
  - `eventsFor(data, y, m, alloc, planOn)` → calendar events.
- `src/store/derived.ts` `useDerived()` builds everything screens need from `data` + today.
- Design language lives in `src/components/ui.tsx` (EmoBadge 3D emoji, BankBadge monogram, Card, Btn, Seg, Sheet…). Colours in `src/store/theme.ts`. Lime `#D4F36B`, ink `#0B0B0C`, Geist font.
- Months: `data.period` = open month `YYYY-MM`. Calendar paid ticks are keyed `YYYY-MM:eventId`; amounts paid this period are `data.mPaid[debtId]`.

## Web / PWA
- Deployed from the repo `Dockerfile` (Coolify, port 80): `expo export --platform web` + `scripts/pwa.mjs` (manifest, icons, iOS meta) + `nginx.conf` (SPA fallback, strict CSP — no third-party hosts).
- `src/lib/pdf/PdfEngine.web.tsx` runs the same pdf.js page in a hidden srcdoc iframe.
- Guard device-only APIs with `Platform.OS !== 'web'` (notifications, local auth, haptics, file deletion).

## Before declaring work done
`npm run typecheck && npm test`, and run the app (`npx expo start`) on a device.
