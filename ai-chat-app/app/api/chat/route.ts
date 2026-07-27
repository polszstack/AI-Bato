import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, history = [] } = body;

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key not configured' },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

    const formattedHistory = history.slice(-6).map((msg: { role: string; content: string }) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    const chat = model.startChat({ history: formattedHistory });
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
