import { env } from '../config/env.js';

export const askAssistant = async (question) => {
  if (!env.geminiApiKey) {
    return {
      answer:
        'AI chatbot is not configured. Please add your GEMINI_API_KEY to .env file. For now, try asking about crop health, irrigation, or market trends.'
    };
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${env.geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are an expert agricultural advisor for Indian farms. Answer this farming question concisely in 2-3 sentences: ${question}`
                }
              ]
            }
          ]
        })
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Gemini API error');
    }

    const data = await response.json();
    const answer = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Unable to generate response.';

    return { answer };
  } catch (error) {
    console.error('Gemini API error:', error);
    return {
      answer: `Could not reach AI service: ${error.message}. Try asking about specific crops, weather impacts, or market trends.`
    };
  }
};
