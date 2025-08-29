export interface AudioFile {
  file: File;
  url: string;
  name: string;
}

export interface VoicePrint {
  pitch: number;
  formants: number[];
  spectralCentroid: number;
  mfcc: number[];
  energy: number;
}

export interface ComparisonDetails {
  pitchSimilarity: number;
  formantSimilarity: number;
  spectralSimilarity: number;
  mfccSimilarity: number;
  overallSimilarity: number;
}

export interface VoiceComparisonResult {
  isSameSpeaker: boolean;
  confidence: number;
  analysis: {
    voicePrint1: VoicePrint;
    voicePrint2: VoicePrint;
    similarity: number;
    comparisonDetails: ComparisonDetails;
  };
  service: string;
  processingTime: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface VoiceAnalysisService {
  name: string;
  available: boolean;
  description: string;
}

export interface AudioUploadError {
  type: 'file-type' | 'file-size' | 'upload' | 'processing';
  message: string;
}

export interface VoiceFeatures {
  pitch: number[];
  formants: number[];
  spectralEnvelope: number[];
  speakingRate: number;
  voiceQuality: string;
}
