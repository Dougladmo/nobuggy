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
  sessao: z.uuid().optional(),
  site: z.string().max(200).optional(),
});

export const PedidoDeHistorico = z.object({ sessao: z.uuid() });

export const Historico = z.object({ turnos: z.array(Turno) });

export type TurnoGuardado = z.infer<typeof Turno>;
