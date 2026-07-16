import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, history = [] } = body;

    // 1. Basic Validation
    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // 2. Safely extract the hidden API key from environment variables
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key not configured' },
        { status: 500 }
      );
    }

    // 3. Initialize the Google Generative AI Client
    const genAI = new GoogleGenerativeAI(apiKey);
    
    // 4. Use the active production default model (gemini-3.5-flash)
    const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash' });

    // 5. Structure conversation history perfectly for the Google API
    // Maps roles to 'user' or 'model' and bounds the history size for optimal performance
    const formattedHistory = history.slice(-6).map((msg: { role: string; content: string }) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    // 6. Start a native stateful chat context
    const chat = model.startChat({
      history: formattedHistory,
    });

    // 7. Send the new prompt natively through the multi-turn session
    const result = await chat.sendMessage(message);
    const text = result.response.text();

    // 8. Return the enhanced description response back to the client
    return NextResponse.json({ response: text });

  } catch (error: any) {
    console.error('Gemini API Route Error:', error.message);
    return NextResponse.json(
      { error: error.message || 'An error occurred during text generation' },
      { status: 500 }
    );
  }
}