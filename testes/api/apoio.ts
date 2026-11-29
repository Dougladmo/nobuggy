let contador = 0;

export const novoIp = () => `10.0.0.${++contador}`;

export const pedido = (corpo: unknown, opcoes: { ip?: string; origem?: string | null; metodo?: string; tipo?: string } = {}) => {
  const cabecalhos = new Headers({ 'content-type': opcoes.tipo ?? 'application/json', 'x-real-ip': opcoes.ip ?? novoIp() });
  const origem = opcoes.origem === undefined ? 'http://localhost:5180' : opcoes.origem;
  if (origem) cabecalhos.set('origin', origem);
  const metodo = opcoes.metodo ?? 'POST';
  return new Request('http://localhost/api/teste', {
    method: metodo,
    headers: cabecalhos,
    body: metodo === 'POST' ? (typeof corpo === 'string' ? corpo : JSON.stringify(corpo)) : undefined,
  });
};
