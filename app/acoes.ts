'use server';

import { headers } from 'next/headers';
import { responder } from '@/src/servidor/assistente';
import { contatar } from '@/src/servidor/contato';
import { lerConversa } from '@/src/servidor/conversa';
import { ipDe } from '@/src/servidor/limite';

const ipDoPedido = async () => ipDe(await headers());

export const enviarContato = async (dados: unknown) => contatar(dados, await ipDoPedido());

export const perguntarAoAssistente = async (turnos: unknown, sessao: unknown) =>
  responder({ turnos, sessao }, await ipDoPedido());

export const carregarConversa = async (sessao: unknown) => lerConversa({ sessao }, await ipDoPedido());
