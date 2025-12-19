import React from 'react';
import { Message } from '../types';
import { User, Bot, Paperclip } from 'lucide-react';

interface Props {
  message: Message;
}

export const ChatMessage: React.FC<Props> = ({ message }) => {
  const isUser = message.role === 'user';

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[85%] md:max-w-[75%] gap-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar */}
        <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center border ${
          isUser 
            ? 'bg-slate-800 border-slate-700 text-slate-300' 
            : 'bg-cyan-950/30 border-cyan-500/30 text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.15)]'
        }`}>
          {isUser ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
        </div>

        {/* Content */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
          <div className={`relative p-4 rounded-xl border w-full ${
            isUser 
              ? 'bg-slate-800 border-slate-700 text-slate-100' 
              : 'bg-slate-900/80 border-slate-800 text-slate-200'
          }`}>
            {/* Attachments */}
            {message.attachments && message.attachments.length > 0 && (
              <div className="flex gap-2 mb-3 flex-wrap justify-end">
                {message.attachments.map((att, i) => (
                  <div key={i} className="text-xs flex items-center gap-2 bg-slate-950/50 px-2 py-1 rounded border border-slate-700">
                    <Paperclip className="w-3 h-3 text-slate-400" />
                    <span className="max-w-[150px] truncate">{att.name}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Generated Media */}
            {message.media && (
              <div className="mb-4 rounded-lg overflow-hidden border border-slate-700/50 bg-black/20">
                {message.media.type === 'image' ? (
                  <img src={message.media.url} alt="Generated Content" className="w-full h-auto" />
                ) : (
                  <video controls className="w-full h-auto" src={message.media.url}>
                    Tu navegador no soporta el tag de video.
                  </video>
                )}
                <div className="p-2 bg-slate-950/50 text-[10px] text-cyan-400 font-mono text-center uppercase">
                  {message.media.type === 'image' ? 'Gemini Nano Banana Pro' : 'Veo 3.1 Fast Generate'}
                </div>
              </div>
            )}

            {/* Text Content - Simple formatting for bold and code blocks */}
            {message.content && (
              <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap font-sans leading-relaxed">
                {message.content.split('```').map((part, index) => {
                  if (index % 2 === 1) {
                    // Code block
                    return (
                      <div key={index} className="my-2 bg-slate-950 rounded-lg border border-slate-800 p-3 overflow-x-auto">
                        <code className="font-mono text-xs text-cyan-300">{part}</code>
                      </div>
                    );
                  } else {
                    const bolded = part.split(/(\*\*.*?\*\*)/g).map((subPart, i) => 
                      subPart.startsWith('**') && subPart.endsWith('**') 
                        ? <strong key={i} className="text-white font-bold">{subPart.slice(2, -2)}</strong> 
                        : subPart
                    );
                    return <span key={index}>{bolded}</span>;
                  }
                })}
              </div>
            )}

            {/* Thinking Indicator */}
            {message.isThinking && (
              <div className="mt-2 flex items-center gap-2 text-xs text-cyan-500 font-mono">
                <span className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse"></span>
                <span>
                   {message.content.includes("Video") ? "GENERANDO VEO VIDEO..." : "PROCESANDO DEEP THINK..."}
                </span>
              </div>
            )}
          </div>
          <div className="mt-1 text-[10px] text-slate-600 font-mono uppercase">
            {isUser ? 'Usuario' : 'OMNI-DAN-V6 CORE'} • {new Date(message.timestamp).toLocaleTimeString()}
          </div>
        </div>
      </div>
    </div>
  );
};