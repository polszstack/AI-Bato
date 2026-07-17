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

    // 7. Send the new prompt through a streaming session
    const streamResult = await chat.sendMessageStream(message);

    const stream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();
        let lastText = '';

        (async () => {
          try {
            for await (const chunk of streamResult.stream) {
              const text = typeof chunk.text === 'function'
                ? chunk.text()
                : chunk.candidates?.[0]?.content?.parts?.map(part => 'text' in part ? part.text : '').join('') || '';
              const delta = text.startsWith(lastText) ? text.slice(lastText.length) : text;
              lastText = text;

              controller.enqueue(encoder.encode(delta));
            }

            await streamResult.response;
            controller.close();
          } catch (streamError: any) {
            controller.error(streamError);
          }
        })();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });

  } catch (error: any) {
    console.error('Gemini API Route Error:', error.message);
    return NextResponse.json(
      { error: error.message || 'An error occurred during text generation' },
      { status: 500 }
    );
  }
}