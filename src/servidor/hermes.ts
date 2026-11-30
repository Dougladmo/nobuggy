import 'server-only';
import { z } from 'zod';
import { Conversa, Resposta } from '../compartilhado/formato';
import { INSTRUCOES_DO_SITE } from './harness';
import { assistenteLigado } from './ligado';

export type Turnos = z.infer<typeof Conversa>['turnos'];

export type Chamada = { ok: true; resposta: Resposta | null } | { ok: false; status: number };

export type Motor = (turnos: Turnos) => Promise<Chamada>;

const Completa = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })).min(1),
});

const ESPERA_MS = 50_000;

const objetoDe = (texto: string) => {
  const inicio = texto.indexOf('{');
  const fim = texto.lastIndexOf('}');
  return inicio >= 0 && fim > inicio ? texto.slice(inicio, fim + 1) : '';
};

const lerResposta = async (texto: string) => {
  const bruto: unknown = await new Response(objetoDe(texto)).json().catch(() => null);
  const lido = Resposta.safeParse(bruto);
  return lido.success ? lido.data : null;
};

const lerChamada = async (r: Response): Promise<Chamada> => {
  if (!r.ok) return { ok: false, status: r.status };
  const corpo = Completa.safeParse(await r.json().catch(() => null));
  if (!corpo.success) return { ok: false, status: 502 };
  return { ok: true, resposta: await lerResposta(corpo.data.choices[0]?.message.content ?? '') };
};

export const criarMotor = (ambiente: Record<string, string | undefined> = process.env, buscar: typeof fetch = fetch): Motor | null => {
  const url = ambiente.HERMES_URL;
  const chave = ambiente.HERMES_KEY;
  if (!assistenteLigado(ambiente) || !url || !chave) return null;
  return (turnos) =>
    buscar(new URL('/v1/chat/completions', url), {
      method: 'POST',
      headers: { authorization: `Bearer ${chave}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'nobuggy',
        stream: false,
        messages: [{ role: 'system', content: INSTRUCOES_DO_SITE }, ...turnos],
      }),
      signal: AbortSignal.timeout(ESPERA_MS),
    }).then(lerChamada, (): Chamada => ({ ok: false, status: 504 }));
};
