'use client';

import React from 'react';
import {
  COLOR_THEMES,
  MODELS_INFO,
  ColorKey,
  ColorTheme,
  ModelKey,
} from '../constants/arConfig';

interface ToggleChipProps {
  label: string;
  active: boolean;
  onClick: () => void;
}

function ToggleChip({ label, active, onClick }: ToggleChipProps) {
  return (
    <button
      onClick={onClick}
      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
        active
          ? 'bg-white/15 border-white/30 text-white'
          : 'bg-transparent border-white/10 text-slate-500 hover:text-slate-300'
      }`}
    >
      {label}
    </button>
  );
}

interface ControlDockProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  selectedModel: ModelKey;
  onSelectModel: (model: ModelKey) => void;
  selectedColor: ColorKey;
  onSelectColor: (color: ColorKey) => void;
  scale: number;
  onChangeScale: (val: number) => void;
  heightOffset: number;
  onChangeHeight: (val: number) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  showTag: boolean;
  onToggleTag: () => void;
  theme: ColorTheme;
}

export default function ControlDock({
  isOpen,
  onToggleOpen,
  selectedModel,
  onSelectModel,
  selectedColor,
  onSelectColor,
  scale,
  onChangeScale,
  heightOffset,
  onChangeHeight,
  autoRotate,
  onToggleAutoRotate,
  showGrid,
  onToggleGrid,
  showTag,
  onToggleTag,
  theme,
}: ControlDockProps) {
  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[94%] max-w-xl">
      <div className="bg-slate-900/80 backdrop-blur-xl border border-white/15 rounded-3xl shadow-2xl overflow-hidden text-white">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
          <span className="text-xs font-semibold tracking-wide text-slate-300">
            แผงควบคุมวัตถุ 3D AR
          </span>
          <button
            onClick={onToggleOpen}
            className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded-lg bg-white/5 transition"
          >
            {isOpen ? 'ซ่อนแผงควบคุม ▼' : 'แสดงแผงควบคุม ▲'}
          </button>
        </div>

        {isOpen && (
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {Object.values(MODELS_INFO).map((item) => {
                const active = selectedModel === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectModel(item.id)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-medium border transition ${
                      active
                        ? `bg-white/15 ${theme.borderClass} text-white shadow-inner`
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">สีโฮโลแกรม:</span>
                {(Object.entries(COLOR_THEMES) as [ColorKey, ColorTheme][]).map(
                  ([key, colorObj]) => (
                    <button
                      key={key}
                      onClick={() => onSelectColor(key)}
                      aria-label={colorObj.name}
                      className={`w-6 h-6 rounded-full transition transform ${
                        colorObj.bgClass
                      } ${
                        selectedColor === key
                          ? 'ring-2 ring-white scale-110'
                          : 'opacity-60 hover:opacity-100'
                      }`}
                    />
                  )
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <ToggleChip
                  label="หมุนอัตโนมัติ"
                  active={autoRotate}
                  onClick={onToggleAutoRotate}
                />
                <ToggleChip
                  label="กริดพื้นผิว"
                  active={showGrid}
                  onClick={onToggleGrid}
                />
                <ToggleChip
                  label="ป้าย AR"
                  active={showTag}
                  onClick={onToggleTag}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-white/5 px-3 py-2 rounded-xl border border-white/10">
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>ขนาดวัตถุ (Scale)</span>
                  <span className="font-mono">{scale.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.1"
                  value={scale}
                  onChange={(e) => onChangeScale(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div className="bg-white/5 px-3 py-2 rounded-xl border border-white/10">
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>ระดับความสูง (Elevation)</span>
                  <span className="font-mono">{heightOffset.toFixed(1)}m</span>
                </div>
                <input
                  type="range"
                  min="-0.8"
                  max="1.2"
                  step="0.1"
                  value={heightOffset}
                  onChange={(e) => onChangeHeight(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}