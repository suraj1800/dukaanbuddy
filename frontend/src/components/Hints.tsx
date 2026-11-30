import React from 'react';

interface HintsProps {
  hints: string[];
  onHintClick: (text: string) => void;
}

export const Hints: React.FC<HintsProps> = ({ hints, onHintClick }) => {
  return (
    <div className="flex flex-wrap gap-2 justify-center mb-4">
      {hints.map((hint, idx) => (
        <button
          key={idx}
          type="button"
          onClick={() => onHintClick(hint)}
          className="text-sm px-3 py-1.5 rounded-2xl border-2 border-black bg-white hover:bg-[#eee] transition-colors cursor-pointer font-medium"
        >
          “{hint}”
        </button>
      ))}
    </div>
  );
};
