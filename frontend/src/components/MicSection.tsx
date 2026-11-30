import React from 'react';

export type MicState = '' | 'listening' | 'speaking' | 'thinking';

interface MicSectionProps {
  micState: MicState;
  onMicClick: () => void;
  liveText: string;
  statusText: string;
  isError?: boolean;
}

export const MicSection: React.FC<MicSectionProps> = ({
  micState,
  onMicClick,
  liveText,
  statusText,
  isError
}) => {
  const getMicClass = () => {
    switch (micState) {
      case 'listening':
        return 'bg-[#e6e6e6] animate-mic-listening';
      case 'speaking':
        return 'bg-[#f1f1f1] animate-mic-speaking';
      case 'thinking':
        return 'opacity-60 bg-white';
      default:
        return 'bg-white hover:bg-[#f5f5f5]';
    }
  };

  return (
    <div className="flex flex-col items-center mb-3">
      <button
        type="button"
        onClick={onMicClick}
        aria-label="Tap to speak"
        className={`w-[130px] h-[130px] sm:w-[140px] sm:h-[140px] rounded-full border-[3px] border-black text-5xl sm:text-[54px] flex items-center justify-center cursor-pointer transition-transform duration-150 active:scale-95 select-none ${getMicClass()}`}
      >
        🎙️
      </button>

      <div
        className="min-h-[28px] text-black text-lg sm:text-xl font-medium my-1.5 px-3 break-words text-center"
        aria-live="polite"
      >
        {liveText || ''}
      </div>

      <div
        className={`text-sm sm:text-base mb-3 transition-colors ${
          isError ? 'text-black font-bold' : 'text-black font-normal'
        }`}
      >
        {statusText}
      </div>
    </div>
  );
};
