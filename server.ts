import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const UPLOAD_DIR = path.resolve('/tmp/breathewise-uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Server-side Gemini client with required telemetry header
function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const GEMINI_MODEL = 'gemini-4-hydrogen';

// Simple in-memory cache for Open-Meteo responses (10 minutes)
const aqiCache = new Map<string, { expiresAt: number; payload: unknown }>();

function calcIndiaNaqi(pm25: number, pm10: number): number {
  const calcSub = (c: number, bps: [number, number, number, number][]): number => {
    const val = Math.max(0, c);
    for (const [cLow, cHigh, iLow, iHigh] of bps) {
      if (val <= cHigh) {
        return Math.round(((iHigh - iLow) / (cHigh - cLow)) * (val - cLow) + iLow);
      }
    }
    return 500;
  };
  const pm25Bps: [number, number, number, number][] = [
    [0, 30, 0, 50],
    [30.1, 60, 51, 100],
    [60.1, 90, 101, 200],
    [90.1, 120, 201, 300],
    [120.1, 250, 301, 400],
    [250.1, 500, 401, 500],
  ];
  const pm10Bps: [number, number, number, number][] = [
    [0, 50, 0, 50],
    [50.1, 100, 51, 100],
    [100.1, 250, 101, 200],
    [250.1, 350, 201, 300],
    [350.1, 430, 301, 400],
    [430.1, 600, 401, 500],
  ];
  return Math.max(calcSub(pm25, pm25Bps), calcSub(pm10, pm10Bps));
}

function weatherCodeLabel(code: number): string {
  const labels: Record<number, string> = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog / Haze',
    48: 'Dense winter fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Light rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Light snow',
    80: 'Rain showers',
    95: 'Thunderstorm',
  };
  return labels[code] ?? 'Urban haze';
}

function formatAqiContextForPrompt(aqiData: any, profile: any): string {
  if (!aqiData || !aqiData.current) {
    return 'No live AQI data was provided. Explicitly state that real-time measurements are unavailable right now and give only general evidence-based guidance without inventing numbers.';
  }
  const c = aqiData.current;
  const forecastSlice = Array.isArray(aqiData.hourly)
    ? aqiData.hourly
        .filter((h: any) => h.isForecast)
        .slice(0, 18)
        .map(
          (h: any) =>
            `${h.label}: US AQI ${h.usAqi}, India NAQI ${h.indiaAqi}, PM2.5 ${h.pm25} ug/m3, Temp ${h.temperature}C, Wind ${h.windSpeed} km/h`
        )
        .join('\n')
    : 'Hourly forecast unavailable.';

  const familyText =
    profile?.familyGroups?.length > 0
      ? profile.familyGroups.join(', ')
      : 'general household';

  return [
    `Data Status: ${aqiData.isDemo ? 'SAMPLE DEMO DATA (clearly mention if referencing numbers that live API was unavailable)' : 'LIVE SENSOR/MODEL DATA'}`,
    `Source: ${aqiData.source || 'Open-Meteo'}`,
    `Location: ${aqiData.locationName || 'Unknown'} (${aqiData.lat}, ${aqiData.lng})`,
    `Last Updated: ${aqiData.updatedAt || 'Unknown'}`,
    `Current Readings: US AQI ${c.usAqi}, India NAQI ${c.indiaAqi}, PM2.5 ${c.pm25} ug/m3, PM10 ${c.pm10} ug/m3, NO2 ${c.no2} ug/m3, Ozone ${c.ozone} ug/m3`,
    `Weather: ${c.weatherLabel}, Temperature ${c.temperature}C (Feels like ${c.apparentTemperature}C), Humidity ${c.humidity}%, Wind ${c.windSpeed} km/h`,
    `User Context: Age group ${profile?.ageGroup || 'unspecified'}, Lifestyle "${profile?.lifestyle || 'urban resident'}", Daily outdoor target ${profile?.outdoorActivityMinutes ?? 45} min, Family groups: ${familyText}.`,
    `Upcoming Hourly Forecast:\n${forecastSlice}`,
  ].join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Serve uploaded community report thumbnails safely
  app.get('/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename || '');
    if (!/^[a-zA-Z0-9_\-]+\.(jpg|jpeg|png|webp)$/.test(safeName)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const fullPath = path.join(UPLOAD_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      res.status(404).json({ error: 'Image not found' });
      return;
    }
    res.sendFile(fullPath);
  });

  // Upload endpoint for compressed community report photos (keeps Firestore documents small)
  app.post('/api/uploads', (req, res) => {
    try {
      const { dataUrl } = req.body || {};
      if (typeof dataUrl !== 'string') {
        res.status(400).json({ error: 'Missing image dataUrl' });
        return;
      }
      const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        res.status(400).json({ error: 'Only JPEG, PNG, or WebP images are supported.' });
        return;
      }
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 650 * 1024) {
        res.status(413).json({ error: 'Image exceeds 650KB compressed limit.' });
        return;
      }
      const filename = `report_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);
      res.json({ url: `/uploads/${filename}` });
    } catch (err) {
      console.error('Upload error:', err);
      res.status(500).json({ error: 'Failed to store uploaded image.' });
    }
  });

  // Public runtime browser config (Google Maps key if injected server-side)
  app.get('/api/config', (_req, res) => {
    const mapsApiKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_PLATFORM_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      '';
    res.json({
      mapsApiKey,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  // Live Open-Meteo Air Quality & Weather endpoint
  app.get('/api/air-quality', async (req, res) => {
    const lat = Number(req.query.lat ?? 28.6139);
    const lng = Number(req.query.lng ?? 77.209);
    const locationName = String(req.query.name || 'New Delhi, India').slice(0, 120);

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      res.status(400).json({ error: 'Invalid latitude or longitude.' });
      return;
    }

    const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    const cached = aqiCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ ...(cached.payload as Record<string, unknown>), locationName });
      return;
    }

    try {
      const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide&hourly=us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone&past_days=1&forecast_days=2&timezone=auto`;
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m&past_days=1&forecast_days=2&timezone=auto`;

      const [aqiResp, weatherResp] = await Promise.all([
        fetch(aqiUrl, { signal: AbortSignal.timeout(9000) }),
        fetch(weatherUrl, { signal: AbortSignal.timeout(9000) }),
      ]);

      if (!aqiResp.ok || !weatherResp.ok) {
        throw new Error(`Upstream API error: AQI ${aqiResp.status}, Weather ${weatherResp.status}`);
      }

      const [aqiJson, weatherJson] = await Promise.all([aqiResp.json(), weatherResp.json()]);

      const curAqi = aqiJson.current || {};
      const curW = weatherJson.current || {};
      const pm25 = Number(curAqi.pm2_5 ?? 0);
      const pm10 = Number(curAqi.pm10 ?? 0);
      const usAqi = Math.round(Number(curAqi.us_aqi ?? 0));
      const indiaAqi = calcIndiaNaqi(pm25, pm10);

      const times: string[] = aqiJson.hourly?.time || [];
      const currentIso = String(curAqi.time || new Date().toISOString()).slice(0, 13);
      let currentIdx = times.findIndex((t) => t.startsWith(currentIso));
      if (currentIdx < 0) currentIdx = Math.min(24, Math.max(0, times.length - 1));

      const startIdx = Math.max(0, currentIdx - 24);
      const endIdx = Math.min(times.length, currentIdx + 24);

      const hourly = [];
      for (let i = startIdx; i < endIdx; i++) {
        const t = times[i];
        const hPm25 = Number(aqiJson.hourly?.pm2_5?.[i] ?? pm25);
        const hPm10 = Number(aqiJson.hourly?.pm10?.[i] ?? pm10);
        const hUsAqi = Math.round(Number(aqiJson.hourly?.us_aqi?.[i] ?? usAqi));
        const hourPart = t.includes('T') ? t.split('T')[1]?.slice(0, 5) : t.slice(0, 5);
        hourly.push({
          time: t,
          label: hourPart || `${i}:00`,
          usAqi: hUsAqi,
          indiaAqi: calcIndiaNaqi(hPm25, hPm10),
          pm25: Math.round(hPm25 * 10) / 10,
          pm10: Math.round(hPm10 * 10) / 10,
          no2: Math.round(Number(aqiJson.hourly?.nitrogen_dioxide?.[i] ?? 0) * 10) / 10,
          ozone: Math.round(Number(aqiJson.hourly?.ozone?.[i] ?? 0) * 10) / 10,
          temperature: Math.round(Number(weatherJson.hourly?.temperature_2m?.[i] ?? curW.temperature_2m ?? 20) * 10) / 10,
          humidity: Math.round(Number(weatherJson.hourly?.relative_humidity_2m?.[i] ?? curW.relative_humidity_2m ?? 50)),
          windSpeed: Math.round(Number(weatherJson.hourly?.wind_speed_10m?.[i] ?? curW.wind_speed_10m ?? 5) * 10) / 10,
          isForecast: i > currentIdx,
        });
      }

      const payload = {
        locationName,
        lat,
        lng,
        isDemo: false,
        source: 'Open-Meteo Air Quality & Weather API (CAMS / Global Model)',
        updatedAt: new Date().toISOString(),
        current: {
          usAqi,
          indiaAqi,
          pm25: Math.round(pm25 * 10) / 10,
          pm10: Math.round(pm10 * 10) / 10,
          no2: Math.round(Number(curAqi.nitrogen_dioxide ?? 0) * 10) / 10,
          ozone: Math.round(Number(curAqi.ozone ?? 0) * 10) / 10,
          so2: Math.round(Number(curAqi.sulphur_dioxide ?? 0) * 10) / 10,
          co: Math.round(Number(curAqi.carbon_monoxide ?? 0)),
          temperature: Math.round(Number(curW.temperature_2m ?? 20) * 10) / 10,
          apparentTemperature: Math.round(Number(curW.apparent_temperature ?? curW.temperature_2m ?? 20) * 10) / 10,
          humidity: Math.round(Number(curW.relative_humidity_2m ?? 50)),
          windSpeed: Math.round(Number(curW.wind_speed_10m ?? 5) * 10) / 10,
          weatherCode: Number(curW.weather_code ?? 0),
          weatherLabel: weatherCodeLabel(Number(curW.weather_code ?? 0)),
        },
        hourly,
      };

      aqiCache.set(cacheKey, { expiresAt: Date.now() + 10 * 60 * 1000, payload });
      res.json(payload);
    } catch (err) {
      console.error('Open-Meteo fetch failed:', err);
      res.status(502).json({
        error: 'Live air quality provider is temporarily unreachable.',
      });
    }
  });

  // City search via Open-Meteo Geocoding API
  app.get('/api/geocode', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      res.json({ results: [] });
      return;
    }
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`;
      const resp = await fetch(url, { signal: AbortSignal.timeout(7000) });
      if (!resp.ok) throw new Error(`Geocode failed: ${resp.status}`);
      const json = await resp.json();
      const results = (json.results || []).map((r: any) => ({
        name: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
        region: r.admin1 || '',
        country: r.country || '',
        lat: Number(r.latitude),
        lng: Number(r.longitude),
      }));
      res.json({ results });
    } catch (err) {
      console.error('Geocode error:', err);
      res.status(502).json({ error: 'Location search unavailable.', results: [] });
    }
  });

  // Reverse geocoding helper for GPS coordinates
  app.get('/api/reverse-geocode', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      res.status(400).json({ error: 'Invalid coordinates' });
      return;
    }
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=11`;
      const resp = await fetch(url, {
        headers: { 'User-Agent': 'BreatheWiseAI/1.0' },
        signal: AbortSignal.timeout(6000),
      });
      if (!resp.ok) throw new Error('Reverse geocode unavailable');
      const json = await resp.json();
      const addr = json.address || {};
      const city = addr.city || addr.town || addr.suburb || addr.county || addr.state || 'Your Location';
      const country = addr.country || '';
      res.json({ name: country ? `${city}, ${country}` : city });
    } catch {
      res.json({ name: `Current Location (${lat.toFixed(2)}, ${lng.toFixed(2)})` });
    }
  });

  // --- Gemini AI Endpoints ---

  // 1. AI Air Quality Assistant Chat
  app.post('/api/ai/chat', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }
    const { message, history = [], aqiData, profile } = req.body || {};
    if (typeof message !== 'string' || !message.trim() || message.length > 2000) {
      res.status(400).json({ error: 'Please provide a valid question under 2000 characters.' });
      return;
    }

    const contextBlock = formatAqiContextForPrompt(aqiData, profile);
    const systemInstruction = `You are BreatheWise AI, a calm, accurate, empathetic urban air quality and sustainable living assistant.

STRICT GROUNDING RULES:
1. Base EVERY quantitative reference ONLY on the LIVE/DEMO CONTEXT provided below. Never invent AQI readings, PM2.5 measurements, percentage health risk claims, or fabricated environmental statistics.
2. Always explain WHY each recommendation matters (e.g., how PM2.5 penetrates deep airways, how thermal inversion traps morning smog, how HEPA filtration reduces indoor particulates).
3. Never diagnose medical conditions or replace professional medical advice. When discussing children, older adults, or sensitive individuals, give general environmental safety precautions and advise consulting a clinician for respiratory symptoms.
4. Never claim houseplants alone effectively clean urban indoor air pollution.
5. Keep answers well-structured, concise (150-280 words unless user asks for deep detail), practical, and free of buzzwords.

CURRENT ENVIRONMENTAL CONTEXT:
${contextBlock}`;

    try {
      const formattedHistory = Array.isArray(history)
        ? history.slice(-8).map((h: any) => ({
            role: h.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: String(h.content || '').slice(0, 2000) }],
          }))
        : [];

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [...formattedHistory, { role: 'user', parts: [{ text: message.trim() }] }],
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ reply: response.text || 'I could not generate a response right now. Please try again.' });
    } catch (err: any) {
      console.error('Gemini chat error:', err);
      res.status(502).json({
        error: err?.message || 'Unable to reach Gemini AI right now. Please try again.',
      });
    }
  });

  // 2. AI Smart Daily Planner (Structured JSON)
  app.post('/api/ai/planner', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }
    const { inputs, aqiData, profile } = req.body || {};
    if (!inputs || typeof inputs !== 'object') {
      res.status(400).json({ error: 'Schedule preferences are required.' });
      return;
    }

    const contextBlock = formatAqiContextForPrompt(aqiData, profile);
    const prompt = `Build a personalized, practical daily routine schedule (6 to 8 chronological time slots) for today based STRICTLY on the hourly AQI forecast and user schedule below.

CRITICAL RULES:
- Do NOT assume a fixed hour (such as early morning) is always safe—check the actual hourly forecast values! During winter smog, early morning (6-9 AM) often has worse thermal inversion than mid-afternoon (1-4 PM).
- Cite the actual forecasted AQI/PM2.5 window from the context in each slot's reasoning.
- Provide a concrete indoor or lower-exposure alternative for every slot.
- Never invent readings not present in the context.

USER SCHEDULE INPUTS:
- Wake-up time: ${String(inputs.wakeUpTime || '07:00')}
- Work/College schedule: ${String(inputs.workSchedule || '09:00 to 17:30')}
- Exercise preference: ${String(inputs.exercisePreference || 'Jogging or yoga')}
- Target outdoor activity duration: ${Number(inputs.outdoorMinutes ?? 45)} minutes
- Travel preference: ${String(inputs.travelPreference || 'Metro / Public transit')}
- Additional routine notes: ${String(inputs.routineNotes || 'None')}

ENVIRONMENTAL CONTEXT:
${contextBlock}`;

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are BreatheWise AI Daily Planner. Return strictly valid JSON matching the schema, grounded only in the provided hourly air quality and weather context.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: '2-3 sentence overview explaining today’s pollution curve and scheduling strategy.',
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    time: { type: Type.STRING, description: 'Formatted time like 07:00 AM' },
                    activity: { type: Type.STRING, description: 'Recommended primary activity' },
                    reasoning: {
                      type: Type.STRING,
                      description: 'Why this activity fits this hour based on available AQI/weather data',
                    },
                    alternative: {
                      type: Type.STRING,
                      description: 'Backup indoor or lower-exposure option if conditions worsen',
                    },
                    exposureConsideration: {
                      type: Type.STRING,
                      description: 'Practical protection step (mask fit, route choice, ventilation)',
                    },
                    aqiWindow: {
                      type: Type.STRING,
                      description: 'Short label of the relevant AQI/PM2.5 condition for this hour',
                    },
                  },
                  required: [
                    'time',
                    'activity',
                    'reasoning',
                    'alternative',
                    'exposureConsideration',
                    'aqiWindow',
                  ],
                },
              },
            },
            required: ['summary', 'items'],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      const items = Array.isArray(parsed.items)
        ? parsed.items.map((item: any, idx: number) => ({
            id: `slot-${Date.now()}-${idx}`,
            time: String(item.time || ''),
            activity: String(item.activity || ''),
            reasoning: String(item.reasoning || ''),
            alternative: String(item.alternative || ''),
            exposureConsideration: String(item.exposureConsideration || ''),
            aqiWindow: String(item.aqiWindow || ''),
            completed: false,
          }))
        : [];

      res.json({
        summary: String(parsed.summary || ''),
        items,
      });
    } catch (err: any) {
      console.error('Gemini planner error:', err);
      res.status(502).json({
        error: err?.message || 'Unable to generate daily plan right now. Please try again.',
      });
    }
  });

  // 3. Personalized Indoor Air Quality Hacks (Structured JSON)
  app.post('/api/ai/indoor-hacks', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    const { budgetTier, householdConditions, aqiData, profile } = req.body || {};
    const tierLabels: Record<string, string> = {
      free: 'Free solutions (₹0)',
      under_500: 'Under ₹500',
      '500_2000': '₹500–₹2,000',
      above_2000: 'Above ₹2,000',
    };

    const contextBlock = formatAqiContextForPrompt(aqiData, profile);
    const prompt = `Generate 5 practical, science-backed indoor air quality recommendations for the selected budget tier: ${tierLabels[budgetTier] || 'Free solutions'}.

HOUSEHOLD CONDITIONS:
- Cooking setup: ${String(householdConditions?.cookingType || 'Gas stove with exhaust fan')}
- Window sealing / dust exposure: ${String(householdConditions?.dustLevel || 'Moderate urban road dust')}
- Room / home type: ${String(householdConditions?.homeType || '2-bedroom apartment')}
- Additional notes: ${String(householdConditions?.notes || 'None')}

MANDATORY RULES:
- Base ventilation advice on the ACTUAL outdoor AQI in the context below (do not advise throwing windows wide open if outdoor AQI is Poor/Unhealthy).
- Clearly state BOTH expectedBenefit AND limitations for every recommendation.
- NEVER claim that houseplants alone can effectively remove indoor air pollution or PM2.5.
- Stay strictly within the selected INR budget tier.

ENVIRONMENTAL CONTEXT:
${contextBlock}`;

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are BreatheWise AI Indoor Air Quality Specialist. Return strictly valid JSON with honest scientific benefits and limitations.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              ventilationVerdict: {
                type: Type.STRING,
                description: 'Direct 1-2 sentence guidance on whether to ventilate now based on live outdoor AQI.',
              },
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    estimatedCostInr: { type: Type.STRING },
                    actionSteps: { type: Type.STRING },
                    expectedBenefit: { type: Type.STRING },
                    limitations: { type: Type.STRING },
                    ventilationRelevance: { type: Type.STRING },
                  },
                  required: [
                    'title',
                    'estimatedCostInr',
                    'actionSteps',
                    'expectedBenefit',
                    'limitations',
                    'ventilationRelevance',
                  ],
                },
              },
            },
            required: ['ventilationVerdict', 'suggestions'],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json({
        ventilationVerdict: String(parsed.ventilationVerdict || ''),
        suggestions: Array.isArray(parsed.suggestions)
          ? parsed.suggestions.map((s: any) => ({
              ...s,
              budgetTier: budgetTier || 'free',
            }))
          : [],
      });
    } catch (err: any) {
      console.error('Gemini indoor hacks error:', err);
      res.status(502).json({ error: err?.message || 'Could not generate indoor recommendations.' });
    }
  });

  // 4. Overview Daily Advice Briefing
  app.post('/api/ai/daily-advice', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'Gemini API key is not configured.' });
      return;
    }

    const { aqiData, profile } = req.body || {};
    const contextBlock = formatAqiContextForPrompt(aqiData, profile);

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Generate a concise daily air quality briefing and 3 prioritized actions for today using ONLY the data below.\n\n${contextBlock}`,
        config: {
          systemInstruction:
            'You are BreatheWise AI. Output concise, evidence-grounded daily air quality guidance in valid JSON. Never fabricate measurements or health claims.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              summary: { type: Type.STRING },
              bestOutdoorWindow: { type: Type.STRING },
              topActions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    why: { type: Type.STRING },
                  },
                  required: ['title', 'why'],
                },
              },
              dataNote: { type: Type.STRING },
            },
            required: ['headline', 'summary', 'bestOutdoorWindow', 'topActions', 'dataNote'],
          },
        },
      });

      res.json(JSON.parse((response.text || '{}').trim()));
    } catch (err: any) {
      console.error('Gemini daily advice error:', err);
      res.status(502).json({ error: err?.message || 'Unable to generate daily advice.' });
    }
  });

  // 5. AI Pollution Impact Explainer
  app.post('/api/ai/impact', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'Gemini API key is not configured.' });
      return;
    }

    const { metrics, aqiData } = req.body || {};
    const prompt = `Explain clearly in plain language how the user's selected daily habits reduce urban emissions and local air pollution exposure.

TRANSPARENT CALCULATED METRICS PROVIDED (DO NOT INVENT EXTRA STATISTICS):
- Commute shift: ${metrics?.fromMode || 'Solo Petrol Car'} to ${metrics?.toMode || 'Electric Metro'} (${metrics?.dailyKm ?? 15} km/day, 5 days/week)
- Estimated annual commute CO2 reduction: ${metrics?.annualCommuteCo2Kg ?? 0} kg CO2e
- Daily idling avoided: ${metrics?.idlingMinutes ?? 10} min/day -> ~${metrics?.annualIdlingCo2Kg ?? 0} kg CO2e/year
- Daily electricity saved: ${metrics?.kwhSavedPerDay ?? 2} kWh/day -> ~${metrics?.annualEnergyCo2Kg ?? 0} kg CO2e/year
- Total transparent annual estimate: ${metrics?.totalAnnualCo2Kg ?? 0} kg CO2e/year
- Current local AQI: ${aqiData?.current?.usAqi ?? 'N/A'} (PM2.5: ${aqiData?.current?.pm25 ?? 'N/A'} ug/m3)

Explain:
1. Why shifting commute mode and cutting engine idling directly reduces ground-level NO2 and particulate exposure along urban streets.
2. How household energy efficiency reduces regional power-generation emissions.
3. How community reporting (garbage burning, construction dust) helps address hyper-local pollution hotspots.
4. Note clearly that active transport (walking/cycling) should be paired with AQI checks on high-smog days.
Keep it concise (under 220 words), honest, and practical.`;

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are BreatheWise AI Environmental Impact Educator. Use only the provided calculated numbers and established atmospheric science without exaggerating claims.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      res.json({ explanation: response.text || '' });
    } catch (err: any) {
      console.error('Gemini impact explainer error:', err);
      res.status(502).json({ error: err?.message || 'Unable to generate impact explanation.' });
    }
  });

  // Frontend serving (Vite dev middleware in dev, static dist in prod)
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BreatheWise AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
