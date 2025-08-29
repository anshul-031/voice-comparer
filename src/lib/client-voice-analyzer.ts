// Voice analysis using Web Audio API for client-side processing
export interface VoiceFeatures {
  pitch: number;
  formants: number[];
  spectralCentroid: number;
  mfcc: number[];
  zeroCrossingRate: number;
  energy: number;
  spectralRolloff: number;
  spectralFlux: number;
}

export interface VoiceAnalysisResult {
  isSameSpeaker: boolean;
  confidence: number;
  analysis: {
    voice1Features: VoiceFeatures;
    voice2Features: VoiceFeatures;
    similarity: number;
    comparisonDetails: {
      pitchSimilarity: number;
      formantSimilarity: number;
      spectralSimilarity: number;
      mfccSimilarity: number;
      overallSimilarity: number;
    };
  };
  processingTime: number;
}

export class ClientSideVoiceAnalyzer {
  private audioContext: AudioContext;
  private sampleRate: number = 44100;

  constructor() {
    this.audioContext = new (window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  }

  /**
   * Analyze two audio files and compare their voice characteristics
   */
  async analyzeVoices(
    audioFile1: File, 
    audioFile2: File,
    onProgress?: (step: string, progress: number) => void
  ): Promise<VoiceAnalysisResult> {
    const startTime = performance.now();

    try {
      onProgress?.('Loading audio files...', 10);
      
      // Load and decode both audio files
      const [audioBuffer1, audioBuffer2] = await Promise.all([
        this.loadAudioFile(audioFile1),
        this.loadAudioFile(audioFile2)
      ]);

      onProgress?.('Extracting voice features from first audio...', 30);
      const features1 = await this.extractVoiceFeatures(audioBuffer1);

      onProgress?.('Extracting voice features from second audio...', 60);
      const features2 = await this.extractVoiceFeatures(audioBuffer2);

      onProgress?.('Comparing voice characteristics...', 80);
      const comparison = this.compareVoiceFeatures(features1, features2);

      onProgress?.('Finalizing analysis...', 95);
      
      const processingTime = performance.now() - startTime;
      
      // Determine if it's the same speaker with stricter threshold
      const similarityThreshold = 0.85; // Increased to 85% for better discrimination
      const isSameSpeaker = comparison.overallSimilarity >= similarityThreshold;
      
      onProgress?.('Analysis complete!', 100);

      return {
        isSameSpeaker,
        confidence: comparison.overallSimilarity,
        analysis: {
          voice1Features: features1,
          voice2Features: features2,
          similarity: comparison.overallSimilarity,
          comparisonDetails: comparison
        },
        processingTime
      };

    } catch (error) {
      throw new Error(`Voice analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Load and decode an audio file
   */
  private async loadAudioFile(file: File): Promise<AudioBuffer> {
    try {
      const arrayBuffer = await file.arrayBuffer();
      
      if (arrayBuffer.byteLength === 0) {
        throw new Error('Audio file is empty or corrupted');
      }
      
      return await this.audioContext.decodeAudioData(arrayBuffer);
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to decode audio file "${file.name}": ${error.message}`);
      }
      throw new Error(`Failed to decode audio file "${file.name}": Unknown error`);
    }
  }

  /**
   * Extract comprehensive voice features from audio buffer
   */
  private async extractVoiceFeatures(audioBuffer: AudioBuffer): Promise<VoiceFeatures> {
    // Get audio data (use first channel if stereo)
    const audioData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;

    // Limit audio length to 30 seconds for faster processing
    const maxSamples = sampleRate * 30; // 30 seconds max
    const limitedAudioData = audioData.length > maxSamples 
      ? audioData.slice(0, maxSamples) 
      : audioData;

    // Apply pre-emphasis filter to enhance higher frequencies
    const preEmphasized = this.preEmphasis(limitedAudioData);

    // Apply windowing and extract features with smaller window size for speed
    const windowSize = 1024; // Reduced from 2048
    const hopSize = 512;
    
    // Process windows in smaller batches to avoid blocking
    const windows = await this.createWindowsAsync(preEmphasized, windowSize, hopSize);

    // Limit the number of windows processed for speed
    const maxWindows = 100;
    const limitedWindows = windows.length > maxWindows ? windows.slice(0, maxWindows) : windows;

    // Extract features from windows and average them
    const allFeatures = await this.extractFeaturesFromWindowsAsync(limitedWindows, sampleRate);
    
    return this.averageFeatures(allFeatures);
  }

  /**
   * Apply pre-emphasis filter to enhance speech characteristics
   */
  private preEmphasis(audioData: Float32Array, alpha: number = 0.97): Float32Array {
    const filtered = new Float32Array(audioData.length);
    filtered[0] = audioData[0];
    
    for (let i = 1; i < audioData.length; i++) {
      filtered[i] = audioData[i] - alpha * audioData[i - 1];
    }
    
    return filtered;
  }

  /**
   * Create overlapping windows from audio data
   */
  private createWindows(audioData: Float32Array, windowSize: number, hopSize: number): Float32Array[] {
    const windows: Float32Array[] = [];
    
    for (let i = 0; i + windowSize <= audioData.length; i += hopSize) {
      const window = audioData.slice(i, i + windowSize);
      // Apply Hamming window
      const hammingWindow = this.applyHammingWindow(window);
      windows.push(hammingWindow);
    }
    
    return windows;
  }

  /**
   * Create overlapping windows from audio data (async version)
   */
  private async createWindowsAsync(audioData: Float32Array, windowSize: number, hopSize: number): Promise<Float32Array[]> {
    const windows: Float32Array[] = [];
    const batchSize = 50; // Process 50 windows at a time
    
    for (let i = 0; i + windowSize <= audioData.length; i += hopSize) {
      const window = audioData.slice(i, i + windowSize);
      // Apply Hamming window
      const hammingWindow = this.applyHammingWindow(window);
      windows.push(hammingWindow);
      
      // Yield control every batch to prevent blocking
      if (windows.length % batchSize === 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    
    return windows;
  }

  /**
   * Extract features from windows asynchronously
   */
  private async extractFeaturesFromWindowsAsync(windows: Float32Array[], sampleRate: number): Promise<VoiceFeatures[]> {
    const allFeatures: VoiceFeatures[] = [];
    const batchSize = 10; // Process 10 windows at a time
    
    for (let i = 0; i < windows.length; i++) {
      const features = this.extractFrameFeatures(windows[i], sampleRate);
      allFeatures.push(features);
      
      // Yield control every batch to prevent blocking
      if (i % batchSize === 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    
    return allFeatures;
  }

  /**
   * Apply Hamming window to reduce spectral leakage
   */
  private applyHammingWindow(data: Float32Array): Float32Array {
    const windowed = new Float32Array(data.length);
    const N = data.length;
    
    for (let i = 0; i < N; i++) {
      const w = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (N - 1));
      windowed[i] = data[i] * w;
    }
    
    return windowed;
  }

  /**
   * Extract features from a single frame
   */
  private extractFrameFeatures(window: Float32Array, sampleRate: number): VoiceFeatures {
    // Compute FFT
    const fft = this.computeFFT(window);
    const magnitude = fft.map(complex => Math.sqrt(complex.real * complex.real + complex.imag * complex.imag));
    
    // Extract fundamental frequency (pitch)
    const pitch = this.extractPitch(window, sampleRate);
    
    // Extract formants
    const formants = this.extractFormants(magnitude, sampleRate);
    
    // Extract spectral features
    const spectralCentroid = this.computeSpectralCentroid(magnitude, sampleRate);
    const spectralRolloff = this.computeSpectralRolloff(magnitude, sampleRate);
    const spectralFlux = this.computeSpectralFlux(magnitude);
    
    // Extract MFCC
    const mfcc = this.computeMFCC(magnitude, sampleRate);
    
    // Extract temporal features
    const zeroCrossingRate = this.computeZeroCrossingRate(window);
    const energy = this.computeEnergy(window);

    return {
      pitch,
      formants,
      spectralCentroid,
      mfcc,
      zeroCrossingRate,
      energy,
      spectralRolloff,
      spectralFlux
    };
  }

  /**
   * Simple FFT implementation
   */
  private computeFFT(data: Float32Array): Array<{real: number, imag: number}> {
    const N = data.length;
    
    // Use a simplified FFT for speed - only compute first N/4 bins (lower frequencies)
    const result = new Array(Math.floor(N / 4));
    
    for (let k = 0; k < result.length; k++) {
      let real = 0;
      let imag = 0;
      
      // Use decimation for speed - sample every 4th point
      for (let n = 0; n < N; n += 4) {
        const angle = -2 * Math.PI * k * n / N;
        real += data[n] * Math.cos(angle);
        imag += data[n] * Math.sin(angle);
      }
      
      result[k] = { real, imag };
    }
    
    return result;
  }

  /**
   * Extract pitch using autocorrelation (optimized)
   */
  private extractPitch(data: Float32Array, sampleRate: number): number {
    const minPeriod = Math.floor(sampleRate / 400); // 400 Hz max (reduced range)
    const maxPeriod = Math.floor(sampleRate / 100);  // 100 Hz min (reduced range)
    
    let bestPeriod = minPeriod;
    let maxCorrelation = 0;
    
    // Use smaller data segment for speed
    const maxSamples = Math.min(data.length, sampleRate * 0.1); // 100ms max
    
    for (let period = minPeriod; period <= maxPeriod; period += 2) { // Step by 2 for speed
      let correlation = 0;
      let count = 0;
      
      for (let i = 0; i < maxSamples - period; i += 4) { // Step by 4 for speed
        const val1 = data[i];
        const val2 = data[i + period];
        if (isFinite(val1) && isFinite(val2)) {
          correlation += val1 * val2;
          count++;
        }
      }
      
      if (count > 0) {
        correlation /= count;
        
        if (isFinite(correlation) && correlation > maxCorrelation) {
          maxCorrelation = correlation;
          bestPeriod = period;
        }
      }
    }
    
    const pitch = sampleRate / bestPeriod;
    return isFinite(pitch) && pitch > 0 ? pitch : 150; // Default to 150 Hz if invalid
  }

  /**
   * Extract formant frequencies (improved)
   */
  private extractFormants(magnitude: number[], sampleRate: number): number[] {
    const formants: number[] = [];
    const binSize = sampleRate / (2 * magnitude.length);
    
    // Apply smoothing to reduce noise
    const smoothed = this.smoothSpectrum(magnitude);
    
    // Find peaks in the spectrum with minimum distance requirement
    const minPeakDistance = Math.floor(100 / binSize); // 100 Hz minimum distance
    
    for (let i = minPeakDistance; i < smoothed.length / 2 - minPeakDistance; i++) {
      let isPeak = true;
      
      // Check if it's a local maximum within the window
      for (let j = -minPeakDistance; j <= minPeakDistance; j++) {
        if (j !== 0 && smoothed[i + j] >= smoothed[i]) {
          isPeak = false;
          break;
        }
      }
      
      if (isPeak) {
        const frequency = i * binSize;
        // Typical formant frequency ranges for human speech
        if (frequency > 300 && frequency < 3500 && smoothed[i] > 0.1) {
          formants.push(frequency);
        }
      }
    }
    
    // Sort formants by frequency and take first 4, or use default values
    formants.sort((a, b) => a - b);
    const defaultFormants = [500, 1500, 2500, 3500]; // Typical formant frequencies
    
    const result = [];
    for (let i = 0; i < 4; i++) {
      result.push(formants[i] || defaultFormants[i]);
    }
    
    return result;
  }

  /**
   * Smooth spectrum to reduce noise
   */
  private smoothSpectrum(magnitude: number[]): number[] {
    const smoothed = new Float32Array(magnitude.length);
    const windowSize = 3;
    
    for (let i = 0; i < magnitude.length; i++) {
      let sum = 0;
      let count = 0;
      
      for (let j = Math.max(0, i - windowSize); j <= Math.min(magnitude.length - 1, i + windowSize); j++) {
        sum += magnitude[j];
        count++;
      }
      
      smoothed[i] = sum / count;
    }
    
    return Array.from(smoothed);
  }

  /**
   * Compute spectral centroid
   */
  private computeSpectralCentroid(magnitude: number[], sampleRate: number): number {
    let weightedSum = 0;
    let magnitudeSum = 0;
    
    for (let i = 0; i < magnitude.length / 2; i++) {
      const frequency = i * sampleRate / (2 * magnitude.length);
      weightedSum += frequency * magnitude[i];
      magnitudeSum += magnitude[i];
    }
    
    return magnitudeSum > 0 ? weightedSum / magnitudeSum : 0;
  }

  /**
   * Compute spectral rolloff
   */
  private computeSpectralRolloff(magnitude: number[], sampleRate: number, threshold: number = 0.85): number {
    const totalEnergy = magnitude.reduce((sum, val) => sum + val * val, 0);
    const targetEnergy = totalEnergy * threshold;
    
    let cumulativeEnergy = 0;
    for (let i = 0; i < magnitude.length / 2; i++) {
      cumulativeEnergy += magnitude[i] * magnitude[i];
      if (cumulativeEnergy >= targetEnergy) {
        return i * sampleRate / (2 * magnitude.length);
      }
    }
    
    return sampleRate / 2;
  }

  /**
   * Compute spectral flux
   */
  private computeSpectralFlux(magnitude: number[]): number {
    // Simplified: just return variance of magnitude spectrum
    const mean = magnitude.reduce((sum, val) => sum + val, 0) / magnitude.length;
    const variance = magnitude.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / magnitude.length;
    return Math.sqrt(variance);
  }

  /**
   * Compute MFCC features (improved with NaN protection)
   */
  private computeMFCC(magnitude: number[], sampleRate: number, numCoeffs: number = 13): number[] {
    // Improved MFCC computation with better filter bank and NaN protection
    const melFilters = this.createMelFilterBank(magnitude.length, sampleRate, 26);
    const melSpectrum: number[] = [];
    
    for (let i = 0; i < melFilters.length; i++) {
      let filterOutput = 0;
      for (let j = 0; j < Math.min(melFilters[i].length, magnitude.length); j++) {
        const filterVal = melFilters[i][j];
        const magVal = magnitude[j];
        if (isFinite(filterVal) && isFinite(magVal)) {
          filterOutput += filterVal * magVal;
        }
      }
      melSpectrum.push(Math.max(filterOutput, 1e-10)); // Ensure positive values
    }
    
    // Apply log with better floor value and normalization
    const totalMelEnergy = melSpectrum.reduce((sum, v) => sum + v, 0);
    const avgMelEnergy = totalMelEnergy / melSpectrum.length;
    
    const logMelSpectrum = melSpectrum.map(val => {
      const normalizedVal = avgMelEnergy > 0 ? val / avgMelEnergy : val;
      const logVal = Math.log(Math.max(normalizedVal, 1e-8));
      return isFinite(logVal) ? logVal : 0;
    });
    
    // Apply DCT and return coefficients
    const dctCoeffs = this.dct(logMelSpectrum);
    const result = dctCoeffs.slice(1, numCoeffs + 1); // Skip C0 for better discrimination
    
    // Ensure all coefficients are finite
    return result.map(coeff => isFinite(coeff) ? coeff : 0);
  }

  /**
   * Create Mel filter bank
   */
  private createMelFilterBank(fftSize: number, sampleRate: number, numFilters: number = 26): number[][] {
    const filters: number[][] = [];
    const melMax = this.hzToMel(sampleRate / 2);
    const melMin = this.hzToMel(0);
    const melStep = (melMax - melMin) / (numFilters + 1);
    
    for (let i = 0; i < numFilters; i++) {
      const filter = new Array(Math.floor(fftSize / 2) + 1).fill(0);
      const center = this.melToHz(melMin + (i + 1) * melStep);
      const left = this.melToHz(melMin + i * melStep);
      const right = this.melToHz(melMin + (i + 2) * melStep);
      
      // Create triangular filter with proper bounds checking
      for (let j = 0; j < filter.length; j++) {
        const freq = j * sampleRate / fftSize;
        if (freq >= left && freq <= right) {
          if (freq <= center && center > left) {
            filter[j] = (freq - left) / (center - left);
          } else if (freq > center && right > center) {
            filter[j] = (right - freq) / (right - center);
          }
        }
      }
      
      // Normalize filter to have unit area for better discrimination
      const filterSum = filter.reduce((sum, val) => sum + val, 0);
      if (filterSum > 0) {
        for (let j = 0; j < filter.length; j++) {
          filter[j] /= filterSum;
        }
      }
      
      filters.push(filter);
    }
    
    return filters;
  }

  /**
   * Convert Hz to Mel scale
   */
  private hzToMel(hz: number): number {
    return 2595 * Math.log10(1 + hz / 700);
  }

  /**
   * Convert Mel to Hz scale
   */
  private melToHz(mel: number): number {
    return 700 * (Math.pow(10, mel / 2595) - 1);
  }

  /**
   * Discrete Cosine Transform with NaN protection
   */
  private dct(input: number[]): number[] {
    const N = input.length;
    const output = new Array(N);
    
    for (let k = 0; k < N; k++) {
      let sum = 0;
      for (let n = 0; n < N; n++) {
        const inputVal = isFinite(input[n]) ? input[n] : 0;
        const cosVal = Math.cos(Math.PI * k * (2 * n + 1) / (2 * N));
        if (isFinite(cosVal)) {
          sum += inputVal * cosVal;
        }
      }
      output[k] = isFinite(sum) ? sum : 0;
    }
    
    return output;
  }

  /**
   * Compute zero crossing rate
   */
  private computeZeroCrossingRate(data: Float32Array): number {
    let crossings = 0;
    for (let i = 1; i < data.length; i++) {
      if ((data[i] >= 0) !== (data[i - 1] >= 0)) {
        crossings++;
      }
    }
    return crossings / data.length;
  }

  /**
   * Compute energy
   */
  private computeEnergy(data: Float32Array): number {
    return data.reduce((sum, val) => sum + val * val, 0) / data.length;
  }

  /**
   * Average features across all frames
   */
  private averageFeatures(featuresArray: VoiceFeatures[]): VoiceFeatures {
    if (featuresArray.length === 0) {
      throw new Error('No features to average');
    }

    const averaged: VoiceFeatures = {
      pitch: 0,
      formants: [0, 0, 0, 0],
      spectralCentroid: 0,
      mfcc: new Array(13).fill(0),
      zeroCrossingRate: 0,
      energy: 0,
      spectralRolloff: 0,
      spectralFlux: 0
    };

    // Average each feature
    featuresArray.forEach(features => {
      averaged.pitch += features.pitch;
      averaged.spectralCentroid += features.spectralCentroid;
      averaged.zeroCrossingRate += features.zeroCrossingRate;
      averaged.energy += features.energy;
      averaged.spectralRolloff += features.spectralRolloff;
      averaged.spectralFlux += features.spectralFlux;

      features.formants.forEach((formant, i) => {
        averaged.formants[i] += formant;
      });

      features.mfcc.forEach((coeff, i) => {
        averaged.mfcc[i] += coeff;
      });
    });

    const count = featuresArray.length;
    averaged.pitch /= count;
    averaged.spectralCentroid /= count;
    averaged.zeroCrossingRate /= count;
    averaged.energy /= count;
    averaged.spectralRolloff /= count;
    averaged.spectralFlux /= count;

    averaged.formants = averaged.formants.map(f => f / count);
    averaged.mfcc = averaged.mfcc.map(c => c / count);

    return averaged;
  }

  /**
   * Compare two sets of voice features (improved discrimination)
   */
  private compareVoiceFeatures(features1: VoiceFeatures, features2: VoiceFeatures) {
    // Pitch similarity with more strict comparison and NaN protection
    const pitchDiff = Math.abs(features1.pitch - features2.pitch);
    const maxPitchDiff = Math.max(features1.pitch, features2.pitch) * 0.3; // 30% relative difference
    const pitchSimilarity = isFinite(pitchDiff) && isFinite(maxPitchDiff) ? 
      Math.max(0, 1 - pitchDiff / Math.max(maxPitchDiff, 50)) : 0;

    // Formant similarity with weighted comparison (more discriminative)
    const formantSimilarity = this.computeFormantSimilarity(features1.formants, features2.formants);

    // Spectral similarity with better normalization and NaN protection
    const spectralCentroidDiff = Math.abs(features1.spectralCentroid - features2.spectralCentroid);
    const maxSpectral = Math.max(features1.spectralCentroid, features2.spectralCentroid);
    const spectralSimilarity = (maxSpectral > 0 && isFinite(spectralCentroidDiff) && isFinite(maxSpectral)) ? 
      Math.max(0, 1 - spectralCentroidDiff / maxSpectral) : 0;

    // MFCC similarity with improved normalization
    const mfccSimilarity = this.computeImprovedVectorSimilarity(features1.mfcc, features2.mfcc);

    // Energy and temporal feature comparison with NaN protection
    const energyDiff = Math.abs(features1.energy - features2.energy);
    const maxEnergy = Math.max(features1.energy, features2.energy);
    const energySimilarity = (maxEnergy > 0 && isFinite(energyDiff) && isFinite(maxEnergy)) ? 
      Math.max(0, 1 - energyDiff / maxEnergy) : 0;

    // Weighted overall similarity with stricter criteria and NaN protection
    const weights = {
      pitch: 0.30,      // Increased pitch weight
      formants: 0.35,   // Increased formant weight  
      spectral: 0.15,
      mfcc: 0.15,
      energy: 0.05
    };

    const overallSimilarity = 
      weights.pitch * (isFinite(pitchSimilarity) ? pitchSimilarity : 0) +
      weights.formants * (isFinite(formantSimilarity) ? formantSimilarity : 0) +
      weights.spectral * (isFinite(spectralSimilarity) ? spectralSimilarity : 0) +
      weights.mfcc * (isFinite(mfccSimilarity) ? mfccSimilarity : 0) +
      weights.energy * (isFinite(energySimilarity) ? energySimilarity : 0);

    const finalSimilarity = isFinite(overallSimilarity) ? 
      Math.max(0, Math.min(1, overallSimilarity)) : 0;

    return {
      pitchSimilarity: isFinite(pitchSimilarity) ? pitchSimilarity : 0,
      formantSimilarity: isFinite(formantSimilarity) ? formantSimilarity : 0,
      spectralSimilarity: isFinite(spectralSimilarity) ? spectralSimilarity : 0,
      mfccSimilarity: isFinite(mfccSimilarity) ? mfccSimilarity : 0,
      overallSimilarity: finalSimilarity
    };
  }

  /**
   * Compute formant similarity with weighted distance and NaN protection
   */
  private computeFormantSimilarity(formants1: number[], formants2: number[]): number {
    if (!formants1 || !formants2 || formants1.length === 0 || formants2.length === 0) {
      return 0;
    }

    let totalSimilarity = 0;
    const weights = [0.4, 0.3, 0.2, 0.1]; // F1 and F2 are most important
    
    for (let i = 0; i < Math.min(formants1.length, formants2.length, weights.length); i++) {
      const f1 = formants1[i];
      const f2 = formants2[i];
      
      // Skip invalid formant values
      if (!isFinite(f1) || !isFinite(f2) || f1 <= 0 || f2 <= 0) {
        continue;
      }
      
      const diff = Math.abs(f1 - f2);
      const maxFormant = Math.max(f1, f2);
      const similarity = maxFormant > 0 ? Math.max(0, 1 - diff / maxFormant) : 0;
      
      if (isFinite(similarity)) {
        totalSimilarity += weights[i] * similarity;
      }
    }
    
    return isFinite(totalSimilarity) ? Math.max(0, Math.min(1, totalSimilarity)) : 0;
  }

  /**
   * Improved vector similarity with better normalization and NaN protection
   */
  private computeImprovedVectorSimilarity(vec1: number[], vec2: number[]): number {
    if (vec1.length !== vec2.length || vec1.length === 0) {
      return 0;
    }

    // Filter out NaN and infinite values
    const cleanVec1 = vec1.map(v => (isFinite(v) ? v : 0));
    const cleanVec2 = vec2.map(v => (isFinite(v) ? v : 0));

    // Use Euclidean distance normalized by vector magnitudes
    let squaredDiff = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < cleanVec1.length; i++) {
      const diff = cleanVec1[i] - cleanVec2[i];
      squaredDiff += diff * diff;
      norm1 += cleanVec1[i] * cleanVec1[i];
      norm2 += cleanVec2[i] * cleanVec2[i];
    }

    const mag1 = Math.sqrt(norm1);
    const mag2 = Math.sqrt(norm2);
    const avgNorm = (mag1 + mag2) / 2;
    
    if (avgNorm === 0 || !isFinite(avgNorm)) {
      return 0;
    }
    
    const distance = Math.sqrt(squaredDiff);
    const similarity = Math.max(0, 1 - distance / avgNorm);
    
    return isFinite(similarity) ? similarity : 0;
  }

  /**
   * Compute cosine similarity between two vectors
   */
  private computeVectorSimilarity(vec1: number[], vec2: number[]): number {
    if (vec1.length !== vec2.length) {
      throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < vec1.length; i++) {
      dotProduct += vec1[i] * vec2[i];
      norm1 += vec1[i] * vec1[i];
      norm2 += vec2[i] * vec2[i];
    }

    const magnitude = Math.sqrt(norm1) * Math.sqrt(norm2);
    return magnitude > 0 ? dotProduct / magnitude : 0;
  }

  /**
   * Cleanup resources
   */
  dispose() {
    if (this.audioContext.state !== 'closed') {
      this.audioContext.close();
    }
  }
}
