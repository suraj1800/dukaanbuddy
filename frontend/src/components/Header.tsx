import React from 'react';
import { Language } from '../types';

interface HeaderProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  voiceReplies: boolean;
  onVoiceRepliesChange: (val: boolean) => void;
  autoListen: boolean;
  onAutoListenChange: (val: boolean) => void;
  isOnline: boolean;
  pendingSyncCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  language,
  onLanguageChange,
  voiceReplies,
  onVoiceRepliesChange,
  autoListen,
  onAutoListenChange,
  isOnline,
  pendingSyncCount
}) => {
  return (
    <header className="mb-4">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-black m-0 text-left">
          Smart Kirana AI
        </h1>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span
            className={`inline-block w-2.5 h-2.5 rounded-full ${
              isOnline ? 'bg-green-600' : 'bg-red-500'
            }`}
          />
          <span>{isOnline ? 'Online' : 'Offline'}</span>
          {pendingSyncCount > 0 && (
            <span className="bg-black text-white px-1.5 py-0.5 rounded-full text-[10px]">
              {pendingSyncCount} sync pending
            </span>
          )}
        </div>
      </div>
      <p className="text-black text-base sm:text-lg mb-4 text-left font-normal">
        Speak. Confirm. Save.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-4 text-sm">
        <select
          value={language}
          onChange={(e) => onLanguageChange(e.target.value as Language)}
          aria-label="Language selection"
          className="bg-white text-black border-2 border-black rounded-2xl px-3.5 py-2 text-base font-medium outline-none cursor-pointer"
        >
          <option value="en">English</option>
          <option value="ta">தமிழ் (Tamil)</option>
          <option value="hi">हिन्दी (Hindi)</option>
        </select>

        <label className="flex items-center gap-1.5 cursor-pointer text-black font-medium select-none">
          <input
            type="checkbox"
            checked={voiceReplies}
            onChange={(e) => onVoiceRepliesChange(e.target.checked)}
            className="w-4 h-4 accent-black cursor-pointer"
          />
          Voice replies
        </label>

        <label className="flex items-center gap-1.5 cursor-pointer text-black font-medium select-none">
          <input
            type="checkbox"
            checked={autoListen}
            onChange={(e) => onAutoListenChange(e.target.checked)}
            className="w-4 h-4 accent-black cursor-pointer"
          />
          Auto-listen after question
        </label>
      </div>
    </header>
  );
};
