export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: number;
  attachments?: Attachment[];
  isThinking?: boolean;
  media?: GeneratedMedia;
}

export interface GeneratedMedia {
  type: 'image' | 'video';
  url: string; // Base64 or Blob URL
  mimeType: string;
}

export interface Attachment {
  name: string;
  mimeType: string;
  data: string; // Base64
}

export enum OmniMode {
  PULSE = 'PULSE_MODE',
  INDIA = 'INDIA_MODE',
  DUAL = 'DUAL_MODE'
}

export interface ExpertProfile {
  id: string;
  name: string;
  role: string;
  icon: string;
  color: string;
}

export interface GenerationConfig {
  imageSize: '1K' | '2K' | '4K';
  videoAspectRatio: '16:9' | '9:16';
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  apiKey: string | null;
  mode: OmniMode;
}