# Voice Comparer

A Next.js application that compares two call recordings to determine if they belong to the same speaker using **client-side Web Audio API analysis** - no external servers required!

## ✨ Key Features

- 🎵 **Audio File Upload**: Drag & drop or click to upload audio files
- � **Client-Side Analysis**: Advanced voice analysis using Web Audio API
- 🔒 **Privacy-First**: All processing happens in your browser - no data sent to servers
- 📊 **Detailed Analysis**: Pitch, formants, spectral features, and MFCC comparison
- 🎯 **Multiple Formats**: Supports MP3, WAV, MP4, AAC, OGG, M4A files
- ⚡ **Real-time Processing**: Fast analysis with progress indicators
- 📱 **Responsive Design**: Works on desktop and mobile devices
- 🌐 **Offline Capable**: No internet connection required after initial load

## 🎤 Voice Analysis Technology

The application uses sophisticated **client-side audio processing** to extract and compare voice characteristics:

### Advanced Feature Extraction
- **Pitch Analysis**: Fundamental frequency using autocorrelation
- **Formant Detection**: Vocal tract resonance frequencies
- **Spectral Features**: Spectral centroid, rolloff, and flux
- **MFCC**: 13-coefficient Mel-frequency cepstral analysis
- **Temporal Features**: Zero-crossing rate and energy distribution

### Privacy & Security
- **100% Client-Side**: All analysis happens in your browser
- **No Data Upload**: Audio files never leave your device
- **GDPR Compliant**: No personal data transmitted or stored
- **Offline Operation**: Works without internet connection

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- Modern browser with Web Audio API support (Chrome, Firefox, Safari, Edge)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd voice-comparer
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000`

### Using the Application

1. **Upload Audio Files**: Click or drag & drop two audio files
2. **Start Analysis**: Click "Compare Voices" button
3. **View Results**: See detailed analysis and similarity percentage
4. **Review Details**: Expand sections for feature breakdown

No configuration or API keys required - everything works out of the box!

## 🔧 Technical Details

### Web Audio API Implementation
- **FFT Analysis**: 2048-point Fast Fourier Transform
- **Window Function**: Hamming window for spectral analysis
- **Pre-emphasis**: High-frequency enhancement filter
- **Sample Rate**: Automatic handling of different rates

### Similarity Algorithm
- **Cosine Similarity**: Multi-dimensional feature comparison
- **Weighted Scoring**: Balanced feature importance
- **Confidence Threshold**: 70% threshold for same speaker
- **Feature Normalization**: Statistical feature scaling

For detailed technical documentation, see [CLIENT_SIDE_ANALYSIS.md](./CLIENT_SIDE_ANALYSIS.md)

## 🧪 Testing

Run the test suite to verify all functionality:

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

## 🏗️ Building for Production

```bash
# Build the application
npm run build

# Start production server
npm start
```

## 📖 Usage

1. **Upload First Recording**: Drag and drop or click to select the first audio file
2. **Upload Second Recording**: Do the same for the second audio file  
3. **Compare Voices**: Click the "Compare Voices" button to start client-side analysis
4. **View Results**: Get detailed results with confidence scores and feature breakdown

### Supported File Formats

- MP3 (.mp3)
- WAV (.wav) 
- MP4 audio (.mp4)
- AAC (.aac)
- OGG (.ogg)
- M4A (.m4a)

### File Size Recommendations

- Maximum file size: No strict limit (processed in browser memory)
- Recommended duration: 30 seconds to 5 minutes for optimal analysis
- File quality: Higher quality recordings provide better analysis accuracy

## 🔬 How It Works

The voice comparison process happens entirely in your browser:

1. **File Upload**: Audio files are loaded into browser memory (never uploaded)
2. **Audio Decoding**: Web Audio API decodes files to raw audio data
3. **Feature Extraction**: Advanced algorithms extract voice characteristics:
   - Pitch and fundamental frequency analysis
   - Formant detection using spectral peaks
   - MFCC computation for voice timbre
   - Spectral feature analysis
4. **Similarity Comparison**: Multi-dimensional cosine similarity calculation
5. **Results Display**: Detailed breakdown of voice features and match confidence

## 📁 Project Structure

```
src/
├── components/           # React components
│   └── VoiceComparer.tsx # Main voice comparison component
├── lib/                 # Core libraries
│   └── client-voice-analyzer.ts # Web Audio API analysis
├── types/               # TypeScript definitions
│   └── index.ts         # Voice analysis types
└── app/                 # Next.js app directory
    ├── page.tsx         # Home page
    └── layout.tsx       # App layout
```

## 🛠️ Technical Architecture

- **Frontend**: Next.js 15, React 19, TypeScript
- **Audio Processing**: Web Audio API, FFT Analysis
- **Styling**: Tailwind CSS with responsive design
- **File Handling**: Browser File API, no server uploads
- **Privacy**: 100% client-side processing
- **Icons**: Lucide React
- **API Integration**: Multiple cloud voice services

## Security

- Files are processed server-side only
- No audio data is stored permanently
- All uploads are validated for file type and size
- Environment variables protect API credentials

## Limitations

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the [technical documentation](./CLIENT_SIDE_ANALYSIS.md)
- Review browser compatibility requirements

## 🔧 Troubleshooting

### Common Issues

1. **"Browser not supported"**
   - Use a modern browser with Web Audio API support
   - Enable JavaScript in your browser
   - Update to the latest browser version

2. **"Analysis failed"**  
   - Check file format is supported (MP3, WAV, etc.)
   - Ensure files contain actual speech/voice
   - Try with shorter audio files (under 5 minutes)

3. **"Loading forever"**
   - Check browser developer console for errors
   - Ensure sufficient memory for large files
   - Try refreshing the page

## 🔗 Links

- [Technical Documentation](./CLIENT_SIDE_ANALYSIS.md)
- [Web Audio API Reference](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [Next.js Documentation](https://nextjs.org/docs)

### API Service Setup Help

- [Azure Speech Services Documentation](https://docs.microsoft.com/en-us/azure/cognitive-services/speech-service/)
- [Google Cloud Speech-to-Text](https://cloud.google.com/speech-to-text/docs)
- [AWS Transcribe Documentation](https://docs.aws.amazon.com/transcribe/)
