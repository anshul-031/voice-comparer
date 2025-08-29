'use client';

import { useState, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { CheckCircle, Info, Mic, FileAudio, XCircle, Loader2, User } from 'lucide-react';
import { AudioFile, VoiceComparisonResult } from '@/types';
import { validateAudioFile, formatFileSize } from '@/lib/audio-utils';
import { ClientSideVoiceAnalyzer, VoiceAnalysisResult } from '@/lib/client-voice-analyzer';

const VoiceComparer = () => {
  const [audio1, setAudio1] = useState<AudioFile | null>(null);
  const [audio2, setAudio2] = useState<AudioFile | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const [result, setResult] = useState<VoiceComparisonResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const analyzerRef = useRef<ClientSideVoiceAnalyzer | null>(null);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const logMessage = `[${timestamp}] ${message}`;
    setLogs(prev => [...prev, logMessage]);
    console.log(logMessage);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  // Create dropzone for first audio
  const onDrop1 = useCallback((acceptedFiles: File[]) => {
    setError(null);
    const file = acceptedFiles[0];
    if (file) {
      const validationError = validateAudioFile(file);
      if (validationError) {
        setError(validationError.message);
        return;
      }
      
      const url = URL.createObjectURL(file);
      setAudio1({ file, url, name: file.name });
    }
  }, []);

  // Create dropzone for second audio
  const onDrop2 = useCallback((acceptedFiles: File[]) => {
    setError(null);
    const file = acceptedFiles[0];
    if (file) {
      const validationError = validateAudioFile(file);
      if (validationError) {
        setError(validationError.message);
        return;
      }
      
      const url = URL.createObjectURL(file);
      setAudio2({ file, url, name: file.name });
    }
  }, []);

  const { getRootProps: getRootProps1, getInputProps: getInputProps1, isDragActive: isDragActive1 } = useDropzone({
    onDrop: onDrop1,
    accept: {
      'audio/*': ['.mp3', '.wav', '.mp4', '.aac', '.ogg', '.m4a']
    },
    multiple: false
  });

  const { getRootProps: getRootProps2, getInputProps: getInputProps2, isDragActive: isDragActive2 } = useDropzone({
    onDrop: onDrop2,
    accept: {
      'audio/*': ['.mp3', '.wav', '.mp4', '.aac', '.ogg', '.m4a']
    },
    multiple: false
  });

  // Compare voices using client-side Web Audio API
  const compareVoices = async () => {
    if (!audio1 || !audio2) {
      setError('Please upload both audio files');
      return;
    }

    clearLogs();
    setAnalysisProgress(0);
    addLog('🎙️ Starting client-side voice comparison analysis...');
    addLog(`📁 File 1: ${audio1.name} (${formatFileSize(audio1.file.size)}, ${audio1.file.type})`);
    addLog(`📁 File 2: ${audio2.name} (${formatFileSize(audio2.file.size)}, ${audio2.file.type})`);

    setIsComparing(true);
    setError(null);
    setResult(null);

    const startTime = performance.now();

    try {
      // Initialize analyzer if not already done
      if (!analyzerRef.current) {
        addLog('� Initializing Web Audio Context...');
        analyzerRef.current = new ClientSideVoiceAnalyzer();
      }

      addLog('🎵 Starting audio analysis using Web Audio API...');
      
      // Progress callback for real-time updates
      const onProgress = (step: string, progress: number) => {
        setAnalysisProgress(progress);
        addLog(`⚡ ${step} (${progress}%)`);
        
        // Add detailed progress logging
        if (step.includes('first audio')) {
          addLog('🔍 Analyzing voice characteristics: pitch, formants, spectral features...');
        } else if (step.includes('second audio')) {
          addLog('🔍 Extracting voice patterns from second recording...');
        } else if (step.includes('Comparing')) {
          addLog('🧮 Computing similarity metrics using cosine distance...');
        }
      };

      // Perform client-side analysis with timeout
      const analysisPromise = analyzerRef.current.analyzeVoices(
        audio1.file,
        audio2.file,
        onProgress
      );

      // Add timeout to prevent hanging (60 seconds max)
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Analysis timeout - processing took too long')), 60000)
      );

      const analysisResult: VoiceAnalysisResult = await Promise.race([
        analysisPromise,
        timeoutPromise
      ]);

      const processingTime = Math.round(performance.now() - startTime);
      addLog(`⏱️ Analysis completed in ${processingTime}ms`);

      // Log detailed analysis results
      addLog(`🎯 Voice Match: ${analysisResult.isSameSpeaker ? 'SAME SPEAKER' : 'DIFFERENT SPEAKERS'}`);
      addLog(`📊 Confidence: ${(analysisResult.confidence * 100).toFixed(1)}%`);
      addLog(`🎼 Voice 1 Pitch: ${analysisResult.analysis.voice1Features.pitch.toFixed(1)} Hz`);
      addLog(`🎼 Voice 2 Pitch: ${analysisResult.analysis.voice2Features.pitch.toFixed(1)} Hz`);
      addLog(`🔊 Pitch Similarity: ${(analysisResult.analysis.comparisonDetails.pitchSimilarity * 100).toFixed(1)}%`);
      addLog(`📈 Formant Similarity: ${(analysisResult.analysis.comparisonDetails.formantSimilarity * 100).toFixed(1)}%`);
      addLog(`🌊 Spectral Similarity: ${(analysisResult.analysis.comparisonDetails.spectralSimilarity * 100).toFixed(1)}%`);
      addLog(`🧬 MFCC Similarity: ${(analysisResult.analysis.comparisonDetails.mfccSimilarity * 100).toFixed(1)}%`);

      // Convert to the expected result format
      const comparisonResult: VoiceComparisonResult = {
        isSameSpeaker: analysisResult.isSameSpeaker,
        confidence: analysisResult.confidence,
        analysis: {
          voicePrint1: {
            pitch: analysisResult.analysis.voice1Features.pitch,
            formants: analysisResult.analysis.voice1Features.formants,
            spectralCentroid: analysisResult.analysis.voice1Features.spectralCentroid,
            mfcc: analysisResult.analysis.voice1Features.mfcc,
            energy: analysisResult.analysis.voice1Features.energy
          },
          voicePrint2: {
            pitch: analysisResult.analysis.voice2Features.pitch,
            formants: analysisResult.analysis.voice2Features.formants,
            spectralCentroid: analysisResult.analysis.voice2Features.spectralCentroid,
            mfcc: analysisResult.analysis.voice2Features.mfcc,
            energy: analysisResult.analysis.voice2Features.energy
          },
          similarity: analysisResult.analysis.similarity,
          comparisonDetails: analysisResult.analysis.comparisonDetails
        },
        service: 'Client-Side Web Audio API',
        processingTime: analysisResult.processingTime
      };

      setResult(comparisonResult);
      addLog('✅ Voice comparison analysis completed successfully!');

    } catch (error) {
      const errorTime = Math.round(performance.now() - startTime);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      addLog(`💥 Voice comparison failed after ${errorTime}ms: ${errorMessage}`);
      setError(errorMessage);
    } finally {
      setIsComparing(false);
      setAnalysisProgress(0);
      addLog('🏁 Voice comparison process completed');
    }
  };

  // Reset function
  const reset = () => {
    if (audio1?.url) URL.revokeObjectURL(audio1.url);
    if (audio2?.url) URL.revokeObjectURL(audio2.url);
    setAudio1(null);
    setAudio2(null);
    setResult(null);
    setError(null);
    setAnalysisProgress(0);
    clearLogs();
    
    // Cleanup audio context
    if (analyzerRef.current) {
      analyzerRef.current.dispose();
      analyzerRef.current = null;
    }
    
    addLog('🔄 Application reset - ready for new comparison');
  };

  const renderAudioUpload = (
    audio: AudioFile | null,
    getRootProps: () => Record<string, unknown>,
    getInputProps: () => Record<string, unknown>,
    isDragActive: boolean,
    title: string
  ) => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
        <Mic className="w-5 h-5" />
        {title}
      </h3>
      
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all duration-200 ${
          isDragActive
            ? 'border-blue-400 bg-blue-50 scale-[1.02]'
            : audio
            ? 'border-green-400 bg-green-50'
            : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
        }`}
      >
        <input {...getInputProps()} />
        {audio ? (
          <div className="space-y-4">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto" />
            <div className="space-y-2">
              <p className="text-sm font-medium text-green-700 truncate">{audio.name}</p>
              <p className="text-xs text-green-600">{formatFileSize(audio.file.size)}</p>
            </div>
            <audio controls className="w-full h-8">
              <source src={audio.url} />
              Your browser does not support the audio element.
            </audio>
          </div>
        ) : (
          <div className="space-y-3">
            <FileAudio className="w-12 h-12 text-gray-400 mx-auto" />
            <p className="text-sm text-gray-600">
              {isDragActive ? 'Drop the audio file here...' : 'Drag & drop an audio file here, or click to select'}
            </p>
            <p className="text-xs text-gray-400">MP3, WAV, MP4, AAC, OGG, M4A (max 10MB)</p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 md:p-8" data-testid="voice-comparer">
      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-700">
            <p className="font-medium mb-1">How it works:</p>
            <p>Upload two call recordings and our client-side Web Audio API will analyze voice patterns, pitch, formants, and spectral characteristics to determine if they belong to the same speaker. All processing happens in your browser - no data is sent to external servers.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 mb-8">
        {renderAudioUpload(audio1, getRootProps1, getInputProps1, isDragActive1, 'First Call Recording')}
        {renderAudioUpload(audio2, getRootProps2, getInputProps2, isDragActive2, 'Second Call Recording')}
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2">
            <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        </div>
      )}

      {/* Progress Indicator */}
      {isComparing && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-3 mb-2">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <p className="text-blue-700 font-medium">Analyzing Audio...</p>
          </div>
          <div className="w-full bg-blue-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${analysisProgress}%` }}
            />
          </div>
          <p className="text-blue-600 text-sm mt-1">{analysisProgress}% complete</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <button
          onClick={compareVoices}
          disabled={!audio1 || !audio2 || isComparing}
          className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          {isComparing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Analyzing Voices...
            </>
          ) : (
            <>
              <User className="w-5 h-5" />
              Compare Voices
            </>
          )}
        </button>
        
        <button
          onClick={reset}
          disabled={isComparing}
          className="bg-gray-500 hover:bg-gray-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-colors"
        >
          Reset
        </button>

        <button
          onClick={() => setShowLogs(!showLogs)}
          className="bg-indigo-500 hover:bg-indigo-600 text-white font-medium py-3 px-6 rounded-lg transition-colors flex items-center gap-2"
        >
          <Info className="w-5 h-5" />
          {showLogs ? 'Hide Logs' : 'Show Analysis Logs'}
        </button>
      </div>

      {/* Analysis Logs */}
      {showLogs && (
        <div className="bg-gray-900 text-green-400 rounded-lg p-4 mb-8 font-mono text-sm max-h-96 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-white font-semibold">Analysis Logs</h3>
            <button
              onClick={clearLogs}
              className="text-gray-400 hover:text-white text-xs"
            >
              Clear Logs
            </button>
          </div>
          {logs.length === 0 ? (
            <p className="text-gray-500 italic">No logs yet. Start a voice comparison to see detailed analysis logs...</p>
          ) : (
            <div className="space-y-1">
              {logs.map((log, index) => (
                <div key={index} className="text-xs">
                  {log}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Results Display */}
      {result && (
        <div className="bg-gray-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <User className="w-5 h-5" />
            Analysis Results
          </h3>
          
          <div className="space-y-4">
            <div className={`flex items-start gap-3 p-4 rounded-lg ${
              result.isSameSpeaker ? 'bg-green-100' : 'bg-red-100'
            }`}>
              {result.isSameSpeaker ? (
                <CheckCircle className="w-6 h-6 text-green-600 mt-0.5 flex-shrink-0" />
              ) : (
                <XCircle className="w-6 h-6 text-red-600 mt-0.5 flex-shrink-0" />
              )}
              <div className="flex-1">
                <p className={`font-semibold ${
                  result.isSameSpeaker ? 'text-green-800' : 'text-red-800'
                }`}>
                  {result.isSameSpeaker ? '✓ Same Speaker Detected' : '✗ Different Speakers Detected'}
                </p>
                <p className={`text-sm mt-1 ${
                  result.isSameSpeaker ? 'text-green-600' : 'text-red-600'
                }`}>
                  Confidence: {(result.confidence * 100).toFixed(1)}%
                </p>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <h4 className="font-medium text-gray-800 mb-2">Analysis Details:</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-2">
                  <h5 className="font-medium text-gray-700">Voice Characteristics:</h5>
                  <p className="text-gray-600">Voice 1 Pitch: {result.analysis.voicePrint1.pitch.toFixed(1)} Hz</p>
                  <p className="text-gray-600">Voice 2 Pitch: {result.analysis.voicePrint2.pitch.toFixed(1)} Hz</p>
                  <p className="text-gray-600">Service: {result.service}</p>
                  <p className="text-gray-600">Processing Time: {result.processingTime.toFixed(0)}ms</p>
                </div>
                <div className="space-y-2">
                  <h5 className="font-medium text-gray-700">Similarity Breakdown:</h5>
                  <p className="text-gray-600">Pitch Similarity: {(result.analysis.comparisonDetails.pitchSimilarity * 100).toFixed(1)}%</p>
                  <p className="text-gray-600">Formant Similarity: {(result.analysis.comparisonDetails.formantSimilarity * 100).toFixed(1)}%</p>
                  <p className="text-gray-600">Spectral Similarity: {(result.analysis.comparisonDetails.spectralSimilarity * 100).toFixed(1)}%</p>
                  <p className="text-gray-600">MFCC Similarity: {(result.analysis.comparisonDetails.mfccSimilarity * 100).toFixed(1)}%</p>
                </div>
              </div>
            </div>

            {/* Confidence Score Visualization */}
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <h4 className="font-medium text-gray-800 mb-3">Confidence Score</h4>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className={`h-3 rounded-full transition-all duration-500 ${
                    result.confidence > 0.7 
                      ? 'bg-green-500' 
                      : result.confidence > 0.5 
                      ? 'bg-yellow-500' 
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${result.confidence * 100}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VoiceComparer;
