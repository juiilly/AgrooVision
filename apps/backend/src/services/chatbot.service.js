import { env } from '../config/env.js';

const MODEL_CANDIDATES = [
  env.geminiModel,
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-flash-latest'
].filter(Boolean);

const seemsIncomplete = (text) => {
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    return true;
  }

  return !/[.!?)]$/.test(trimmed);
};

const buildFallbackAnswer = (question) => {
  const query = String(question || '').toLowerCase();

  if (query.includes('irrig')) {
    return [
      '- Irrigate in the early morning or after sunset to reduce evaporation and plant stress.',
      '- Water immediately if soil is dry 4 to 6 inches deep or leaves wilt by midday.',
      '- Avoid midday irrigation and avoid heavy fertilizer until crop moisture stress is controlled.'
    ].join('\n');
  }

  if (query.includes('fertil')) {
    return [
      '- Apply fertilizer only when soil moisture is adequate so nutrients can move safely into the root zone.',
      '- Split nitrogen doses instead of one heavy application to reduce burn and wastage.',
      '- Hold strong fertilizer application during visible heat stress, wilting, or very dry topsoil.'
    ].join('\n');
  }

  if (query.includes('pest') || query.includes('disease')) {
    return [
      '- Inspect the lower leaf surface and new growth early morning when pest activity is easier to spot.',
      '- Remove badly affected leaves first and keep irrigation balanced to avoid excess plant stress.',
      '- If spread is rising, use a crop-specific control after confirming the exact pest or disease.'
    ].join('\n');
  }

  if (query.includes('market') || query.includes('sell') || query.includes('price')) {
    return [
      '- Compare the strongest mandi price with transport, handling, and storage cost before dispatch.',
      '- Sell in batches when prices are uncertain instead of committing the full lot at once.',
      '- Protect quality in storage because damaged lots lose negotiating power even in stronger markets.'
    ].join('\n');
  }

  if (query.includes('crop') || query.includes('grow') || query.includes('plant')) {
    return [
      '- Match crop choice to heat, rainfall outlook, soil type, and irrigation reliability first.',
      '- Prefer resilient varieties when weather is unstable or water availability is uncertain.',
      '- Check the sale window and nearby mandi demand before finalizing the crop plan.'
    ].join('\n');
  }

  return [
    '- Start with current weather, soil moisture, crop stage, and visible stress symptoms.',
    '- Make small timely adjustments first, especially irrigation timing, field scouting, and stock planning.',
    '- Use the weather, market, and farm pages together before taking a costly field decision.'
  ].join('\n');
};

const normalizeAnswer = (answer, question) => {
  const cleaned = String(answer || '').trim();
  return seemsIncomplete(cleaned) ? buildFallbackAnswer(question) : cleaned;
};

const callGemini = async (model, question) => {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.geminiApiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        generationConfig: {
          temperature: 0.5,
          topP: 0.9,
          maxOutputTokens: 700
        },
        contents: [
          {
            parts: [
              {
                text: `You are an expert agricultural advisor for Indian farms. Respond in exactly 3 concise bullet points, each under 18 words. No headings. Focus on irrigation timing, crop health, fertilizer, pest prevention, mandi timing, and simple field decisions. User question: ${question}`
              }
            ]
          }
        ]
      })
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `Gemini API error for ${model}`);
  }

  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts || [];
  const answer = parts.map((part) => part?.text || '').join('').trim();
  return answer || 'Unable to generate response.';
};

export const askAssistant = async (question) => {
  if (!env.geminiApiKey) {
    return {
      answer:
        'AI chatbot is not configured. Please add your GEMINI_API_KEY to .env file. For now, try asking about crop health, irrigation, or market trends.'
    };
  }

  let lastError = null;

  for (const model of MODEL_CANDIDATES) {
    try {
      const answer = await callGemini(model, question);
      return { answer: normalizeAnswer(answer, question), model };
    } catch (error) {
      lastError = error;
      console.error(`Gemini API error for ${model}:`, error.message);
    }
  }

  return {
    answer: buildFallbackAnswer(question),
    model: 'fallback-rule-engine',
    warning: `Could not reach AI service: ${lastError?.message || 'Unknown error'}`
  };
};
