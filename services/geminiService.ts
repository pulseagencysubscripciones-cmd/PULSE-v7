import { GoogleGenAI, GenerateContentResponse, Chat } from "@google/genai";
import { SYSTEM_PROMPT } from "../constants";
import { Message, Attachment } from "../types";

let client: GoogleGenAI | null = null;
let chatSession: Chat | null = null;
let currentApiKey: string | null = null;

export const initializeGemini = (apiKey: string) => {
  client = new GoogleGenAI({ apiKey });
  currentApiKey = apiKey;
  chatSession = null;
};

const getClient = () => {
  if (!client) throw new Error("GoogleGenAI client not initialized");
  return client;
};

export const streamMessage = async function* (
  history: Message[],
  newMessage: string,
  attachments: Attachment[] = []
): AsyncGenerator<string, void, unknown> {
  const ai = getClient();

  // If no chat session exists or we want to ensure system prompt is fresh
  if (!chatSession) {
    chatSession = ai.chats.create({
      model: 'gemini-3-pro-preview', // Standard chat and analysis model
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
        topK: 64,
        topP: 0.95,
      },
    });
  }

  // Guidelines: chat.sendMessageStream only accepts the message parameter
  let message: string | any[] = newMessage;

  if (attachments.length > 0) {
    // Explicitly type parts as any[] so we can push the text part.
    const parts: any[] = attachments.map(att => ({
      inlineData: {
        mimeType: att.mimeType,
        data: att.data
      }
    }));
    parts.push({ text: newMessage });
    message = parts;
  }

  try {
    const resultStream = await chatSession.sendMessageStream({ message });

    for await (const chunk of resultStream) {
      const c = chunk as GenerateContentResponse;
      if (c.text) {
        yield c.text;
      }
    }
  } catch (error) {
    console.error("Gemini API Error:", error);
    yield "\n\n**ERROR DEL SISTEMA:** No se pudo conectar con el núcleo cognitivo de Gemini. Verifique su API Key o intente nuevamente.";
  }
};

export const generateImage = async (prompt: string, size: '1K' | '2K' | '4K'): Promise<{ url: string, mimeType: string }> => {
  const ai = getClient();
  
  // Model selection based on size (Pro for high quality)
  const model = size === '1K' ? 'gemini-2.5-flash-image' : 'gemini-3-pro-image-preview';

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          imageSize: size,
          aspectRatio: "1:1" // Defaulting to square for now, could be configurable
        }
      }
    });

    // Find image part
    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
                return {
                    url: `data:image/png;base64,${part.inlineData.data}`,
                    mimeType: 'image/png'
                };
            }
        }
    }
    throw new Error("No image generated");
  } catch (error) {
    console.error("Image Generation Error:", error);
    throw error;
  }
};

export const generateVideo = async (prompt: string, aspectRatio: '16:9' | '9:16'): Promise<{ url: string, mimeType: string }> => {
  const ai = getClient();
  
  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p', // Default for fast preview
        aspectRatio: aspectRatio
      }
    });

    // Polling loop
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Poll every 5s
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Video generation failed: No URI returned");

    if (!currentApiKey) throw new Error("API Key missing for video download");

    // Fetch the video bytes
    const response = await fetch(`${downloadLink}&key=${currentApiKey}`);
    if (!response.ok) throw new Error("Failed to download video file");
    
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    
    return {
      url: url,
      mimeType: 'video/mp4'
    };

  } catch (error) {
    console.error("Video Generation Error:", error);
    throw error;
  }
};
