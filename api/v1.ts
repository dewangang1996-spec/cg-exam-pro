import { handleV1Request, type HttpMethod } from '../src/routes/v1Router.js';
import { InMemoryV1Store } from '../src/lib/referenceStore.js';
import { createCgDemoTestBundle } from '../src/lib/demoSeed.js';

const sharedStore = new InMemoryV1Store();
sharedStore.registerTest(createCgDemoTestBundle());

interface VercelLikeRequest {
  method?: string;
  url?: string;
  body?: unknown;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default function handler(req: VercelLikeRequest, res: VercelLikeResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(204).json({});
    return;
  }

  const rawMethod = (req.method ?? 'GET').toUpperCase();
  if (rawMethod !== 'GET' && rawMethod !== 'POST') {
    res.status(405).json({
      ok: false,
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: `Unsupported method: ${rawMethod}`,
      },
    });
    return;
  }

  const rawUrl = req.url ?? '/api/v1';
  const pathname = rawUrl.split('?')[0];

  const result = handleV1Request(
    {
      method: rawMethod as HttpMethod,
      path: pathname,
      body: req.body,
      nowMs: Date.now(),
    },
    sharedStore
  );

  res.status(result.status).json(result.payload);
}
