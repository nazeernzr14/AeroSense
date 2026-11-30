import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Send, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getAqiCategory, getDisplayAqi } from '../../utils/aqi';

const SUGGESTED_QUESTIONS = [
  'Is it safe to go jogging today?',
  'What precautions should my family take?',
  'How can I improve indoor air quality?',
  'When is the best time to go outside?',
  'How can I reduce my pollution exposure?',
];

export function AiAssistantView() {
  const {
    aqiData,
    aqiScale,
    chatMessages,
    chatLoading,
    chatError,
    sendChatMessage,
    clearChatHistory,
  } = useApp();

  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  const currentAqi = aqiData ? getDisplayAqi(aqiData.current, aqiScale) : null;
  const cat = currentAqi !== null ? getAqiCategory(currentAqi, aqiScale) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || chatLoading) return;
    const text = input;
    setInput('');
    await sendChatMessage(text);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] min-h-[540px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] overflow-hidden">
      {/* Header Context Bar */}
      <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold font-display">BreatheWise AI Assistant</h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {aqiData ? (
              <>
                Grounded in {aqiData.isDemo ? 'Sample Demo Data' : 'Live Telemetry'} ·{' '}
                {aqiData.locationName} ·{' '}
                <span className="font-tabular font-medium text-[#111814] dark:text-white">
                  AQI {currentAqi} ({cat?.shortLabel}) · PM2.5 {aqiData.current.pm25} µg/m³ ·{' '}
                  {aqiData.current.temperature}°C
                </span>
              </>
            ) : (
              'Loading air quality context...'
            )}
          </p>
        </div>

        {chatMessages.length > 0 && (
          <button
            type="button"
            onClick={() => void clearChatHistory()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-red-600 dark:hover:text-red-400 border border-neutral-200 dark:border-neutral-700 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Chat
          </button>
        )}
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {chatMessages.length === 0 ? (
          <div className="max-w-2xl mx-auto py-8 space-y-6">
            <div className="space-y-2">
              <h2 className="text-xl font-semibold font-display">
                Ask anything about today’s air quality and daily safety.
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                Every response uses your location’s current AQI, PM2.5, wind speed, hourly forecast, and household preferences—and explains why each step helps reduce exposure.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Suggested questions
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={chatLoading}
                    onClick={() => void sendChatMessage(q)}
                    className="text-left p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:border-emerald-600 dark:hover:border-emerald-500 bg-[#FAFBF9] dark:bg-[#0D1110] text-sm text-[#111814] dark:text-neutral-100 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-4">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#14532D] dark:bg-emerald-700 text-white'
                      : 'bg-[#FAFBF9] dark:bg-[#0D1110] border border-neutral-200 dark:border-neutral-800 text-[#111814] dark:text-neutral-100'
                  }`}
                >
                  {msg.content}
                </div>
                <span className="text-[11px] text-neutral-400 mt-1 px-1 font-tabular">
                  {msg.role === 'user' ? 'You' : 'BreatheWise AI'} ·{' '}
                  {new Date(msg.createdAtIso).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}

            {chatLoading && (
              <div className="flex items-start">
                <div className="rounded-xl px-4 py-3 bg-[#FAFBF9] dark:bg-[#0D1110] border border-neutral-200 dark:border-neutral-800 flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 dark:text-emerald-400" />
                  <span>Analyzing current air quality and preparing guidance...</span>
                </div>
              </div>
            )}

            {chatError && (
              <div className="p-3.5 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
                {chatError}
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Quick Prompt Strip when chatting */}
      {chatMessages.length > 0 && (
        <div className="px-5 py-2 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center gap-2 overflow-x-auto">
          {SUGGESTED_QUESTIONS.slice(0, 3).map((q) => (
            <button
              key={q}
              type="button"
              disabled={chatLoading}
              onClick={() => void sendChatMessage(q)}
              className="px-3 py-1 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap shrink-0"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#111614] flex items-center gap-3"
      >
        <input
          type="text"
          value={input}
          maxLength={2000}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about jogging safety, window ventilation, mask fit, or family precautions..."
          className="flex-1 px-4 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
        />
        <button
          type="submit"
          disabled={chatLoading || !input.trim()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  );
}
