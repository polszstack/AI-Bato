export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isError?: boolean;
}

export interface ChatRequest {
  message: string;
  history: {
    role: 'user' | 'assistant';
    content: string;
  }[];
}

export interface ChatResponse {
  response?: string;
  error?: string;
}

export interface ApiError {
  error: string;
}
