'use client';

import React from 'react';
import { ColorTheme, ModelInfo } from '../constants/arConfig';

interface ArFloatingTagProps {
  tagRef: React.RefObject<HTMLDivElement | null>;
  visible: boolean;
  modelInfo: ModelInfo;
  scale: number;
  theme: ColorTheme;
}

export default function ArFloatingTag({
  tagRef,
  visible,
  modelInfo,
  scale,
  theme,
}: ArFloatingTagProps) {
  return (
    <div
      ref={tagRef}
      style={{
        opacity: visible ? 1 : 0,
        pointerEvents: 'none',
        willChange: 'transform',
      }}
      className="absolute top-0 left-0 z-10 transition-opacity duration-200"
    >
      <div className="flex items-center gap-2 -translate-x-1/2 -translate-y-full pb-3">
        <div className="bg-slate-950/80 backdrop-blur-md border border-white/20 px-3 py-2 rounded-xl shadow-xl min-w-[175px]">
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[11px] font-bold tracking-wider ${theme.textClass}`}>
              {modelInfo.tagTitle}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300 font-mono">
              {scale.toFixed(1)}x
            </span>
          </div>
          <p className="text-[11px] text-slate-300 mt-0.5">{modelInfo.tagSub}</p>
        </div>
      </div>
    </div>
  );
}