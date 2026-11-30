import { z } from 'zod';

const Estimativa = z.object({
  titulo: z.string(),
  min: z.number(),
  max: z.number(),
  prazo: z.string(),
  dificuldade: z.enum(['baixa', 'média', 'alta']),
  inclui: z.string(),
  pode_subir: z.string(),
});

const Rascunho = z.object({
  canal: z.enum(['email', 'whatsapp']),
  nome: z.string(),
  email: z.string(),
  assunto: z.string(),
  texto: z.string(),
});

export const Resposta = z.object({
  texto: z.string(),
  sugestoes: z.array(z.string()),
  estimativa: Estimativa.nullable(),
  rascunho: Rascunho.nullable(),
  midia: z.array(z.string()),
  fora_do_tema: z.boolean(),
});

export type Resposta = z.infer<typeof Resposta>;

const Turno = z.discriminatedUnion('role', [
  z.object({ role: z.literal('user'), content: z.string().trim().min(1).max(2000) }),
  z.object({ role: z.literal('assistant'), content: z.string().trim().min(1).max(8000) }),
]);

export const Conversa = z.object({
  turnos: z
    .array(Turno)
    .min(1)
    .max(20)
    .refine((t) => t.every((turno, i) => turno.role === (i % 2 === 0 ? 'user' : 'assistant')), 'ordem')
    .refine((t) => t.length % 2 === 1, 'ultimo'),
  sessao: z.uuid(),
  site: z.string().max(200).optional(),
});

export const PedidoDeHistorico = z.object({ sessao: z.uuid() });

export const Historico = z.object({ turnos: z.array(Turno) });

export type TurnoGuardado = z.infer<typeof Turno>;

export const PERGUNTAS_POR_CONVERSA = 25;
export const FORA_DO_TEMA_POR_CONVERSA = 3;
export const FORA_DO_TEMA_POR_DIA = 6;

export const Encerramento = z.object({ erro: z.enum(['fora-do-tema', 'conversa-longa']) });

export type Encerramento = z.infer<typeof Encerramento>['erro'];
