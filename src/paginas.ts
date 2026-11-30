export type Pagina = {
  caminho: string;
  titulo: string;
  descricao: string;
  indexar: boolean;
};

export const PAGINAS = {
  home: {
    caminho: '/',
    titulo: 'NoBuggy | Agentes de IA, sistemas web e apps sob medida',
    descricao:
      'Estúdio de IA, software e design. Criamos agentes de IA, sistemas web, apps e tours 3D de imóveis, da ideia à produção. Fale com a equipe.',
    indexar: true,
  },
  privacidade: {
    caminho: '/politica-privacidade',
    titulo: 'Política de privacidade · NoBuggy',
    descricao:
      'Como a NoBuggy coleta, usa e protege as informações de quem visita o site e fala com a equipe, e como funcionam os cookies.',
    indexar: true,
  },
  termos: {
    caminho: '/termos-uso',
    titulo: 'Termos de uso · NoBuggy',
    descricao: 'Regras de uso do site da NoBuggy e dos serviços digitais que a equipe oferece.',
    indexar: true,
  },
  assistente: {
    caminho: '/assistente',
    titulo: 'NoBuggy Assistant · NoBuggy',
    descricao: 'Converse com o assistente da NoBuggy sobre o seu projeto e saia com uma faixa de custo e prazo.',
    indexar: false,
  },
  erro: {
    caminho: '/404',
    titulo: 'Página não encontrada · NoBuggy',
    descricao: 'O endereço não existe ou mudou de lugar.',
    indexar: false,
  },
} satisfies Record<string, Pagina>;
