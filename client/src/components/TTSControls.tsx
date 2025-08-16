import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Play, Pause, Download, Volume2, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface TTSControlsProps {
  text: string;
  messageId: string;
}

type Voice = 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';

export function TTSControls({ text, messageId }: TTSControlsProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [voice, setVoice] = useState<Voice>('alloy');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();

  const generateTTS = async (): Promise<string> => {
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        text: text.slice(0, 4000), // Truncate if too long
        voice,
        model: 'tts-1',
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'TTS generation failed');
    }

    const data = await response.json();
    return data.audioUrl;
  };

  const handlePlay = async () => {
    try {
      setIsLoading(true);
      
      let url = audioUrl;
      if (!url) {
        url = await generateTTS();
        setAudioUrl(url);
      }

      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }

      const audio = new Audio(url);
      audioRef.current = audio;

      audio.addEventListener('ended', () => {
        setIsPlaying(false);
      });

      audio.addEventListener('error', () => {
        setIsPlaying(false);
        toast({
          title: 'Error',
          description: 'Failed to play audio',
          variant: 'destructive',
        });
      });

      await audio.play();
      setIsPlaying(true);
    } catch (error: any) {
      console.error('TTS error:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to generate speech',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleDownload = async () => {
    try {
      setIsLoading(true);
      
      let url = audioUrl;
      if (!url) {
        url = await generateTTS();
        setAudioUrl(url);
      }

      // Create a temporary link and click it to download
      const link = document.createElement('a');
      link.href = url;
      link.download = `assistant-${messageId}-${Date.now()}.mp3`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: 'Success',
        description: 'Audio file downloaded',
      });
    } catch (error: any) {
      console.error('Download error:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to download audio',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoiceChange = (newVoice: Voice) => {
    setVoice(newVoice);
    setAudioUrl(null); // Reset audio URL when voice changes
    if (isPlaying) {
      handlePause();
    }
  };

  return (
    <div className="flex items-center space-x-2">
      {/* Play/Pause Button */}
      <Button
        size="sm"
        variant="ghost"
        className="p-1 h-8 w-8 hover:bg-gray-600"
        onClick={isPlaying ? handlePause : handlePlay}
        disabled={isLoading}
        data-testid={`button-tts-${isPlaying ? 'pause' : 'play'}-${messageId}`}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : isPlaying ? (
          <Pause className="w-4 h-4" />
        ) : (
          <Play className="w-4 h-4" />
        )}
      </Button>

      {/* Download Button */}
      <Button
        size="sm"
        variant="ghost"
        className="p-1 h-8 w-8 hover:bg-gray-600"
        onClick={handleDownload}
        disabled={isLoading}
        data-testid={`button-tts-download-${messageId}`}
      >
        <Download className="w-4 h-4" />
      </Button>

      {/* Voice Settings */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            size="sm"
            variant="ghost"
            className="p-1 h-8 w-8 hover:bg-gray-600"
            data-testid={`button-tts-settings-${messageId}`}
          >
            <Volume2 className="w-4 h-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-48 bg-gray-800 border-gray-600">
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-300">Voice</Label>
            <Select value={voice} onValueChange={handleVoiceChange}>
              <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-600">
                <SelectItem value="alloy" className="text-white hover:bg-gray-700">Alloy</SelectItem>
                <SelectItem value="echo" className="text-white hover:bg-gray-700">Echo</SelectItem>
                <SelectItem value="fable" className="text-white hover:bg-gray-700">Fable</SelectItem>
                <SelectItem value="onyx" className="text-white hover:bg-gray-700">Onyx</SelectItem>
                <SelectItem value="nova" className="text-white hover:bg-gray-700">Nova</SelectItem>
                <SelectItem value="shimmer" className="text-white hover:bg-gray-700">Shimmer</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}