import { useSyncExternalStore } from 'react';

export type Escolha = { estatisticas: boolean; desempenho: boolean; data: string };
type Estado = { escolha: Escolha | null; painel: boolean };

const CHAVE = 'nb-consentimento-v1';

const lerSalvo = () => {
  try {
    return window.localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
};

const gravar = (valor: string) => {
  try {
    window.localStorage.setItem(CHAVE, valor);
  } catch {
    return;
  }
};

export const interpretar = (bruto: string | null): Escolha | null => {
  if (!bruto) return null;
  const campos = new URLSearchParams(bruto);
  const data = campos.get('data');
  if (!data) return null;
  return { estatisticas: campos.get('estatisticas') === '1', desempenho: campos.get('desempenho') === '1', data };
};

export const serializar = ({ estatisticas, desempenho, data }: Escolha) =>
  new URLSearchParams({ estatisticas: estatisticas ? '1' : '0', desempenho: desempenho ? '1' : '0', data }).toString();

let estado: Estado = { escolha: interpretar(lerSalvo()), painel: false };
const ouvintes = new Set<() => void>();

const mudar = (novo: Estado) => {
  estado = novo;
  ouvintes.forEach((avisar) => avisar());
};

const assinar = (avisar: () => void) => {
  ouvintes.add(avisar);
  return () => {
    ouvintes.delete(avisar);
  };
};

const estadoDoServidor: Estado = { escolha: { estatisticas: false, desempenho: false, data: '' }, painel: false };

export const useConsentimento = () => useSyncExternalStore(assinar, () => estado, () => estadoDoServidor);

export const decidir = (estatisticas: boolean, desempenho: boolean) => {
  const escolha = { estatisticas, desempenho, data: new Date().toISOString() };
  gravar(serializar(escolha));
  mudar({ escolha, painel: false });
};

export const abrirPreferencias = () => mudar({ ...estado, painel: true });
