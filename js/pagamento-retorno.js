// Página para onde o Mercado Pago devolve o cliente depois do pagamento.
//
// O endereço chega assim (exemplo):
//   pagamento-retorno.html?situacao=sucesso&payment_id=123&status=approved&external_reference=42
//
// REGRA DE OURO: nada no endereço confirma pagamento. Qualquer pessoa pode digitar
// "status=approved" na barra do navegador. Daqui só aproveitamos o NÚMERO DO PEDIDO
// (external_reference) e a situação "sucesso/pendente/falha" para escolher o texto;
// quem diz se o pedido foi pago é o NOSSO servidor (GET /api/pedidos/{id}/situacao),
// que só muda quando o webhook (Aula 6) confirmar com o Mercado Pago.

const areaRetorno = document.getElementById('retorno');
const parametros = new URLSearchParams(window.location.search);

// "situacao" é nossa (back_urls); o resto vem do Mercado Pago
const situacaoDoEndereco = parametros.get('situacao');            // sucesso | pendente | falha
const pedidoId = parametros.get('external_reference');            // número do NOSSO pedido
const pagamentoId = parametros.get('payment_id');                 // número do pagamento no Mercado Pago

const INTERVALO_CONFERENCIA_MS = 3000;   // pergunta ao servidor a cada 3 segundos
const MAXIMO_DE_CONFERENCIAS = 20;       // por até 1 minuto

// --- DESENHAR (sempre com textContent) ---
function desenhar({ tipo, titulo, texto, detalhe, botoes = [] }) {
    const icone = document.createElement('div');
    icone.className = 'retorno-icone retorno-' + tipo;
    icone.setAttribute('aria-hidden', 'true');
    icone.textContent = { sucesso: '✓', aguardando: '…', erro: '✕', neutro: 'i' }[tipo];

    const h1 = document.createElement('h1');
    h1.textContent = titulo;

    const p = document.createElement('p');
    p.className = 'retorno-texto';
    p.textContent = texto;

    const elementos = [icone, h1, p];

    if (detalhe) {
        const pequeno = document.createElement('p');
        pequeno.className = 'retorno-detalhe';
        pequeno.textContent = detalhe;
        elementos.push(pequeno);
    }

    if (botoes.length) {
        const acoes = document.createElement('div');
        acoes.className = 'retorno-acoes';
        botoes.forEach(b => acoes.append(b));
        elementos.push(acoes);
    }

    areaRetorno.replaceChildren(...elementos);
}

function link(texto, endereco, classe) {
    const a = document.createElement('a');
    a.className = 'btn-retorno ' + classe;
    a.href = endereco;
    a.textContent = texto;
    return a;
}

function botao(texto, classe, aoClicar) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-retorno ' + classe;
    b.textContent = texto;
    b.addEventListener('click', aoClicar);
    return b;
}

const voltarALoja = () => link('Continuar comprando', 'loja.html', 'btn-retorno-secundario');

// --- CONSULTAR O NOSSO SERVIDOR ---

/**
 * Pede ao servidor: "confira o pagamento X do pedido Y direto no Mercado Pago".
 * O servidor CONSULTA a API e só aplica se o pagamento for deste pedido; o payment_id
 * do endereço só diz onde olhar. Serve para pagamentos de teste (que não disparam
 * webhook) e para não deixar o cliente esperando se o webhook atrasar.
 */
async function pedirConferencia() {
    if (!/^\d{1,20}$/.test(pagamentoId || '')) return;
    try {
        await fetch(`${API_PEDIDOS}/${encodeURIComponent(pedidoId)}/conferir-pagamento?payment_id=${encodeURIComponent(pagamentoId)}`, {
            method: 'POST',
            credentials: 'include'
        });
    } catch (erro) {
        console.error('Não foi possível pedir a conferência do pagamento:', erro);
    }
}

async function consultarSituacao() {
    const resposta = await fetch(`${API_PEDIDOS}/${encodeURIComponent(pedidoId)}/situacao`, {
        credentials: 'include'
    });
    if (resposta.status === 401) return { naoLogado: true };
    if (!resposta.ok) return { naoEncontrado: true };
    return resposta.json();  
}

// --- O QUE MOSTRAR ---
function mostrarConfirmado() {
    desenhar({
        tipo: 'sucesso',
        titulo: 'Pagamento confirmado!',
        texto: `Seu pedido #${pedidoId} foi pago. Agora vamos separar e enviar.`,
        botoes: [voltarALoja()]
    });
}

function mostrarConfirmando(tentativa) {
    desenhar({
        tipo: 'aguardando',
        titulo: situacaoDoEndereco === 'pendente' ? 'Pagamento pendente' : 'Estamos confirmando seu pagamento',
        texto: situacaoDoEndereco === 'pendente'
            ? 'Se você escolheu PIX ou boleto, conclua o pagamento. Assim que o Mercado Pago confirmar, seu pedido segue.'
            : 'O Mercado Pago está nos avisando. Isso costuma levar poucos segundos.',
        detalhe: `Pedido #${pedidoId}` + (tentativa ? ' · conferindo...' : '')
    });
}

function mostrarAindaConfirmando() {
    desenhar({
        tipo: 'aguardando',
        titulo: 'Ainda estamos confirmando',
        texto: 'Pode levar alguns minutos. Você NÃO precisa pagar de novo: assim que o pagamento for confirmado, seu pedido segue normalmente.',
        detalhe: `Pedido #${pedidoId}`,
        botoes: [botao('Conferir de novo', 'btn-retorno-principal', () => acompanhar()), voltarALoja()]
    });
}

function mostrarFalha() {
    const mensagem = document.createElement('p');
    mensagem.className = 'retorno-detalhe';

    const tentarDeNovo = botao('Tentar pagar novamente', 'btn-retorno-principal', async () => {
        tentarDeNovo.disabled = true;
        tentarDeNovo.textContent = 'Abrindo o pagamento...';
        const erro = await pagarPedidoNovamente(pedidoId);  
        if (erro) {
            tentarDeNovo.disabled = false;
            tentarDeNovo.textContent = 'Tentar pagar novamente';
            mensagem.textContent = erro;
        }
    });

    desenhar({
        tipo: 'erro',
        titulo: 'O pagamento não foi concluído',
        texto: 'Nenhuma cobrança foi feita. Seu pedido continua guardado: você pode tentar de novo, com outra forma de pagamento se quiser.',
        detalhe: `Pedido #${pedidoId}`,
        botoes: [tentarDeNovo, voltarALoja()]
    });
    areaRetorno.append(mensagem);
}

function mostrarCancelado() {
    desenhar({
        tipo: 'neutro',
        titulo: 'Pedido cancelado',
        texto: `O pedido #${pedidoId} foi cancelado. Se isso for um engano, fale com a loja.`,
        botoes: [voltarALoja()]
    });
}

function mostrarSemInformacao() {
    desenhar({
        tipo: 'neutro',
        titulo: 'Não encontramos este pagamento',
        texto: 'As informações do pagamento não chegaram ou não são de um pedido seu.',
        botoes: [voltarALoja()]
    });
}

function mostrarFacaLogin() {
    desenhar({
        tipo: 'neutro',
        titulo: 'Entre na sua conta',
        texto: 'Para ver a situação do seu pedido, entre na conta que você usou na compra.',
        botoes: [link('Entrar', 'perfil.html', 'btn-retorno-principal'), voltarALoja()]
    });
}

// --- ACOMPANHAR ---
// Pergunta ao servidor algumas vezes, porque o aviso do Mercado Pago (webhook)
// pode chegar alguns segundos DEPOIS de o cliente voltar para a loja.
async function acompanhar() {
    await pedirConferencia();

    for (let tentativa = 0; tentativa < MAXIMO_DE_CONFERENCIAS; tentativa++) {
        let dados;
        try {
            dados = await consultarSituacao();
        } catch (erro) {
            console.error('Erro ao consultar a situação do pedido:', erro);
            mostrarAindaConfirmando();
            return;
        }

        if (dados.naoLogado) return mostrarFacaLogin();
        if (dados.naoEncontrado) return mostrarSemInformacao();

        // O SERVIDOR manda: se ele diz que está pago, está pago — seja qual for o endereço
        if (dados.statusPagamento === 'PAGO') return mostrarConfirmado();
        if (dados.statusPagamento === 'CANCELADO') return mostrarCancelado();

        // Aguardando: o texto depende de por onde o cliente voltou
        if (situacaoDoEndereco === 'falha') return mostrarFalha();

        mostrarConfirmando(tentativa > 0);
        await new Promise(r => setTimeout(r, INTERVALO_CONFERENCIA_MS));
    }
    mostrarAindaConfirmando();
}

// --- INÍCIO ---
if (!numeroDePedidoValido(pedidoId) || !['sucesso', 'pendente', 'falha'].includes(situacaoDoEndereco)) {
    mostrarSemInformacao();
} else {
    acompanhar();
}
