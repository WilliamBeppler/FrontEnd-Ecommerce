const formatoReal = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const formatoData = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

function formatarPreco(valor) {
    return formatoReal.format(Number(valor));
}


function formatarData(texto) {
    const data = new Date(texto);
    return Number.isNaN(data.getTime()) ? '' : formatoData.format(data);
}

/**
 * A situação do pedido em linguagem de cliente.
 * O banco tem dois status (pagamento e envio); o cliente vê um só.
 */
function situacaoDoPedido(pedido) {
    if (pedido.statusPagamento === 'CANCELADO') {
        return { texto: 'Cancelado', classe: 'situacao-cancelado' };
    }
    if (pedido.statusPagamento === 'AGUARDANDO') {
        return { texto: 'Aguardando pagamento', classe: 'situacao-aguardando' };
    }
    if (pedido.statusProcessamento === 'PROCESSADO') {
        return { texto: 'Enviado', classe: 'situacao-enviado' };
    }
    return { texto: 'Pagamento aprovado, preparando seu pedido', classe: 'situacao-preparando' };
}


function criar(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}

/** Um cartão da lista "Meus pedidos". Nome de produto e rastreio entram como texto puro. */
function cartaoDoPedido(pedido) {
    const cartao = criar('article', 'meu-pedido');

    const topo = criar('div', 'meu-pedido-topo');
    topo.appendChild(criar('h3', '', `Pedido #${pedido.id}`));
    const situacao = situacaoDoPedido(pedido);
    topo.appendChild(criar('span', `situacao ${situacao.classe}`, situacao.texto));
    cartao.appendChild(topo);

    cartao.appendChild(criar('p', 'meu-pedido-info',
        `${formatarData(pedido.data)} · Total: ${formatarPreco(pedido.total)}`));

    const itens = criar('ul', 'meu-pedido-itens');
    (pedido.itens || []).forEach(item => {
        itens.appendChild(criar('li', '', `${item.quantidade}× ${item.produto} (${formatarPreco(item.subtotal)})`));
    });
    cartao.appendChild(itens);

    if (pedido.codigoRastreio) {
        cartao.appendChild(criar('p', 'meu-pedido-rastreio', `Código de rastreio: ${pedido.codigoRastreio}`));
    }

    if (pedido.statusPagamento === 'AGUARDANDO') {
        const botao = criar('button', 'btn-submit meu-pedido-pagar', 'Pagar agora');
        botao.type = 'button';
        const erro = criar('p', 'meu-pedido-erro');
        erro.setAttribute('role', 'alert');

        botao.addEventListener('click', async () => {
            botao.disabled = true;
            botao.textContent = 'Abrindo pagamento...';
            erro.textContent = '';
            // O servidor confere de novo que o pedido é deste cliente e ainda aguarda pagamento
            const falha = await pagarPedidoNovamente(pedido.id);
            if (falha) {
                erro.textContent = falha;
                botao.disabled = false;
                botao.textContent = 'Pagar agora';
            }
        });

        cartao.appendChild(botao);
        cartao.appendChild(erro);
    }

    return cartao;
}

/** Busca os pedidos do cliente logado. O servidor descobre quem é pelo cookie. */
async function carregarMeusPedidos() {
    const secao = document.getElementById('meus-pedidos');
    const lista = document.getElementById('lista-meus-pedidos');
    const aviso = document.getElementById('meus-pedidos-aviso');
    secao.hidden = false;

    try {
        const resposta = await fetch(`${API_PEDIDOS}/meus`, { credentials: 'include' });
        if (!resposta.ok) throw new Error(`status ${resposta.status}`);
        const pedidos = await resposta.json();

        lista.replaceChildren();
        if (pedidos.length === 0) {
            aviso.textContent = 'Você ainda não fez nenhum pedido.';
            const link = criar('a', 'meus-pedidos-link', 'Conheça nossos produtos');
            link.href = 'loja.html';
            aviso.appendChild(document.createElement('br'));
            aviso.appendChild(link);
            return;
        }

        aviso.textContent = '';
        aviso.hidden = true;
        pedidos.forEach(pedido => lista.appendChild(cartaoDoPedido(pedido)));
    } catch (erro) {
        console.error('Não foi possível carregar os pedidos:', erro);
        aviso.textContent = 'Não foi possível carregar seus pedidos agora. Tente novamente mais tarde.';
    }
}

async function montarPerfil() {
    const carregando = document.getElementById('perfil-carregando');
    const visitante = document.getElementById('perfil-visitante');
    const logado = document.getElementById('perfil-logado');

    const usuario = await estaLogado();
    carregando.hidden = true;

    if (!usuario) {
        visitante.hidden = false;
        return;
    }

    // textContent: o nome foi digitado pela pessoa no cadastro, nunca vira HTML
    document.getElementById('perfil-nome').textContent = usuario.nome;
    document.getElementById('perfil-email').textContent = usuario.email;
    document.getElementById('btn-sair').addEventListener('click', fazerLogout);
    visitante.hidden = true;
    logado.hidden = false;
   
    document.querySelector('.login-cartao').classList.add('conta-aberta');

    carregarMeusPedidos();
}

montarPerfil();
