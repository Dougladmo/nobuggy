import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { paginasEstaticas } from './paginas-estaticas';
import type { IncomingMessage, ServerResponse } from 'node:http';

const ROTAS = new Set(['/api/assistente', '/api/contato', '/api/conversa']);

const lerCorpo = async (req: IncomingMessage) => {
  const partes: Buffer[] = [];
  for await (const parte of req) partes.push(Buffer.from(parte));
  return Buffer.concat(partes);
};

const atenderLocal = async (server: ViteDevServer, req: IncomingMessage, res: ServerResponse) => {
  const caminho = (req.url ?? '').split('?')[0];
  const modulo = await server.ssrLoadModule(`${caminho}.ts`);
  const cabecalhos = new Headers();
  Object.entries(req.headers).forEach(([nome, valor]) => {
    if (typeof valor === 'string') cabecalhos.set(nome, valor);
  });
  cabecalhos.set('x-real-ip', req.socket.remoteAddress ?? 'local');
  const corpo = req.method === 'POST' ? await lerCorpo(req) : undefined;
  const pedido = new Request(`http://localhost${req.url}`, { method: req.method, headers: cabecalhos, body: corpo });
  const resposta: Response = await modulo.atender(pedido);
  res.statusCode = resposta.status;
  resposta.headers.forEach((valor, nome) => res.setHeader(nome, valor));
  res.end(await resposta.text());
};

const apiLocal = (): Plugin => ({
  name: 'api-local',
  configureServer(server) {
    Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ''));
    server.middlewares.use((req, res, seguir) => {
      if (!ROTAS.has((req.url ?? '').split('?')[0])) return seguir();
      atenderLocal(server, req, res).catch(seguir);
    });
  },
});

export default defineConfig({ plugins: [react(), apiLocal(), paginasEstaticas()] });
