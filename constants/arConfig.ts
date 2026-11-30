export type ColorKey = 'cyan' | 'emerald' | 'magenta' | 'amber';
export type ModelKey = 'cube' | 'solar' | 'crystal';

export interface ColorTheme {
  name: string;
  hex: number;
  css: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

export interface ModelInfo {
  id: ModelKey;
  label: string;
  tagTitle: string;
  tagSub: string;
}

export const COLOR_THEMES: Record<ColorKey, ColorTheme> = {
  cyan: {
    name: 'Cyan',
    hex: 0x06b6d4,
    css: '#06b6d4',
    bgClass: 'bg-cyan-500',
    borderClass: 'border-cyan-400',
    textClass: 'text-cyan-400',
  },
  emerald: {
    name: 'Emerald',
    hex: 0x10b981,
    css: '#10b981',
    bgClass: 'bg-emerald-500',
    borderClass: 'border-emerald-400',
    textClass: 'text-emerald-400',
  },
  magenta: {
    name: 'Magenta',
    hex: 0xec4899,
    css: '#ec4899',
    bgClass: 'bg-pink-500',
    borderClass: 'border-pink-400',
    textClass: 'text-pink-400',
  },
  amber: {
    name: 'Amber',
    hex: 0xf59e0b,
    css: '#f59e0b',
    bgClass: 'bg-amber-500',
    borderClass: 'border-amber-400',
    textClass: 'text-amber-400',
  },
};

export const MODELS_INFO: Record<ModelKey, ModelInfo> = {
  cube: {
    id: 'cube',
    label: 'ลูกบาศก์โฮโลแกรม',
    tagTitle: 'HOLO-CUBE v2.4',
    tagSub: 'สถานะ: ล็อกพิกัดพื้นผิวสำเร็จ',
  },
  solar: {
    id: 'solar',
    label: 'ระบบดาวเคราะห์',
    tagTitle: 'ORBITAL SYSTEM',
    tagSub: 'จำลองวงโคจร 3 แกนเรียลไทม์',
  },
  crystal: {
    id: 'crystal',
    label: 'เพชรคริสตัล',
    tagTitle: 'ENERGY CRYSTAL',
    tagSub: 'ความหนาแน่นพลังงาน: 98.4%',
  },
};