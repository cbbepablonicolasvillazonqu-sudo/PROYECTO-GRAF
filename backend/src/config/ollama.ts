import dotenv from 'dotenv';

dotenv.config();

export interface OllamaConfig {
  readonly baseUrl: string;
  readonly model: string;
  readonly temperature: number;
  readonly contextWindow: number;
  readonly keepAlive: string;
  readonly statusTimeoutMs: number;
}

/** Lee un número de una variable de entorno; si falta, está vacía o no es numérica, usa `fallback`. */
export const parseNumberSetting = (value: string | undefined, fallback: number): number => {
  if (value === undefined || !value.trim()) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const ollamaConfig: OllamaConfig = {
  baseUrl: (process.env.OLLAMA_URL || 'http://localhost:11434').replace(/\/+$/, ''),
  model: process.env.OLLAMA_MODEL || 'gemma3',
  temperature: parseNumberSetting(process.env.OLLAMA_TEMPERATURE, 0.3),
  contextWindow: parseNumberSetting(process.env.OLLAMA_NUM_CTX, 8192),
  keepAlive: process.env.OLLAMA_KEEP_ALIVE || '10m',
  statusTimeoutMs: 3000
};
