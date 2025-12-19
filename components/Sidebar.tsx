import React from 'react';
import { EXPERTS } from '../constants';
import { OmniMode } from '../types';
import { Activity, Shield, Cpu, Zap, Radio } from 'lucide-react';

interface Props {
  currentMode: OmniMode;
  onModeChange: (mode: OmniMode) => void;
}

export const Sidebar: React.FC<Props> = ({ currentMode, onModeChange }) => {
  return (
    <div className="w-80 h-screen bg-slate-950 border-r border-slate-800 flex flex-col hidden md:flex">
      {/* Header */}
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">
          OMNI-DAN-V6
        </h1>
        <div className="flex items-center gap-2 mt-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
          </span>
          <span className="text-xs font-mono text-cyan-500 tracking-wider">GEMINI 3 PRO ONLINE</span>
        </div>
      </div>

      {/* Modes */}
      <div className="p-6">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Modo Operativo</h3>
        <div className="space-y-2">
          {Object.values(OmniMode).map((mode) => (
            <button
              key={mode}
              onClick={() => onModeChange(mode)}
              className={`w-full text-left px-4 py-3 rounded-lg border transition-all duration-200 flex items-center gap-3 ${
                currentMode === mode
                  ? 'bg-cyan-950/30 border-cyan-500/50 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.1)]'
                  : 'bg-slate-900 border-transparent text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {mode === OmniMode.PULSE && <Activity className="w-4 h-4" />}
              {mode === OmniMode.INDIA && <Shield className="w-4 h-4" />}
              {mode === OmniMode.DUAL && <Cpu className="w-4 h-4" />}
              <span className="text-sm font-mono">{mode.replace('_MODE', '')}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Experts Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Micro-Expertos Activos</h3>
        <div className="grid grid-cols-1 gap-3">
          {EXPERTS.map((expert) => (
            <div key={expert.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-900/50 border border-slate-800/50">
              <div className={`p-2 rounded-md bg-slate-950 border border-slate-800 ${expert.color}`}>
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-200">{expert.name}</div>
                <div className="text-[10px] text-slate-500 uppercase">{expert.role}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* System Stats Footer */}
      <div className="p-4 bg-slate-950 border-t border-slate-800 text-[10px] font-mono text-slate-600">
        <div className="flex justify-between mb-1">
          <span>LATENCY</span>
          <span className="text-green-500">14ms</span>
        </div>
        <div className="flex justify-between mb-1">
          <span>CONTEXT</span>
          <span className="text-blue-500">1M TOKENS</span>
        </div>
        <div className="flex justify-between">
          <span>VERSION</span>
          <span>V6.2.0-PRO</span>
        </div>
      </div>
    </div>
  );
};