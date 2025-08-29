import { NextResponse } from 'next/server';

export async function GET() {
  const serviceStatus = {
    status: 'online',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    services: {
      azure: {
        available: !!(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION),
        name: 'Microsoft Azure Speech Services'
      },
      google: {
        available: !!(process.env.GOOGLE_CLOUD_PROJECT_ID && process.env.GOOGLE_APPLICATION_CREDENTIALS),
        name: 'Google Cloud Speech-to-Text'
      },
      aws: {
        available: !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY),
        name: 'Amazon Transcribe'
      },
      mock: {
        available: true,
        name: 'Mock Service (Demo Mode)'
      }
    },
    supportedFormats: ['MP3', 'WAV', 'MP4', 'AAC', 'OGG', 'M4A'],
    maxFileSize: '10MB',
    description: 'Voice comparison API for speaker identification'
  };

  return NextResponse.json(serviceStatus);
}
