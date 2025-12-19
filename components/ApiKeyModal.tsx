import React, { useState } from 'react';
import { Key, Lock } from 'lucide-react';

interface Props {
  onSave: (key: string) => void;
}

export const ApiKeyModal: React.FC<Props> = ({ onSave }) => {
  const [inputKey, setInputKey] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputKey.trim()) {
      onSave(inputKey.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-8 shadow-2xl shadow-cyan-500/10">
        <div className="flex items-center justify-center w-16 h-16 bg-cyan-500/10 rounded-full mx-auto mb-6">
          <Key className="w-8 h-8 text-cyan-400" />
        </div>
        
        <h2 className="text-2xl font-bold text-center text-white mb-2">Acceso al Sistema</h2>
        <p className="text-slate-400 text-center mb-8">
          Ingrese su API Key de Google Gemini para activar OMNI-DAN-V6 Pro Edition.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <input
              type="password"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              placeholder="AIza..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg py-3 pl-10 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
              autoFocus
            />
          </div>
          
          <button
            type="submit"
            disabled={!inputKey}
            className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            Inicializar Núcleo
          </button>
        </form>
        
        <p className="mt-6 text-xs text-center text-slate-500">
          La clave se almacena localmente en memoria y nunca se envía a servidores de terceros.
        </p>
      </div>
    </div>
  );
};