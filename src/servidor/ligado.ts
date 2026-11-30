import 'server-only';

type Ambiente = Record<string, string | undefined>;

export const assistenteLigado = (ambiente: Ambiente = process.env) => ambiente.ASSISTENTE === 'ligado';
