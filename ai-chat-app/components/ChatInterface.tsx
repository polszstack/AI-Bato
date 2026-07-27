'use client';

import React, { useState, useRef, useEffect, KeyboardEvent, FormEvent, JSX } from 'react';
import { Message } from '@/types/chat';
import MessageBubble from './MessageBubble';

export default function ChatInterface(): JSX.Element {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = (): void => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const adjustTextareaHeight = (): void => {
    const textarea = inputRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
    }
  };

  const isGitHubPagesDeployment = typeof window !== 'undefined' && window.location.hostname.includes('github.io');
  const useDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true' || isGitHubPagesDeployment;

  const getApiUrl = (): string => {
    if (typeof window === 'undefined') return '/api/chat';
    const protocol = window.location.protocol;
    const host = window.location.host;
    return `${protocol}//${host}/api/chat`;
  };

  const generateDemoReply = (message: string): string => {
    const lowerMessage = message.toLowerCase();

    if (lowerMessage.includes('email')) {
      return 'I can help draft a polished email. Share the audience, tone, and goal, and I’ll shape a strong first draft for you.';
    }

    if (lowerMessage.includes('code') || lowerMessage.includes('debug')) {
      return 'I would isolate the error, reproduce it with a small example, and check the most recent change first so the fix stays focused.';
    }

    if (lowerMessage.includes('explain')) {
      return 'I would explain it step by step, use a simple analogy, and break the topic into smaller parts so it is easier to follow.';
    }

    return 'This GitHub Pages preview is running in demo mode. Share a prompt and I will respond with a helpful example while the full Gemini-backed experience is hosted on a server-based platform.';
  };

  const simulateDemoResponse = async (message: string): Promise<string> => {
    await new Promise(resolve => setTimeout(resolve, 600));
    return generateDemoReply(message);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };

    const assistantIndex = messages.length + 1;
    const placeholderMessage: Message = {
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
    };

    const requestHistory = messages.slice(-10).map(msg => ({
      role: msg.role,
      content: msg.content,
    }));

    setMessages(prev => [...prev, userMessage, placeholderMessage]);
    setInput('');
    setIsLoading(true);

    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }

    try {
      let assistantReply = '';

      if (useDemoMode) {
        assistantReply = await simulateDemoResponse(input.trim());
      } else {
        const response = await fetch(getApiUrl(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: input.trim(),
            history: requestHistory,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);
          throw new Error(
            errorData?.error || 'HTTP error! status: ' + response.status
          );
        }

        if (!response.body) {
          throw new Error('No response body from the server');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { value, done: readerDone } = await reader.read();
          if (readerDone) break;

          const chunkText = decoder.decode(value, { stream: true });
          assistantReply += chunkText;
          setMessages(prev =>
            prev.map((msg, index) =>
              index === assistantIndex
                ? { ...msg, content: msg.content + chunkText }
                : msg
            )
          );
        }
      }

      if (useDemoMode) {
        setMessages(prev =>
          prev.map((msg, index) =>
            index === assistantIndex ? { ...msg, content: assistantReply } : msg
          )
        );
      }
    } catch (error: unknown) {
      console.error('Error:', error);
      const errorMessage: Message = {
        role: 'assistant',
        content: error instanceof Error
          ? error.message
          : 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date().toISOString(),
        isError: true,
      };
      setMessages(prev =>
        prev.map((msg, index) =>
          index === assistantIndex ? errorMessage : msg
        )
      );
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as FormEvent<HTMLFormElement>);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>): void => {
    setInput(e.target.value);
    adjustTextareaHeight();
  };

  const clearChat = (): void => {
    if (window.confirm('Are you sure you want to clear the chat?')) {
      setMessages([]);
      inputRef.current?.focus();
    }
  };

  return (
    <div className={`flex flex-col h-screen ${darkMode ? 'bg-[#1a1a2e]' : 'bg-gray-50'} transition-colors duration-300`}>
      {/* Header */}
      <header className={`${darkMode ? 'bg-[#16213e] border-gray-700' : 'bg-white border-gray-200'} border-b backdrop-blur-sm`}>
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h1 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-800'}`}>AI Assistant</h1>
              <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Gemini Powered</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {messages.length > 0 && (
              <button
                onClick={clearChat}
                className={`px-3 py-2 text-sm rounded-lg transition-all duration-200 ${
                  darkMode 
                    ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' 
                    : 'text-gray-600 hover:text-red-600 hover:bg-red-50'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-lg transition-all duration-200 ${
                darkMode ? 'text-gray-400 hover:text-yellow-400 hover:bg-yellow-500/10' : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
              }`}
            >
              {darkMode ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-6">
          {messages.length === 0 ? (
            /* Welcome Screen */
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
              <div className={`w-24 h-24 rounded-3xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mb-8 shadow-2xl animate-pulse`}>
                <svg className="w-14 h-14 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
              </div>
              <h2 className={`text-3xl font-bold mb-3 ${darkMode ? 'text-white' : 'text-gray-800'}`}>
                How can I help you?
              </h2>
              <p className={`text-lg mb-10 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                Ask anything, get instant answers
              </p>
              
              {useDemoMode && (
                <div className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${darkMode ? 'border-blue-500/40 bg-blue-500/10 text-blue-200' : 'border-blue-200 bg-blue-50 text-blue-700'}`}>
                  GitHub Pages preview is running in demo mode. The full Gemini experience requires a server-backed host.
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-xl">
                {[
                  { text: 'Write a professional email', icon: '📧' },
                  { text: 'Explain a complex topic', icon: '🧠' },
                  { text: 'Debug my code', icon: '💻' },
                  { text: 'Creative writing ideas', icon: '✨' },
                ].map((suggestion) => (
                  <button
                    key={suggestion.text}
                    onClick={() => {
                      setInput(suggestion.text);
                      setTimeout(() => {
                        inputRef.current?.focus();
                        adjustTextareaHeight();
                      }, 100);
                    }}
                    className={`flex items-center gap-3 px-5 py-4 rounded-2xl border transition-all duration-200 hover:scale-105 ${
                      darkMode 
                        ? 'bg-[#16213e] border-gray-700 text-gray-300 hover:border-blue-500 hover:bg-[#1a2744]' 
                        : 'bg-white border-gray-200 text-gray-700 hover:border-blue-400 hover:shadow-md'
                    }`}
                  >
                    <span className="text-xl">{suggestion.icon}</span>
                    <span className="text-sm font-medium">{suggestion.text}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Messages */
            <div className="space-y-6">
              {messages.map((message, index) => (
                <MessageBubble key={index} message={message} darkMode={darkMode} />
              ))}
            </div>
          )}

          {/* Loading */}
          {isLoading && (
            <div className="flex justify-start mt-6">
              <div className={`flex items-center gap-2 px-6 py-4 rounded-2xl ${darkMode ? 'bg-[#16213e]' : 'bg-white shadow-sm'}`}>
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-bounce"></div>
                  <div className="w-2.5 h-2.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2.5 h-2.5 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Thinking...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className={`border-t ${darkMode ? 'bg-[#16213e] border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="max-w-4xl mx-auto px-4 py-4">
          <form onSubmit={handleSubmit} className="relative">
            <div className={`flex items-end gap-3 p-2 rounded-2xl border-2 transition-all duration-200 ${
              input.trim() 
                ? darkMode ? 'border-blue-500 shadow-lg shadow-blue-500/10' : 'border-blue-500 shadow-lg'
                : darkMode ? 'border-gray-600 hover:border-gray-500' : 'border-gray-200 hover:border-gray-300'
            } ${darkMode ? 'bg-[#1a1a2e]' : 'bg-gray-50'}`}>
              <textarea
                ref={inputRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Message AI Assistant..."
                className={`flex-1 resize-none bg-transparent px-3 py-2 focus:outline-none text-sm ${
                  darkMode ? 'text-white placeholder-gray-500' : 'text-gray-800 placeholder-gray-400'
                }`}
                disabled={isLoading}
                rows={1}
                maxLength={4000}
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className={`p-2.5 rounded-xl transition-all duration-200 ${
                  input.trim()
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg hover:shadow-xl hover:scale-105'
                    : darkMode ? 'bg-gray-700 text-gray-500' : 'bg-gray-200 text-gray-400'
                } disabled:cursor-not-allowed`}
              >
                {isLoading ? (
                  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                )}
              </button>
            </div>
          </form>
          <p className={`text-xs text-center mt-3 ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
            AI can make mistakes. Verify important information.
          </p>
        </div>
      </div>
    </div>
  );
}
