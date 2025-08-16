import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
});

const TTS_VOICES = [
  'alloy',
  'echo', 
  'fable',
  'onyx',
  'nova',
  'shimmer'
] as const;

export type TTSVoice = typeof TTS_VOICES[number];

export interface TTSRequest {
  text: string;
  voice?: TTSVoice;
  model?: 'tts-1' | 'tts-1-hd';
}

export interface TTSResponse {
  audioUrl: string;
  filename: string;
  size: number;
}

export class TTSService {
  private static readonly OUTPUT_DIR = path.join(process.cwd(), 'public', 'tts');
  private static readonly MAX_TEXT_LENGTH = 4096; // OpenAI limit
  private static readonly CLEANUP_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours

  static {
    // Ensure output directory exists
    if (!fs.existsSync(this.OUTPUT_DIR)) {
      fs.mkdirSync(this.OUTPUT_DIR, { recursive: true });
    }

    // Cleanup old files periodically
    setInterval(() => {
      this.cleanupOldFiles();
    }, this.CLEANUP_INTERVAL);
  }

  static async generateSpeech(request: TTSRequest): Promise<TTSResponse> {
    const { text, voice = 'alloy', model = 'tts-1' } = request;

    // Validate input
    if (!text.trim()) {
      throw new Error('Text cannot be empty');
    }

    if (text.length > this.MAX_TEXT_LENGTH) {
      throw new Error(`Text too long. Maximum ${this.MAX_TEXT_LENGTH} characters allowed`);
    }

    if (!TTS_VOICES.includes(voice)) {
      throw new Error(`Invalid voice. Must be one of: ${TTS_VOICES.join(', ')}`);
    }

    try {
      const response = await openai.audio.speech.create({
        model,
        voice,
        input: text,
        response_format: 'mp3',
      });

      // Generate unique filename
      const filename = `${randomUUID()}.mp3`;
      const filepath = path.join(this.OUTPUT_DIR, filename);

      // Convert response to buffer and save
      const buffer = Buffer.from(await response.arrayBuffer());
      fs.writeFileSync(filepath, buffer);

      return {
        audioUrl: `/tts/${filename}`,
        filename,
        size: buffer.length,
      };
    } catch (error: any) {
      console.error('TTS generation error:', error);
      
      if (error.status === 401) {
        throw new Error('Invalid OpenAI API key');
      } else if (error.status === 429) {
        throw new Error('Rate limit exceeded');
      } else if (error.status >= 500) {
        throw new Error('TTS service temporarily unavailable');
      }
      
      throw new Error(`TTS generation failed: ${error.message}`);
    }
  }

  static getAvailableVoices(): TTSVoice[] {
    return [...TTS_VOICES];
  }

  static async previewVoice(voice: TTSVoice): Promise<TTSResponse> {
    const previewText = `Hello! This is a preview of the ${voice} voice. How do you like the sound?`;
    
    return this.generateSpeech({
      text: previewText,
      voice,
      model: 'tts-1',
    });
  }

  private static cleanupOldFiles(): void {
    try {
      const files = fs.readdirSync(this.OUTPUT_DIR);
      const now = Date.now();
      const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days

      for (const file of files) {
        const filepath = path.join(this.OUTPUT_DIR, file);
        const stats = fs.statSync(filepath);
        
        if (now - stats.mtime.getTime() > maxAge) {
          fs.unlinkSync(filepath);
          console.log(`Cleaned up old TTS file: ${file}`);
        }
      }
    } catch (error) {
      console.error('TTS cleanup error:', error);
    }
  }

  static estimateCost(text: string, model: 'tts-1' | 'tts-1-hd' = 'tts-1'): number {
    // OpenAI TTS pricing is per character
    const costPer1MChars = model === 'tts-1' ? 15.00 : 30.00;
    return (text.length / 1_000_000) * costPer1MChars;
  }
}