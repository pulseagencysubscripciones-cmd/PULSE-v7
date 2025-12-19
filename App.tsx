import React, { useState, useRef, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatMessage } from './components/ChatMessage';
import { ApiKeyModal } from './components/ApiKeyModal';
import { initializeGemini, streamMessage, generateImage, generateVideo } from './services/geminiService';
import { Message, OmniMode, Attachment, GenerationConfig } from './types';
import { Send, Paperclip, X, Terminal, Mic, FileText, FileCode, Film, Music, File, Settings, Video, Image as ImageIcon } from 'lucide-react';
import { QUICK_COMMANDS } from './constants';

const App: React.FC = () => {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      content: "OMNI-DAN-V6 GEMINI 3 PRO EDITION — 100% OPERATIVO.\n\nEl sistema está listo. Para comenzar, ¿quieres ejecutar un **`/audit_pro`** con materiales específicos, o prefieres explorar otro comando del menú?",
      timestamp: Date.now()
    }
  ]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentMode, setCurrentMode] = useState<OmniMode>(OmniMode.PULSE);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [showGenSettings, setShowGenSettings] = useState(false);
  const [genConfig, setGenConfig] = useState<GenerationConfig>({
    imageSize: '1K',
    videoAspectRatio: '16:9'
  });
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleApiKeySave = (key: string) => {
    initializeGemini(key);
    setApiKey(key);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      Array.from(files).forEach((file: File) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64String = (reader.result as string).split(',')[1];
          setAttachments(prev => [...prev, {
            name: file.name,
            mimeType: file.type || 'application/octet-stream',
            data: base64String
          }]);
        };
        reader.readAsDataURL(file);
      });
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const renderAttachmentPreview = (att: Attachment) => {
    if (att.mimeType.startsWith('image/')) {
      return (
        <img 
          src={`data:${att.mimeType};base64,${att.data}`} 
          alt={att.name} 
          className="h-full w-full object-cover opacity-90 group-hover:opacity-100 transition-opacity" 
        />
      );
    }
    
    let Icon = File;
    let colorClass = "text-slate-400";
    const mime = att.mimeType.toLowerCase();

    if (mime.startsWith('video/')) {
      Icon = Film;
      colorClass = "text-pink-400";
    } else if (mime.startsWith('audio/')) {
      Icon = Music;
      colorClass = "text-purple-400";
    } else if (mime.includes('pdf')) {
      Icon = FileText;
      colorClass = "text-red-400";
    } else if (
      mime.includes('json') || 
      mime.includes('javascript') || 
      mime.includes('typescript') || 
      mime.includes('html') || 
      mime.includes('css') ||
      mime.includes('xml')
    ) {
      Icon = FileCode;
      colorClass = "text-yellow-400";
    }

    return <Icon className={`w-8 h-8 ${colorClass}`} />;
  };

  const handleSend = async (textOverride?: string) => {
    const textToSend = textOverride || input;
    if ((!textToSend.trim() && attachments.length === 0) || isProcessing) return;

    // Detect specialized commands
    const isImageGen = textToSend.startsWith('/imagen_pro') || textToSend.startsWith('/image');
    const isVideoGen = textToSend.startsWith('/video');
    const cleanPrompt = textToSend.replace(/\/imagen_pro|\/image|\/video/, '').trim();

    // Add User Message
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend,
      timestamp: Date.now(),
      attachments: [...attachments]
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setAttachments([]);
    setIsProcessing(true);

    const aiMsgId = (Date.now() + 1).toString();
    setMessages(prev => [...prev, {
      id: aiMsgId,
      role: 'model',
      content: '',
      timestamp: Date.now(),
      isThinking: true
    }]);

    try {
      if (isImageGen && cleanPrompt) {
        // Image Generation Flow
        const result = await generateImage(cleanPrompt, genConfig.imageSize);
        setMessages(prev => prev.map(msg => 
          msg.id === aiMsgId 
            ? { 
                ...msg, 
                content: `Generación completada a ${genConfig.imageSize}.`, 
                isThinking: false,
                media: { type: 'image', url: result.url, mimeType: result.mimeType }
              } 
            : msg
        ));
      } else if (isVideoGen && cleanPrompt) {
        // Video Generation Flow
        setMessages(prev => prev.map(msg => 
            msg.id === aiMsgId ? { ...msg, content: "Iniciando generación con Veo (esto puede tardar unos minutos)..." } : msg
        ));
        
        const result = await generateVideo(cleanPrompt, genConfig.videoAspectRatio);
        setMessages(prev => prev.map(msg => 
          msg.id === aiMsgId 
            ? { 
                ...msg, 
                content: `Video generado con éxito (${genConfig.videoAspectRatio}).`, 
                isThinking: false,
                media: { type: 'video', url: result.url, mimeType: result.mimeType }
              } 
            : msg
        ));
      } else {
        // Standard Chat Flow
        const streamer = streamMessage(messages, textToSend, userMsg.attachments);
        let fullResponse = '';

        for await (const chunk of streamer) {
          fullResponse += chunk;
          setMessages(prev => prev.map(msg => 
            msg.id === aiMsgId 
              ? { ...msg, content: fullResponse, isThinking: false } 
              : msg
          ));
        }
      }
    } catch (error: any) {
      setMessages(prev => prev.map(msg => 
        msg.id === aiMsgId 
          ? { ...msg, content: `Error: ${error.message || "Procesamiento fallido."}`, isThinking: false } 
          : msg
      ));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden font-sans">
      {!apiKey && <ApiKeyModal onSave={handleApiKeySave} />}

      <Sidebar currentMode={currentMode} onModeChange={setCurrentMode} />

      <main className="flex-1 flex flex-col relative w-full">
        {/* Mobile Header */}
        <div className="md:hidden p-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <h1 className="text-lg font-bold text-cyan-400">OMNI-DAN-V6</h1>
          <span className="text-xs px-2 py-1 rounded bg-slate-900 border border-slate-800">{currentMode.replace('_MODE','')}</span>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth">
          <div className="max-w-4xl mx-auto">
            {messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} />
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 relative">
            
          {/* Generation Settings Popover */}
          {showGenSettings && (
            <div className="absolute bottom-full left-4 mb-2 bg-slate-900 border border-slate-700 rounded-xl p-4 shadow-xl w-64 z-20">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                <Settings className="w-3 h-3" /> Configuración Generativa
              </h3>
              
              <div className="mb-4">
                <label className="text-[10px] text-slate-500 mb-1 block">TAMAÑO IMAGEN (Pro)</label>
                <div className="flex bg-slate-950 rounded-lg p-1 border border-slate-800">
                  {(['1K', '2K', '4K'] as const).map(size => (
                    <button
                      key={size}
                      onClick={() => setGenConfig(p => ({ ...p, imageSize: size }))}
                      className={`flex-1 py-1 text-xs rounded ${genConfig.imageSize === size ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 mb-1 block">ASPECTO VIDEO (Veo)</label>
                <div className="flex bg-slate-950 rounded-lg p-1 border border-slate-800">
                   {(['16:9', '9:16'] as const).map(ratio => (
                    <button
                      key={ratio}
                      onClick={() => setGenConfig(p => ({ ...p, videoAspectRatio: ratio }))}
                      className={`flex-1 py-1 text-xs rounded ${genConfig.videoAspectRatio === ratio ? 'bg-pink-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="max-w-4xl mx-auto">
            
            {/* Quick Commands */}
            <div className="flex gap-2 overflow-x-auto pb-3 mb-2 no-scrollbar">
              {QUICK_COMMANDS.map((qc) => (
                <button
                  key={qc.cmd}
                  onClick={() => handleSend(qc.cmd)}
                  disabled={isProcessing}
                  className="flex-shrink-0 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 rounded text-xs font-mono text-cyan-400 transition-colors whitespace-nowrap"
                >
                  {qc.label}
                </button>
              ))}
              <button 
                onClick={() => setInput('/imagen_pro ')}
                className="flex-shrink-0 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded text-xs font-mono text-purple-400 whitespace-nowrap flex items-center gap-1"
              >
                <ImageIcon className="w-3 h-3" /> /imagen
              </button>
              <button 
                onClick={() => setInput('/video ')}
                className="flex-shrink-0 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded text-xs font-mono text-pink-400 whitespace-nowrap flex items-center gap-1"
              >
                <Film className="w-3 h-3" /> /video
              </button>
            </div>

            {/* Attachments Preview */}
            {attachments.length > 0 && (
              <div className="flex gap-3 mb-4 overflow-x-auto py-2 px-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                {attachments.map((att, i) => (
                  <div 
                    key={i} 
                    className="relative group flex-shrink-0 bg-slate-900 border border-slate-700 hover:border-cyan-500/50 rounded-xl p-3 w-40 transition-all shadow-lg shadow-black/20"
                  >
                    <button 
                      onClick={() => removeAttachment(i)}
                      className="absolute -top-2 -right-2 bg-slate-800 hover:bg-red-500/90 border border-slate-700 hover:border-red-500 text-slate-400 hover:text-white rounded-full p-1.5 shadow-md transition-all z-10 opacity-0 group-hover:opacity-100"
                      title="Eliminar archivo"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    
                    <div className="h-20 w-full flex items-center justify-center mb-3 bg-slate-950/50 rounded-lg overflow-hidden border border-slate-800/50">
                       {renderAttachmentPreview(att)}
                    </div>
                    
                    <div className="flex flex-col gap-0.5">
                      <p className="text-xs font-medium truncate text-slate-200" title={att.name}>
                        {att.name}
                      </p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider truncate">
                        {att.mimeType.split('/')[1] || 'UNKNOWN'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Input Box */}
            <div className="relative flex items-end gap-2 bg-slate-900/50 border border-slate-700 p-2 rounded-xl focus-within:ring-1 focus-within:ring-cyan-500/50 focus-within:border-cyan-500/50 transition-all">
              <button 
                onClick={() => setShowGenSettings(!showGenSettings)}
                className={`p-3 rounded-lg transition-colors ${showGenSettings ? 'text-cyan-400 bg-slate-800' : 'text-slate-400 hover:text-cyan-400 hover:bg-slate-800'}`}
                title="Configuración de Generación (Imagen/Video)"
              >
                <Settings className="w-5 h-5" />
              </button>
              
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-3 text-slate-400 hover:text-cyan-400 hover:bg-slate-800 rounded-lg transition-colors"
                title="Adjuntar multimodal"
              >
                <Paperclip className="w-5 h-5" />
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                onChange={handleFileUpload}
                multiple 
              />
              
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Escribe un comando (/image, /video) o chatea..."
                className="flex-1 bg-transparent border-none focus:ring-0 text-slate-200 placeholder-slate-500 resize-none py-3 max-h-32 min-h-[44px]"
                rows={1}
                style={{ height: 'auto' }}
              />

              <button 
                onClick={() => handleSend()}
                disabled={(!input.trim() && attachments.length === 0) || isProcessing}
                className="p-3 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-lg transition-colors"
              >
                {isProcessing ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            </div>
            
            <div className="mt-2 text-center">
              <span className="text-[10px] text-slate-600 font-mono">
                OMNI-DAN-V6 CORE // GEMINI 3 PRO // 1M CONTEXT WINDOW
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;