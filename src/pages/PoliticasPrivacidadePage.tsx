import { EMPRESA } from '../empresa';
import Seo from '../components/Seo';
import { PAGINAS } from '../paginas';
import { abrirPreferencias } from '../consentimento/store';

const PoliticasPrivacidadePage = () => {
  return (
    <main className="w legal">
      <Seo pagina={PAGINAS.privacidade} />
      <span className="mono">Privacidade</span>
      <h1>Política de Privacidade</h1>
      <div className="legal-texto">
        <p>
          Esta política explica quais dados a <strong>NoBuggy</strong> coleta no site{' '}
          <a href="https://nobuggy.com.br/">nobuggy.com.br</a>, para que usa, com quem compartilha e como você controla tudo isso. Ela segue
          a Lei Geral de Proteção de Dados (Lei 13.709/2018).
        </p>

        <h2>1. Quem cuida dos seus dados</h2>
        <p>
          A NoBuggy, estúdio de IA, software e design, é a controladora dos dados tratados neste site. A razão social é{' '}
          {EMPRESA.razaoSocial}, CNPJ {EMPRESA.cnpj}, com sede na {EMPRESA.endereco}. Para qualquer assunto
          de privacidade, fale com a gente em <a href="mailto:contato@nobuggy.com.br">contato@nobuggy.com.br</a>.
        </p>

        <h2>2. O que coletamos</h2>
        <ul>
          <li>
            <strong>Formulário de contato:</strong> nome, e-mail, assunto e a mensagem que você escrever. Só recebemos esses dados se você
            enviar o formulário.
          </li>
          <li>
            <strong>Conversa com o assistente:</strong> o que você escrever no chat do site e as respostas dele. A conversa fica guardada
            com um código aleatório, para você voltar a ela depois pelo mesmo navegador ou pelo link da conversa. Quem tem o link consegue
            ver a conversa, então só compartilhe com quem você quiser. Se você pedir para enviar a mensagem montada pelo assistente, ela
            chega até nós como um contato comum.
          </li>
          <li>
            <strong>Controle de abuso:</strong> para limitar o número de mensagens e envios, guardamos uma versão embaralhada (hash) do
            seu endereço IP, que não permite voltar ao IP, por até um dia.
          </li>
          <li>
            <strong>Escolha de cookies:</strong> as categorias que você aceitou ou recusou e a data da escolha, guardadas no seu próprio
            navegador.
          </li>
          <li>
            <strong>Estatísticas de visita</strong>, só se você permitir: páginas vistas, origem da visita, país, tipo de aparelho e
            navegador, de forma agregada.
          </li>
          <li>
            <strong>Desempenho</strong>, só se você permitir: tempo de carregamento e métricas de velocidade das páginas.
          </li>
          <li>
            <strong>Registros técnicos:</strong> como todo site, os servidores que entregam as páginas registram dados como endereço IP e
            horário de acesso, para segurança e para manter o site no ar.
          </li>
        </ul>

        <h2>3. Para que usamos</h2>
        <ul>
          <li>Responder o seu contato e conversar sobre o seu projeto.</li>
          <li>Lembrar a sua escolha de cookies, para não perguntar de novo a cada visita.</li>
          <li>Entender quais conteúdos interessam e manter o site rápido, quando você permite estatísticas e desempenho.</li>
          <li>Proteger o site contra abuso e ataques.</li>
        </ul>
        <p>
          Não vendemos seus dados, não usamos o site para publicidade e não fazemos perfil de comportamento para anúncios.
        </p>

        <h2>4. Cookies e armazenamento no navegador</h2>
        <p>
          O site usa três categorias. Só a primeira é ligada sem pedir, porque sem ela o site não funciona direito. As outras duas começam
          desligadas e só são ativadas se você escolher.
        </p>
        <ul>
          <li>
            <strong>Necessários (sempre ativos):</strong> guardam a sua escolha de cookies e o código da sua conversa com o assistente no
            armazenamento local do navegador, e mantêm o formulário de contato funcionando.
          </li>
          <li>
            <strong>Estatísticas de visita (opcional):</strong> Vercel Analytics. Conta visitas de forma agregada e não usa cookies de
            rastreamento entre sites.
          </li>
          <li>
            <strong>Desempenho (opcional):</strong> Vercel Speed Insights. Mede a velocidade de carregamento das páginas no seu aparelho.
          </li>
        </ul>
        <p>
          Você pode mudar a sua escolha a qualquer momento em{' '}
          <button type="button" className="foot-link" onClick={abrirPreferencias}>
            Preferências de cookies
          </button>
          , também disponível no rodapé de todas as páginas. Se desligar uma categoria que estava ativa, a mudança vale por completo a partir
          da próxima página carregada.
        </p>

        <h2>5. Com quem compartilhamos</h2>
        <p>Usamos poucos fornecedores, cada um só com o que precisa para fazer a sua parte:</p>
        <ul>
          <li>
            <strong>Vercel:</strong> hospeda o site e, se você permitir, fornece as estatísticas de visita e de desempenho.
          </li>
          <li>
            <strong>Cloudflare:</strong> entrega as páginas com mais velocidade e protege o site contra ataques.
          </li>
          <li>
            <strong>Resend:</strong> leva a mensagem do formulário de contato até o nosso e-mail e manda a confirmação para quem escreveu.
          </li>
          <li>
            <strong>Anthropic:</strong> fornece a inteligência artificial do assistente. Recebe a conversa para gerar a resposta, sem o seu
            IP e sem dados que você não escreveu.
          </li>
          <li>
            <strong>Google Fonts:</strong> entrega as fontes do site. Ao carregar a página, o seu navegador pede as fontes ao Google, que
            recebe o seu endereço IP e dados técnicos do navegador. Não há cookie nessa entrega.
          </li>
          <li>
            <strong>jsDelivr:</strong> entrega os desenhos animados da seção de serviços. Também recebe o endereço IP e dados técnicos do
            navegador ao carregar a página, sem cookie.
          </li>
          <li>
            <strong>Upstash:</strong> guarda o contador temporário do controle de abuso, só com o IP embaralhado, e as conversas com o
            assistente pelo prazo abaixo.
          </li>
        </ul>
        <p>
          Alguns desses fornecedores processam dados fora do Brasil. Nesses casos, a transferência segue o que a LGPD permite e as
          garantias que cada fornecedor oferece. Também podemos compartilhar dados quando a lei ou uma autoridade exigir.
        </p>

        <h2>6. Por quanto tempo guardamos</h2>
        <ul>
          <li>Mensagens do formulário: pelo tempo da conversa e do projeto que vier dela, ou até você pedir a exclusão.</li>
          <li>
            Conversa com o assistente: até 30 dias depois da última mensagem, quando é apagada sozinha. Para apagar antes, peça pelo nosso
            e-mail com o link da conversa.
          </li>
          <li>Contador do controle de abuso: até um dia.</li>
          <li>Escolha de cookies: fica no seu navegador até você mudar a escolha ou limpar os dados do site.</li>
          <li>Estatísticas e desempenho: ficam agregadas na Vercel, pelo prazo de retenção do plano em uso.</li>
        </ul>

        <h2>7. Seus direitos</h2>
        <p>
          Pela LGPD, você pode pedir a qualquer momento: confirmação de que tratamos seus dados, acesso a eles, correção, anonimização ou
          exclusão, portabilidade, informação sobre com quem compartilhamos e a revogação do consentimento. Basta escrever para{' '}
          <a href="mailto:contato@nobuggy.com.br">contato@nobuggy.com.br</a>. Se achar que não resolvemos, você também pode procurar a
          Autoridade Nacional de Proteção de Dados (ANPD).
        </p>

        <h2>8. Segurança</h2>
        <p>
          O site só funciona com conexão criptografada (HTTPS) e usa cabeçalhos de segurança para reduzir riscos. Nenhuma proteção é
          perfeita, mas tratamos seus dados com o cuidado que gostaríamos que tivessem com os nossos.
        </p>

        <h2>9. Links externos</h2>
        <p>
          O site tem links para outros endereços, como o nosso Instagram. Lá valem as políticas de privacidade de cada serviço, que não
          controlamos.
        </p>

        <h2>10. Mudanças nesta política</h2>
        <p>
          Quando a forma de tratar dados mudar, atualizamos esta página e a data abaixo. Se a mudança envolver uma nova categoria de cookies,
          o aviso de cookies aparece de novo para você escolher.
        </p>
        <p>
          Última atualização: <strong>30 de novembro de 2026</strong>.
        </p>
      </div>
    </main>
  );
};

export default PoliticasPrivacidadePage;
