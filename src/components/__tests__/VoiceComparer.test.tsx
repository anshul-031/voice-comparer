import { render, screen } from '@testing-library/react';
import VoiceComparer from '../VoiceComparer';

// Mock the audio context and Web Audio API
const mockAudioContext = {
  decodeAudioData: jest.fn(),
  createAnalyser: jest.fn(),
  createGain: jest.fn(),
  createBufferSource: jest.fn(),
  destination: {},
  close: jest.fn(),
  state: 'running',
};

// Mock AudioContext
(global as any).AudioContext = jest.fn(() => mockAudioContext);
(global as any).webkitAudioContext = jest.fn(() => mockAudioContext);

// Mock fetch for API calls
global.fetch = jest.fn() as jest.MockedFunction<typeof fetch>;

describe('VoiceComparer Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders without crashing', () => {
    render(<VoiceComparer />);
    
    // Check for upload areas
    const uploadAreas = screen.getAllByText(/Drag & drop an audio file here/i);
    expect(uploadAreas).toHaveLength(2);
  });

  test('renders upload areas for both audio files', () => {
    render(<VoiceComparer />);
    
    const uploadAreas = screen.getAllByText(/Drag & drop an audio file here/i);
    expect(uploadAreas).toHaveLength(2);
    
    expect(screen.getByText('First Call Recording')).toBeDefined();
    expect(screen.getByText('Second Call Recording')).toBeDefined();
  });

  test('shows compare button as disabled initially', () => {
    render(<VoiceComparer />);
    
    const compareButton = screen.getByRole('button', { name: /compare voices/i });
    expect(compareButton.hasAttribute('disabled')).toBe(true);
  });

  test('shows reset button as enabled initially', () => {
    render(<VoiceComparer />);

    const resetButton = screen.getByRole('button', { name: /reset/i });
    expect(resetButton.hasAttribute('disabled')).toBe(false);
  });

  test('renders logs toggle button', () => {
    render(<VoiceComparer />);
    
    const logsButton = screen.getByRole('button', { name: /show analysis logs/i });
    expect(logsButton).toBeDefined();
  });
});
