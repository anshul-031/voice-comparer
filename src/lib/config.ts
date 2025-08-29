interface ServiceConfig {
  name: string;
  available: boolean;
  description: string;
  priority: number;
}

interface VoiceServiceConfig {
  azure: ServiceConfig;
  google: ServiceConfig;
  aws: ServiceConfig;
  mock: ServiceConfig;
}

export function getVoiceServiceConfig(): VoiceServiceConfig {
  return {
    azure: {
      name: 'Microsoft Azure Speech Services',
      available: !!(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION),
      description: 'Professional speaker verification using Azure Cognitive Services',
      priority: 1
    },
    google: {
      name: 'Google Cloud Speech-to-Text',
      available: !!(process.env.GOOGLE_CLOUD_PROJECT_ID && process.env.GOOGLE_APPLICATION_CREDENTIALS),
      description: 'Advanced speech recognition with speaker diarization',
      priority: 2
    },
    aws: {
      name: 'Amazon Transcribe',
      available: !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY),
      description: 'AWS-powered speech analysis and speaker identification',
      priority: 3
    },
    mock: {
      name: 'Demo Service',
      available: true,
      description: 'Mock service for demonstration purposes',
      priority: 999
    }
  };
}

export function getPreferredService(): string {
  const config = getVoiceServiceConfig();
  
  // Return the service with highest priority that's available
  const availableServices = Object.entries(config)
    .filter(([, service]) => service.available)
    .sort(([, a], [, b]) => a.priority - b.priority);
  
  return availableServices.length > 0 ? availableServices[0][0] : 'mock';
}

export function validateEnvironment(): {
  isValid: boolean;
  missingVars: string[];
  warnings: string[];
} {
  const missingVars: string[] = [];
  const warnings: string[] = [];
  
  // Check if any real service is configured
  const hasAzure = !!(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);
  const hasGoogle = !!(process.env.GOOGLE_CLOUD_PROJECT_ID && process.env.GOOGLE_APPLICATION_CREDENTIALS);
  const hasAWS = !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);
  
  if (!hasAzure && !hasGoogle && !hasAWS) {
    warnings.push('No external voice analysis service configured. Using demo mode with mock results.');
  }
  
  // Validate individual services
  if (process.env.AZURE_SPEECH_KEY && !process.env.AZURE_SPEECH_REGION) {
    missingVars.push('AZURE_SPEECH_REGION');
  }
  if (process.env.AZURE_SPEECH_REGION && !process.env.AZURE_SPEECH_KEY) {
    missingVars.push('AZURE_SPEECH_KEY');
  }
  
  if (process.env.GOOGLE_CLOUD_PROJECT_ID && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    missingVars.push('GOOGLE_APPLICATION_CREDENTIALS');
  }
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS && !process.env.GOOGLE_CLOUD_PROJECT_ID) {
    missingVars.push('GOOGLE_CLOUD_PROJECT_ID');
  }
  
  if (process.env.AWS_ACCESS_KEY_ID && !process.env.AWS_SECRET_ACCESS_KEY) {
    missingVars.push('AWS_SECRET_ACCESS_KEY');
  }
  if (process.env.AWS_SECRET_ACCESS_KEY && !process.env.AWS_ACCESS_KEY_ID) {
    missingVars.push('AWS_ACCESS_KEY_ID');
  }
  
  return {
    isValid: missingVars.length === 0,
    missingVars,
    warnings
  };
}

export const SERVICE_ENDPOINTS = {
  azure: {
    createProfile: (region: string) => `https://${region}.api.cognitive.microsoft.com/speaker/verification/v2.0/text-independent/profiles`,
    enroll: (region: string, profileId: string) => `https://${region}.api.cognitive.microsoft.com/speaker/verification/v2.0/text-independent/profiles/${profileId}/enrollments`,
    verify: (region: string, profileId: string) => `https://${region}.api.cognitive.microsoft.com/speaker/verification/v2.0/text-independent/profiles/${profileId}:verify`
  }
};
