import { AudioUploadError } from '@/types';

export const SUPPORTED_AUDIO_TYPES = [
  'audio/mp3',
  'audio/wav', 
  'audio/mpeg',
  'audio/mp4',
  'audio/aac',
  'audio/ogg',
  'audio/m4a'
];

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export function validateAudioFile(file: File): AudioUploadError | null {
  // Check file type
  if (!SUPPORTED_AUDIO_TYPES.includes(file.type)) {
    return {
      type: 'file-type',
      message: 'Please upload a valid audio file (MP3, WAV, MP4, AAC, OGG, M4A)'
    };
  }

  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    return {
      type: 'file-size',
      message: `File size must be less than ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB`
    };
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  
  if (minutes === 0) {
    return `${remainingSeconds}s`;
  }
  
  return `${minutes}m ${remainingSeconds}s`;
}

export function getAudioDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    const objectUrl = URL.createObjectURL(file);
    
    audio.addEventListener('loadedmetadata', () => {
      URL.revokeObjectURL(objectUrl);
      resolve(audio.duration);
    });
    
    audio.addEventListener('error', () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load audio file'));
    });
    
    audio.src = objectUrl;
  });
}

export async function convertToWav(file: File): Promise<Blob> {
  // This is a placeholder for audio conversion
  // In a real implementation, you might use Web Audio API or a library
  // For now, return the original file
  return file;
}

export function generateAudioFingerprint(audioBuffer: ArrayBuffer): string {
  // Simple hash function for audio comparison
  // In a real implementation, you would extract audio features
  let hash = 0;
  const uint8Array = new Uint8Array(audioBuffer);
  
  for (let i = 0; i < uint8Array.length; i += 1000) {
    hash = ((hash << 5) - hash + uint8Array[i]) & 0xffffffff;
  }
  
  return hash.toString(16);
}
