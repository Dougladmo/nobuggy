import type { Veredito } from './limite.js';

type Ambiente = Record<string, string | undefined>;

const ORIGENS_FIXAS = ['https://nobuggy.com.br', 'https://www.nobuggy.com.br'];

export const responder = (status: number, corpo: object, cabecalhos: Record<string, string> = {}) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cabecalhos },
  });

export const origemPermitida = (origem: string | null, ambiente: Ambiente = process.env) => {
  if (!origem) return false;
  const daVercel = [ambiente.VERCEL_URL, ambiente.VERCEL_BRANCH_URL].filter(Boolean).map((host) => `https://${host}`);
  if ([...ORIGENS_FIXAS, ...daVercel].includes(origem)) return true;
  return ambiente.VERCEL_ENV !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origem);
};

const SEM_CORPO = Symbol('sem-corpo');

export type Leitura = { ok: true; dados: unknown } | { ok: false; resposta: Response };

export const lerPedido = async (request: Request, limiteBytes: number): Promise<Leitura> => {
  if (request.method !== 'POST') return { ok: false, resposta: responder(405, { erro: 'metodo' }, { allow: 'POST' }) };
  if (!origemPermitida(request.headers.get('origin'))) return { ok: false, resposta: responder(403, { erro: 'origem' }) };
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return { ok: false, resposta: responder(415, { erro: 'formato' }) };
  if (Number(request.headers.get('content-length') ?? 0) > limiteBytes)
    return { ok: false, resposta: responder(413, { erro: 'tamanho' }) };
  const texto = await request.text();
  if (new TextEncoder().encode(texto).length > limiteBytes) return { ok: false, resposta: responder(413, { erro: 'tamanho' }) };
  const dados: unknown = await new Response(texto).json().catch(() => SEM_CORPO);
  if (dados === SEM_CORPO) return { ok: false, resposta: responder(400, { erro: 'json' }) };
  return { ok: true, dados };
};

export const recusaDoLimite = (veredito: Veredito) => {
  if (veredito.tipo === 'livre') return null;
  if (veredito.tipo === 'sem-servico') return responder(503, { erro: 'indisponivel' });
  return responder(429, { erro: 'limite', espera: veredito.espera }, { 'retry-after': String(veredito.espera) });
};
