export const APP_CONFIG = {
  name: 'Voice Comparer',
  version: '1.0.0',
  description: 'AI-powered voice comparison for speaker identification',
  author: 'Voice Comparer Team'
};

export const AUDIO_CONFIG = {
  maxFileSize: 10 * 1024 * 1024, // 10MB
  supportedTypes: [
    'audio/mp3',
    'audio/wav',
    'audio/mpeg',
    'audio/mp4',
    'audio/aac',
    'audio/ogg',
    'audio/m4a'
  ],
  supportedExtensions: ['.mp3', '.wav', '.mp4', '.aac', '.ogg', '.m4a'],
  recommendedDuration: {
    min: 30, // 30 seconds
    max: 300 // 5 minutes
  }
};

export const ANALYSIS_CONFIG = {
  confidenceThreshold: 0.5,
  highConfidenceThreshold: 0.7,
  processingTimeout: 60000, // 60 seconds
  retryAttempts: 3
};

export const UI_CONFIG = {
  animationDuration: 200,
  loadingMinTime: 1000, // Minimum loading time for UX
  toastDuration: 5000
};

export const API_CONFIG = {
  endpoints: {
    compare: '/api/compare-voices',
    status: '/api/status'
  },
  timeout: 30000 // 30 seconds
};

export const ERROR_MESSAGES = {
  fileType: 'Please upload a valid audio file (MP3, WAV, MP4, AAC, OGG, M4A)',
  fileSize: 'File size must be less than 10MB',
  uploadFailed: 'Failed to upload audio file',
  analysisFailed: 'Failed to analyze voices. Please try again.',
  networkError: 'Network error. Please check your connection.',
  serverError: 'Server error. Please try again later.',
  bothFilesRequired: 'Please upload both audio files',
  invalidResponse: 'Invalid response from server'
};

export const SUCCESS_MESSAGES = {
  filesUploaded: 'Audio files uploaded successfully',
  analysisComplete: 'Voice analysis completed',
  filesReset: 'Files cleared successfully'
};

export const FEATURE_FLAGS = {
  enableAdvancedAnalysis: false,
  enableBatchProcessing: false,
  enableRealTimeAnalysis: false,
  enableAudioVisualization: false,
  enableExportResults: true
};
