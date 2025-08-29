'use client';

import VoiceComparer from '@/components/VoiceComparer';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl md:text-6xl">
            Voice Comparer
          </h1>
          <p className="mt-3 max-w-md mx-auto text-base text-gray-500 sm:text-lg md:mt-5 md:text-xl md:max-w-3xl">
            Upload two call recordings and discover if they belong to the same speaker using advanced AI voice analysis.
          </p>
        </div>
        
        <VoiceComparer />
      </div>
    </div>
  );
}
