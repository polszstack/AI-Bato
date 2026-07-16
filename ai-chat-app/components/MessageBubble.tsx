'use client';

import { useState, type ReactNode } from 'react';
import { Message } from '@/types/chat';

interface MessageBubbleProps {
  message: Message;
  darkMode: boolean;
}

export default function MessageBubble({ message, darkMode }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const isError = message.isError;
  const [copied, setCopied] = useState(false);

  const formatTime = (timestamp: string): string => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderContent = (content: string): ReactNode => {
    if (content.includes('```')) {
      const parts = content.split('```');
      return (
        <div>
          {parts.map((part, index) => {
            if (index % 2 === 1) {
              const lines = part.split('\n');
              const language = lines[0];
              const code = lines.slice(1).join('\n');
              return (
                <div key={index} className={`my-3 rounded-xl overflow-hidden ${darkMode ? 'bg-gray-800' : 'bg-gray-900'}`}>
                  {language && (
                    <div className={`flex items-center justify-between px-4 py-2 ${darkMode ? 'bg-gray-700' : 'bg-gray-800'}`}>
                      <span className="text-xs text-gray-400">{language || 'code'}</span>
                      <button
                        onClick={() => copyToClipboard(code)}
                        className="text-xs text-gray-400 hover:text-white transition-colors"
                      >
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  )}
                  <pre className="p-4 overflow-x-auto">
                    <code className="text-sm text-gray-100">{code}</code>
                  </pre>
                </div>
              );
            }
            return (
              <div key={index} className="whitespace-pre-wrap leading-relaxed">
                {part.split('\n').map((line, lineIndex) => (
                  <p key={lineIndex} className="min-h-[1.5em]">
                    {line || '\u00A0'}
                  </p>
                ))}
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <div className="whitespace-pre-wrap leading-relaxed">
        {content.split('\n').map((line, index) => (
          <p key={index} className="min-h-[1.5em]">
            {line || '\u00A0'}
          </p>
        ))}
      </div>
    );
  };

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
      <div className={`flex gap-4 max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg ${
          isUser 
            ? 'bg-gradient-to-br from-blue-500 to-blue-600' 
            : isError 
              ? 'bg-gradient-to-br from-red-500 to-red-600'
              : 'bg-gradient-to-br from-purple-500 to-pink-600'
        }`}>
          <span className="text-white text-sm font-bold">
            {isUser ? 'U' : isError ? '!' : 'AI'}
          </span>
        </div>

        {/* Message Content */}
        <div className="group">
          <div className={`rounded-2xl px-5 py-3.5 shadow-lg ${
            isUser 
              ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-br-md' 
              : isError 
                ? 'bg-red-500/10 border border-red-500/30 text-red-500' 
                : darkMode 
                  ? 'bg-[#16213e] text-gray-200 border border-gray-700/50 rounded-bl-md'
                  : 'bg-white text-gray-800 border border-gray-100 rounded-bl-md'
          }`}>
            <div className={`text-sm ${isError ? 'font-medium' : ''}`}>
              {renderContent(message.content)}
            </div>
          </div>
          
          {/* Timestamp & Copy */}
          <div className={`flex items-center gap-2 mt-1.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
            <span className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
              {formatTime(message.timestamp)}
            </span>
            {!isUser && !isError && (
              <button
                onClick={() => copyToClipboard(message.content)}
                className={`text-xs transition-all duration-200 ${
                  copied 
                    ? 'text-green-500' 
                    : darkMode ? 'text-gray-600 hover:text-gray-400' : 'text-gray-400 hover:text-gray-600'
                } opacity-0 group-hover:opacity-100`}
              >
                {copied ? '✓ Copied' : 'Copy'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
