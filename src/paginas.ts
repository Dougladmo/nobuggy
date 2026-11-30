export type Pagina = {
  caminho: string;
  arquivo: string;
  titulo: string;
  descricao: string;
  indexar: boolean;
};

export const PAGINAS = {
  home: {
    caminho: '/',
    arquivo: 'index.html',
    titulo: 'NoBuggy · Estúdio de IA, software e design',
    descricao:
      'Agentes de IA, sistemas web, apps, cloud e imóveis em 3D. Estúdio de IA, software e design que leva o seu processo da ideia ao sistema em produção.',
    indexar: true,
  },
  privacidade: {
    caminho: '/politica-privacidade',
    arquivo: 'politica-privacidade.html',
    titulo: 'Política de privacidade · NoBuggy',
    descricao:
      'Como a NoBuggy coleta, usa e protege as informações de quem visita o site e fala com a equipe, e como funcionam os cookies.',
    indexar: true,
  },
  termos: {
    caminho: '/termos-uso',
    arquivo: 'termos-uso.html',
    titulo: 'Termos de uso · NoBuggy',
    descricao: 'Regras de uso do site da NoBuggy e dos serviços digitais que a equipe oferece.',
    indexar: true,
  },
  assistente: {
    caminho: '/assistente',
    arquivo: 'assistente.html',
    titulo: 'NoBuggy Assistant · NoBuggy',
    descricao: 'Converse com o assistente da NoBuggy sobre o seu projeto e saia com uma faixa de custo e prazo.',
    indexar: false,
  },
  erro: {
    caminho: '/404',
    arquivo: '404.html',
    titulo: 'Página não encontrada · NoBuggy',
    descricao: 'O endereço não existe ou mudou de lugar.',
    indexar: false,
  },
} satisfies Record<string, Pagina>;
