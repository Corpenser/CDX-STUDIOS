import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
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

interface AnalyzeRequestBody {
  question?: string;
  telemetry?: {
    totalParticles?: number;
    avgTempC?: number;
    maxTempC?: number;
    minTempC?: number;
    kineticEnergyJ?: number;
    reactionsPerSec?: number;
    totalReactions?: number;
    gravityX?: number;
    gravityY?: number;
    gravityWellsCount?: number;
    topElements?: Array<{ name: string; symbol?: string; count: number; state: string }>;
  };
}

app.post('/api/analyze', async (req, res) => {
  try {
    const body = (req.body ?? {}) as AnalyzeRequestBody;
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    if (!question) {
      res.status(400).json({ error: 'Please enter a chemistry or physics question to analyze.' });
      return;
    }

    const ai = getGeminiClient();
    const t = body.telemetry ?? {};
    const elementSummary = Array.isArray(t.topElements) && t.topElements.length > 0
      ? t.topElements.map((e) => `${e.name}${e.symbol ? ` (${e.symbol})` : ''}: ${e.count} cells [${e.state}]`).join(', ')
      : 'Empty chamber';

    const contextPrompt = [
      'Current Sandbox Experiment State:',
      `- Active particles: ${t.totalParticles ?? 0}`,
      `- Temperature: avg ${(t.avgTempC ?? 20).toFixed(1)}°C (min ${(t.minTempC ?? 20).toFixed(1)}°C, max ${(t.maxTempC ?? 20).toFixed(1)}°C)`,
      `- Kinetic energy: ${(t.kineticEnergyJ ?? 0).toFixed(2)} J`,
      `- Reaction activity: ${(t.reactionsPerSec ?? 0).toFixed(1)}/s (cumulative: ${t.totalReactions ?? 0})`,
      `- Gravity vector: (${(t.gravityX ?? 0).toFixed(2)}, ${(t.gravityY ?? 9.81).toFixed(2)}) m/s², localized gravity wells: ${t.gravityWellsCount ?? 0}`,
      `- Dominant materials: ${elementSummary}`,
      '',
      `User Experiment Question: ${question}`,
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-carbon',
      contents: contextPrompt,
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
        systemInstruction:
          'You are an expert experimental physicist and chemist analyzing a live 2D multi-phase particle, fluid dynamics, and gravitational sandbox. Provide rigorous, clear, concise scientific explanations of chemical reactions, phase transitions, fluid buoyancy, thermodynamics, or orbital/gravity dynamics relevant to the user question and live telemetry. Use clear headings and bullet points, keep explanations grounded in real physical chemistry and classical mechanics, and suggest 1-2 concrete experiments the user can run right now in the sandbox.',
      },
    });

    res.json({
      analysis: response.text ?? 'No analysis returned.',
      model: 'gemini-4-carbon',
      thinkingLevel: 'HIGH',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message === 'MISSING_API_KEY') {
      res.status(503).json({
        error:
          'Deep Lab Analysis requires a paid Gemini API key configured in Settings > Secrets. All physics, fluid, gravity, periodic table, and analytics features continue working locally.',
      });
      return;
    }
    const status =
      message.includes('403') || message.includes('PERMISSION_DENIED')
        ? 403
        : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
    res.status(status).json({
      error:
        status === 403 || status === 429
          ? 'This high-thinking analysis uses gemini-4-carbon, which requires a billing-enabled API key in Settings > Secrets.'
          : `Analysis request failed: ${message}`,
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', hasKey: Boolean(process.env.GEMINI_API_KEY) });
});

async function startServer() {
  const PORT = 3000;
  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Elementa server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
