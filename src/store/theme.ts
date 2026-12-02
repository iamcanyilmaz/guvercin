import { useStore } from './store';

export const LIME = '#D4F36B';
export const INK = '#0B0B0C';

const light = {
  outer: '#E4E4E1', bg: '#F2F2F0', card: '#FFFFFF', card2: '#F4F4F2',
  text: '#0B0B0C', sub: '#5F5F65', muted: '#6E6E74', faint: '#8A8A90', line: 'rgba(0,0,0,0.07)', line2: 'rgba(0,0,0,0.12)',
  track: '#EEEEEC', ink: '#0B0B0C', inkFg: '#FFFFFF', seg: '#EAEAE8', segOn: '#FFFFFF', key: '#F2F2F0', sheet: '#FFFFFF',
  hero: '#0B0B0C', heroLine: 'transparent',
  pos: '#15803D', neg: '#DC2626', negLine: 'rgba(220,38,38,0.55)',
  pGreen: '#E3F6E8', pGreenFg: '#166534', pRed: '#FDE6E6', pRedFg: '#C81E1E', pRedInk: '#3A0D0D',
  barIdle: '#CFCFD2', barOver: '#F4B4B4', barOn: '#0B0B0C', barOnOver: '#E5484D',
  nav: '#FFFFFF', shadow: '#000000', dark: false,
};
const dark: typeof light = {
  outer: '#151516', bg: '#000000', card: '#151517', card2: '#1E1E21',
  text: '#F5F5F7', sub: '#A1A1A6', muted: '#8E8E93', faint: '#6E6E73', line: 'rgba(255,255,255,0.08)', line2: 'rgba(255,255,255,0.16)',
  track: '#26262A', ink: '#F5F5F7', inkFg: '#0B0B0C', seg: '#1E1E21', segOn: '#3A3A3F', key: '#1E1E21', sheet: '#0F0F11',
  hero: '#151517', heroLine: 'rgba(255,255,255,0.08)',
  pos: '#4ADE80', neg: '#F87171', negLine: 'rgba(248,113,113,0.7)',
  pGreen: 'rgba(74,222,128,0.14)', pGreenFg: '#86EFAC', pRed: 'rgba(248,113,113,0.14)', pRedFg: '#FCA5A5', pRedInk: '#F5F5F7',
  barIdle: '#4A4A50', barOver: 'rgba(248,113,113,0.45)', barOn: '#F5F5F7', barOnOver: '#F87171',
  nav: '#1C1C1F', shadow: '#000000', dark: true,
};
export type Theme = typeof light;
export const useTheme = (): Theme => (useStore((s) => s.settings.theme) === 'dark' ? dark : light);

export const F = { r: 'Geist_400Regular', m: 'Geist_500Medium', s: 'Geist_600SemiBold', b: 'Geist_700Bold' };
