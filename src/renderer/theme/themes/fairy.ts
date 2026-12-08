import { SHARED_TOKENS } from '../tokens/shared';
import type { ThemeDefinition } from './types';

/**
 * Fairy Ⅲ · H.D.D 风格主题
 *
 * 取材自 dsh-fairy-zzz 的深蓝玻璃 + 青蓝霓虹配色体系，
 * 适配 LobsterAI 的 token 契约。
 */
export const fairy: ThemeDefinition = {
  meta: {
    id: 'fairy',
    name: 'Fairy Ⅲ',
    description: '绝区零 H.D.D 终端风格：深蓝玻璃与青蓝霓虹',
    appearance: 'dark',
    preview: ['#060b16', '#57e8ff', '#3145d6', '#8fb3d9'],
  },
  tokens: {
    ...SHARED_TOKENS,

    // ── Brand：青蓝霓虹 ──
    'primary':            '#57e8ff',
    'primary-foreground': '#04121e',
    'primary-hover':      '#8ff2ff',
    'primary-muted':      'rgba(87,232,255,0.12)',

    // ── Action ──
    'action':             '#57e8ff',
    'action-foreground':  '#04121e',
    'action-hover':       '#8ff2ff',

    // ── Accent：深蓝 ──
    'accent':             '#3145d6',
    'accent-foreground':  '#e8f4ff',

    // ── Surface / Background：深蓝玻璃 ──
    'background':         '#060b16',
    'foreground':         '#e8f4ff',
    'surface':            '#0c1526',
    'surface-foreground': '#e8f4ff',
    'surface-raised':     '#122035',
    'surface-overlay':    'rgba(12,21,38,0.95)',

    // ── Chat bubbles ──
    'chat-user':              '#122035',
    'chat-user-foreground':   '#e8f4ff',
    'chat-bot':               '#0c1526',
    'chat-bot-foreground':    '#e8f4ff',

    // ── Text hierarchy ──
    'text-primary':       '#e8f4ff',
    'text-secondary':     '#8fb3d9',
    'text-muted':         '#5a7a9e',

    // ── Borders：青蓝描边 ──
    'border':             'rgba(87,232,255,0.15)',
    'border-subtle':      'rgba(87,232,255,0.07)',
    'input-border':       'rgba(87,232,255,0.22)',

    // ── Scrollbar ──
    'scroll-thumb':       '#1b3050',
    'scroll-thumb-hover': '#2d4a75',

    // ── Decorative gradients ──
    'gradient-1':         'rgba(87,232,255,0.06)',
    'gradient-2':         'rgba(49,69,214,0.05)',

    // ── Status ──
    'destructive':            '#ff5470',
    'destructive-foreground': '#ffffff',
    'success':                '#3ddc97',
    'warning':                '#ffc857',

    // ── Gray scale ──
    'gray-1':  '#e8f4ff',
    'gray-2':  '#c6dcf2',
    'gray-3':  '#8fb3d9',
    'gray-4':  '#5a7a9e',
    'gray-5':  '#2d4a75',
    'gray-6':  '#1b3050',
    'gray-7':  '#152540',
    'gray-8':  '#122035',
    'gray-9':  '#0c1526',
    'gray-10': '#060b16',
    'gray-11': '#04080f',

    // ── Radius：略收窄，偏硬朗终端感 ──
    'radius':  '0.375rem',
  },
};
