import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const raiz = (caminho: string) => fileURLToPath(new URL(caminho, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      'server-only': raiz('./testes/vazio.ts'),
      '@/': `${raiz('./')}`,
    },
  },
});
