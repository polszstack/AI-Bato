import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      return NextResponse.json({ error: 'No API key configured' }, { status: 500 });
    }

    // Array containing only the current, active production tiers
    const modelsToTry = [
      'gemini-3.5-flash',      // Current frontier-class production default (Fast & Free)
      'gemini-3.1-flash-lite', // Ultra-fast, highly budget-friendly workhorse (Free)
      'gemini-2.5-flash',      // Stable previous-generation fallback (Free)
    ];

    const genAI = new GoogleGenerativeAI(apiKey);
    const results: any = {};

    for (const modelName of modelsToTry) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent('Say hello in one word');
        const text = result.response.text();
        results[modelName] = 'WORKS: ' + text.trim();
      } catch (error: any) {
        results[modelName] = 'FAILED: ' + error.message.substring(0, 100);
      }
    }

    return NextResponse.json({ 
      apiKeyPrefix: apiKey.substring(0, 12) + '...',
      results 
    });
    
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}