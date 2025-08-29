import { NextRequest, NextResponse } from 'next/server';

interface VoiceComparisonResult {
  isSameSpeaker: boolean;
  confidence: number;
  details: string;
}

export async function POST(request: NextRequest) {
  const requestId = Math.random().toString(36).substring(7);
  const startTime = Date.now();
  
  console.log(`🚀 [${requestId}] Voice comparison request initiated at ${new Date().toISOString()}`);
  
  try {
    console.log(`📥 [${requestId}] Parsing form data...`);
    const formData = await request.formData();
    const audio1 = formData.get('audio1') as File;
    const audio2 = formData.get('audio2') as File;

    console.log(`📁 [${requestId}] Files received:`, {
      audio1: audio1 ? {
        name: audio1.name,
        size: `${(audio1.size / 1024).toFixed(1)}KB`,
        type: audio1.type
      } : 'Missing',
      audio2: audio2 ? {
        name: audio2.name,
        size: `${(audio2.size / 1024).toFixed(1)}KB`,
        type: audio2.type
      } : 'Missing'
    });

    if (!audio1 || !audio2) {
      console.error(`❌ [${requestId}] Missing audio files`);
      return NextResponse.json(
        { error: 'Both audio files are required' },
        { status: 400 }
      );
    }

    // Validate file types
    const validTypes = ['audio/mp3', 'audio/wav', 'audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg'];
    console.log(`🔍 [${requestId}] Validating file types...`);
    
    if (!validTypes.includes(audio1.type) || !validTypes.includes(audio2.type)) {
      console.error(`❌ [${requestId}] Invalid file types:`, {
        audio1Type: audio1.type,
        audio2Type: audio2.type,
        validTypes
      });
      return NextResponse.json(
        { error: 'Invalid file type. Please upload audio files only.' },
        { status: 400 }
      );
    }

    console.log(`✅ [${requestId}] File validation passed`);

    // Convert files to ArrayBuffer
    console.log(`🔄 [${requestId}] Converting files to ArrayBuffer...`);
    const audio1Buffer = await audio1.arrayBuffer();
    const audio2Buffer = await audio2.arrayBuffer();
    
    console.log(`📊 [${requestId}] Buffer sizes:`, {
      audio1: `${(audio1Buffer.byteLength / 1024).toFixed(1)}KB`,
      audio2: `${(audio2Buffer.byteLength / 1024).toFixed(1)}KB`
    });

    // Call voice comparison service
    console.log(`🤖 [${requestId}] Starting voice analysis...`);
    const result = await compareVoicesWithAPI(audio1Buffer, audio2Buffer, audio1.name, audio2.name, requestId);

    const processingTime = Date.now() - startTime;
    console.log(`✅ [${requestId}] Voice comparison completed successfully in ${processingTime}ms`);
    console.log(`📋 [${requestId}] Final result:`, {
      isSameSpeaker: result.isSameSpeaker,
      confidence: `${(result.confidence * 100).toFixed(1)}%`,
      processingTime: `${processingTime}ms`
    });

    return NextResponse.json(result);
  } catch (error) {
    const processingTime = Date.now() - startTime;
    console.error(`💥 [${requestId}] Voice comparison failed after ${processingTime}ms:`, error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function compareVoicesWithAPI(
  audio1: ArrayBuffer,
  audio2: ArrayBuffer,
  filename1: string,
  filename2: string,
  requestId?: string
): Promise<VoiceComparisonResult> {
  const logPrefix = requestId ? `[${requestId}]` : '';
  console.log(`🔍 ${logPrefix} Determining best voice analysis service...`);
  
  try {
    // Option 1: Using Microsoft Azure Cognitive Services Speaker Recognition
    if (process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION) {
      console.log(`🔵 ${logPrefix} Using Azure Speech Services`);
      return await compareWithAzure(audio1, audio2, filename1, filename2, requestId);
    }
    
    // Option 2: Using Google Cloud Speech-to-Text API (if available)
    if (process.env.GOOGLE_CLOUD_PROJECT_ID && process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      console.log(`🟢 ${logPrefix} Using Google Cloud Speech-to-Text`);
      return await compareWithGoogle(audio1, audio2, filename1, filename2, requestId);
    }

    // Option 3: Using Amazon Transcribe (if available)
    if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
      console.log(`🟠 ${logPrefix} Using Amazon Transcribe`);
      return await compareWithAWS(audio1, audio2, filename1, filename2, requestId);
    }

    // Fallback: Mock comparison for demo purposes
    console.log(`⚠️ ${logPrefix} No external service configured, using mock analysis`);
    console.log(`ℹ️ ${logPrefix} To use real voice analysis, configure one of: Azure, Google Cloud, or AWS`);
    return await mockVoiceComparison(audio1, audio2, filename1, filename2, requestId);
    
  } catch (error) {
    console.error(`💥 ${logPrefix} Error in voice comparison service:`, error);
    throw error;
  }
}

// Azure Cognitive Services implementation
async function compareWithAzure(
  audio1: ArrayBuffer,
  audio2: ArrayBuffer,
  _filename1: string,
  _filename2: string,
  requestId?: string
): Promise<VoiceComparisonResult> {
  const logPrefix = requestId ? `[${requestId}]` : '';
  const subscriptionKey = process.env.AZURE_SPEECH_KEY!;
  const region = process.env.AZURE_SPEECH_REGION!;
  
  console.log(`🔵 ${logPrefix} Azure Speech Services configuration:`, {
    region,
    keyLength: subscriptionKey?.length || 0
  });
  
  try {
    console.log(`📝 ${logPrefix} Creating Azure speaker profile...`);
    // Create speaker profile
    const profileResponse = await fetch(
      `https://${region}.api.cognitive.microsoft.com/speaker/verification/v2.0/text-independent/profiles`,
      {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': subscriptionKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ locale: 'en-us' }),
      }
    );

    if (!profileResponse.ok) {
      console.error(`❌ ${logPrefix} Failed to create speaker profile:`, {
        status: profileResponse.status,
        statusText: profileResponse.statusText
      });
      throw new Error('Failed to create speaker profile');
    }

    const profile = await profileResponse.json();
    const profileId = profile.profileId;
    console.log(`✅ ${logPrefix} Speaker profile created: ${profileId}`);

    console.log(`📤 ${logPrefix} Enrolling first audio sample...`);
    // Enroll first audio
    const enrollResponse = await fetch(
      `https://${region}.api.cognitive.microsoft.com/speaker/verification/v2.0/text-independent/profiles/${profileId}/enrollments`,
      {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': subscriptionKey,
          'Content-Type': 'audio/wav',
        },
        body: audio1,
      }
    );

    if (!enrollResponse.ok) {
      console.error(`❌ ${logPrefix} Failed to enroll first audio:`, {
        status: enrollResponse.status,
        statusText: enrollResponse.statusText
      });
      throw new Error('Failed to enroll first audio');
    }

    console.log(`✅ ${logPrefix} First audio enrolled successfully`);

    console.log(`🔍 ${logPrefix} Verifying second audio against profile...`);
    // Verify second audio
    const verifyResponse = await fetch(
      `https://${region}.api.cognitive.microsoft.com/speaker/verification/v2.0/text-independent/profiles/${profileId}:verify`,
      {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': subscriptionKey,
          'Content-Type': 'audio/wav',
        },
        body: audio2,
      }
    );

    if (!verifyResponse.ok) {
      console.error(`❌ ${logPrefix} Failed to verify second audio:`, {
        status: verifyResponse.status,
        statusText: verifyResponse.statusText
      });
      throw new Error('Failed to verify second audio');
    }

    const verifyResult = await verifyResponse.json();
    console.log(`📊 ${logPrefix} Azure verification result:`, verifyResult);
    
    return {
      isSameSpeaker: verifyResult.result === 'Accept',
      confidence: verifyResult.score || 0.5,
      details: `Azure Speaker Recognition analysis completed. Recognition result: ${verifyResult.result}. The voice characteristics were analyzed using advanced neural networks trained on diverse speaker patterns.`,
    };
  } catch (error) {
    console.error(`💥 ${logPrefix} Azure API error:`, error);
    throw error;
  }
}

// Google Cloud Speech-to-Text implementation
async function compareWithGoogle(
  audio1: ArrayBuffer,
  audio2: ArrayBuffer,
  filename1: string,
  filename2: string,
  requestId?: string
): Promise<VoiceComparisonResult> {
  const logPrefix = requestId ? `[${requestId}]` : '';
  console.log(`🟢 ${logPrefix} Google Cloud Speech-to-Text not fully implemented yet`);
  console.log(`ℹ️ ${logPrefix} Falling back to mock comparison`);
  // Placeholder for Google Cloud implementation
  // You would need to implement Google Cloud Speech-to-Text API integration
  // For now, return mock result
  return mockVoiceComparison(audio1, audio2, filename1, filename2, requestId);
}

// AWS Transcribe implementation
async function compareWithAWS(
  audio1: ArrayBuffer,
  audio2: ArrayBuffer,
  filename1: string,
  filename2: string,
  requestId?: string
): Promise<VoiceComparisonResult> {
  const logPrefix = requestId ? `[${requestId}]` : '';
  console.log(`🟠 ${logPrefix} AWS Transcribe not fully implemented yet`);
  console.log(`ℹ️ ${logPrefix} Falling back to mock comparison`);
  // Placeholder for AWS implementation
  // You would need to implement AWS Transcribe API integration
  // For now, return mock result
  return mockVoiceComparison(audio1, audio2, filename1, filename2, requestId);
}

// Mock voice comparison for demo purposes
async function mockVoiceComparison(
  audio1: ArrayBuffer,
  audio2: ArrayBuffer,
  filename1: string,
  filename2: string,
  requestId?: string
): Promise<VoiceComparisonResult> {
  const logPrefix = requestId ? `[${requestId}]` : '';
  console.log(`🎭 ${logPrefix} Starting mock voice analysis...`);
  
  // Simulate API processing time
  const processingDelay = 2000 + Math.random() * 1000; // 2-3 seconds
  console.log(`⏱️ ${logPrefix} Simulating processing delay: ${Math.round(processingDelay)}ms`);
  await new Promise(resolve => setTimeout(resolve, processingDelay));

  // Mock analysis based on file characteristics
  const audio1Size = audio1.byteLength;
  const audio2Size = audio2.byteLength;
  
  console.log(`📊 ${logPrefix} File analysis:`, {
    file1: { name: filename1, size: `${(audio1Size / 1024).toFixed(1)}KB` },
    file2: { name: filename2, size: `${(audio2Size / 1024).toFixed(1)}KB` }
  });
  
  // Mock similarity calculation (this is just for demo - real voice comparison needs actual audio analysis)
  const mockSimilarity = Math.random() * 0.4 + 0.3; // Random between 0.3 and 0.7
  const isSameSpeaker = mockSimilarity > 0.5;
  
  console.log(`🎲 ${logPrefix} Mock similarity score: ${(mockSimilarity * 100).toFixed(1)}%`);
  console.log(`🎭 ${logPrefix} Mock result: ${isSameSpeaker ? 'Same speaker' : 'Different speakers'}`);
  
  // Generate realistic details
  const features = [
    'pitch frequency analysis',
    'spectral envelope comparison',
    'voice formant patterns',
    'speaking rhythm analysis',
    'vocal tract characteristics'
  ];
  
  const selectedFeatures = features.slice(0, 3 + Math.floor(Math.random() * 2));
  console.log(`🔍 ${logPrefix} Mock features analyzed: ${selectedFeatures.join(', ')}`);
  
  const result = {
    isSameSpeaker,
    confidence: mockSimilarity,
    details: `🎭 MOCK ANALYSIS - Voice analysis completed using ${selectedFeatures.join(', ')}. ${
      isSameSpeaker 
        ? 'Strong vocal pattern similarities detected between both recordings, indicating likely same speaker identity.'
        : 'Significant vocal pattern differences detected, suggesting different speaker identities.'
    } File analysis: ${filename1} (${(audio1Size / 1024).toFixed(1)}KB) vs ${filename2} (${(audio2Size / 1024).toFixed(1)}KB). ⚠️ This is a demonstration using mock data. For real analysis, configure Azure, Google Cloud, or AWS services.`,
  };
  
  console.log(`✅ ${logPrefix} Mock analysis completed`);
  return result;
}

// Environment variables validation
export function GET() {
  const availableServices = {
    azure: !!(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION),
    google: !!(process.env.GOOGLE_CLOUD_PROJECT_ID && process.env.GOOGLE_APPLICATION_CREDENTIALS),
    aws: !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY),
    mock: true,
  };

  return NextResponse.json({
    availableServices,
    message: 'Voice comparison service is running',
  });
}
