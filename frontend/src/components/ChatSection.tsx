import React, { useState, useRef, useEffect } from 'react';
import { Message } from '../types';

interface ChatSectionProps {
  messages: Message[];
  onSubmitText: (text: string) => void;
  onStop: () => void;
  onClear: () => void;
}

export const ChatSection: React.FC<ChatSectionProps> = ({
  messages,
  onSubmitText,
  onStop,
  onClear
}) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) return;
    setInputText('');
    onSubmitText(trimmed);
  };

  return (
    <section className="border-2 border-black rounded-[28px] bg-white p-4 sm:p-5 text-left flex flex-col mb-5">
      <div
        className="h-[300px] sm:h-[320px] flex flex-col gap-3 overflow-y-auto pb-3 pr-1"
        aria-live="polite"
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[86%] sm:max-w-[80%] px-4 py-3 rounded-[20px] text-base sm:text-[17px] leading-relaxed break-words text-black font-normal ${
              m.who === 'bot'
                ? 'bg-[#f1f1f1] border border-[#d9d9d9] self-start'
                : 'bg-white border-2 border-black self-end'
            }`}
          >
            {m.text}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-[1fr_auto] gap-2.5 mt-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Or type here..."
          autoComplete="off"
          className="w-full px-4 py-3 rounded-[20px] border-2 border-black bg-white text-black text-base outline-none placeholder:text-[#555]"
        />
        <button
          type="submit"
          className="border-2 border-black text-black bg-white rounded-[20px] px-4 py-3 text-base font-semibold hover:bg-[#eee] transition-colors cursor-pointer select-none"
        >
          Send ➤
        </button>
      </form>

      <div className="flex flex-wrap gap-2.5 mt-3">
        <button
          type="button"
          onClick={onStop}
          className="flex-1 min-w-[90px] border-2 border-black bg-white rounded-[20px] py-2.5 px-3 text-sm sm:text-base font-medium hover:bg-[#eee] transition-colors cursor-pointer"
        >
          ⏹️ Stop
        </button>
        <button
          type="button"
          onClick={onClear}
          className="flex-1 min-w-[90px] border-2 border-black bg-white rounded-[20px] py-2.5 px-3 text-sm sm:text-base font-medium hover:bg-[#eee] transition-colors cursor-pointer"
        >
          🗑️ Clear chat
        </button>
      </div>
    </section>
  );
};
