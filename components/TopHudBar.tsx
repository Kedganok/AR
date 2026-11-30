'use client';

import React from 'react';
import { ColorTheme } from '../constants/arConfig';

interface TopHudBarProps {
  isLiveCamera: boolean;
  onToggleCamera: () => void;
  onSwitchFacing: () => void;
  onOpenModal: () => void;
  theme: ColorTheme;
}

export default function TopHudBar({
  isLiveCamera,
  onToggleCamera,
  onSwitchFacing,
  onOpenModal,
  theme,
}: TopHudBarProps) {
  return (
    <header className="absolute top-0 left-0 right-0 z-20 flex flex-wrap items-center justify-between gap-2 p-4 pointer-events-none">
      <div className="flex items-center gap-2.5 bg-slate-900/75 backdrop-blur-md border border-white/15 px-3.5 py-2 rounded-2xl pointer-events-auto shadow-lg">
        <span
          className={`w-2.5 h-2.5 rounded-full animate-pulse ${
            isLiveCamera ? 'bg-red-500' : theme.bgClass
          }`}
        />
        <div>
          <h1 className="text-sm font-bold tracking-wider text-white">
            WEBAR <span className={theme.textClass}>STUDIO</span>
          </h1>
          <p className="text-[11px] text-slate-400">
            {isLiveCamera ? 'โหมดกล้องจริง (Live AR)' : 'โหมดจำลอง (Demo Mode)'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 pointer-events-auto">
        <button
          onClick={onToggleCamera}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition border backdrop-blur-md shadow-lg ${
            isLiveCamera
              ? 'bg-red-500/20 border-red-400/50 text-red-200 hover:bg-red-500/30'
              : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/30'
          }`}
        >
          {isLiveCamera ? 'ปิดกล้อง (Demo Mode)' : 'เปิดกล้องจริง (Live AR)'}
        </button>

        {isLiveCamera && (
          <button
            onClick={onSwitchFacing}
            title="สลับกล้องหน้า/หลัง"
            className="p-2 rounded-xl bg-slate-900/75 border border-white/15 text-slate-200 hover:bg-slate-800 backdrop-blur-md transition text-xs font-medium"
          >
            สลับกล้อง
          </button>
        )}

        <button
          onClick={onOpenModal}
          className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900/75 border border-white/15 text-slate-200 hover:bg-slate-800 backdrop-blur-md transition shadow-lg"
        >
          โครงสร้าง Next.js + AR
        </button>
      </div>
    </header>
  );
}