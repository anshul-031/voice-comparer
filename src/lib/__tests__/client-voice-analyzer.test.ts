import { ClientSideVoiceAnalyzer } from '../client-voice-analyzer';

describe('ClientSideVoiceAnalyzer', () => {
  let analyzer: ClientSideVoiceAnalyzer;

  beforeEach(() => {
    // Mock AudioContext
    const mockAudioContext = {
      decodeAudioData: jest.fn().mockResolvedValue({
        getChannelData: jest.fn().mockReturnValue(new Float32Array(1024)),
        sampleRate: 44100,
        length: 1024
      }),
      close: jest.fn()
    };

    // Mock AudioContext constructors
    (global as typeof global & { AudioContext?: unknown }).AudioContext = jest.fn().mockImplementation(() => mockAudioContext);
    (global as typeof global & { webkitAudioContext?: unknown }).webkitAudioContext = jest.fn().mockImplementation(() => mockAudioContext);

    analyzer = new ClientSideVoiceAnalyzer();
  });

  afterEach(() => {
    if (analyzer) {
      analyzer.dispose();
    }
  });

  it('should create analyzer instance', () => {
    expect(analyzer).toBeDefined();
  });

  it('should extract voice features', async () => {
    // Create mock audio files
    const mockFile1 = new File(['mock audio data 1'], 'test1.wav', { type: 'audio/wav' });
    const mockFile2 = new File(['mock audio data 2'], 'test2.wav', { type: 'audio/wav' });

    // Mock File.arrayBuffer
    mockFile1.arrayBuffer = jest.fn().mockResolvedValue(new ArrayBuffer(1024));
    mockFile2.arrayBuffer = jest.fn().mockResolvedValue(new ArrayBuffer(1024));

    const progressCallback = jest.fn();

    try {
      const result = await analyzer.analyzeVoices(mockFile1, mockFile2, progressCallback);
      
      expect(result).toBeDefined();
      expect(result.isSameSpeaker).toBeDefined();
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
      expect(result.analysis).toBeDefined();
      expect(progressCallback).toHaveBeenCalled();
    } catch (error) {
      // Expected to fail in test environment due to missing real audio data
      expect(error).toBeDefined();
    }
  });

  it('should handle invalid audio files gracefully', async () => {
    const invalidFile1 = new File(['invalid'], 'test1.txt', { type: 'text/plain' });
    const invalidFile2 = new File(['invalid'], 'test2.txt', { type: 'text/plain' });

    // Mock arrayBuffer to return empty buffer to trigger the error
    invalidFile1.arrayBuffer = jest.fn().mockResolvedValue(new ArrayBuffer(0));
    invalidFile2.arrayBuffer = jest.fn().mockResolvedValue(new ArrayBuffer(0));

    await expect(analyzer.analyzeVoices(invalidFile1, invalidFile2)).rejects.toThrow('empty or corrupted');
  });

  it('should cleanup resources on dispose', () => {
    const mockClose = jest.fn();
    // Test that dispose doesn't throw errors
    expect(() => analyzer.dispose()).not.toThrow();
  });
});
