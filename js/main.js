// --- CARROSSEL DA HOME ---
function iniciarCarrossel() {
    const carrossel = document.getElementById('carrossel');
    const trilho = document.getElementById('trilho');
    if (!carrossel || !trilho) return; // página sem carrossel

    const fotos = trilho.querySelectorAll('img');
    const btnAnterior = document.getElementById('carrossel-anterior');
    const btnProximo = document.getElementById('carrossel-proximo');
    const areaPontos = document.getElementById('carrossel-pontos');

    let indiceAtual = 0;
    let autoplay = null;

    function fotosPorTela() {
        const passo = fotos[1] ? fotos[1].offsetLeft - fotos[0].offsetLeft : trilho.clientWidth;
        return Math.max(1, Math.round(trilho.clientWidth / passo));
    }

    function totalPosicoes() {
        return fotos.length - fotosPorTela() + 1;
    }

    function irPara(indice) {
        const total = totalPosicoes();
        indiceAtual = (indice + total) % total; // dá a volta nas duas pontas
        trilho.scrollTo({ left: fotos[indiceAtual].offsetLeft, behavior: 'smooth' });
        marcarPontoAtivo();
    }

    function criarPontos() {
        areaPontos.replaceChildren();
        for (let i = 0; i < totalPosicoes(); i++) {
            const ponto = document.createElement('button');
            ponto.className = 'carrossel-ponto';
            ponto.setAttribute('aria-label', `Ir para a foto ${i + 1}`);
            ponto.addEventListener('click', () => { irPara(i); reiniciarAutoplay(); });
            areaPontos.appendChild(ponto);
        }
        marcarPontoAtivo();
    }

    function marcarPontoAtivo() {
        areaPontos.querySelectorAll('.carrossel-ponto').forEach((ponto, i) => {
            ponto.classList.toggle('ativo', i === indiceAtual);
        });
    }

    function iniciarAutoplay() {
        pararAutoplay();
        autoplay = setInterval(() => irPara(indiceAtual + 1), 4000);
    }

    function pararAutoplay() {
        clearInterval(autoplay);
    }

    function reiniciarAutoplay() {
        iniciarAutoplay();
    }

    btnAnterior.addEventListener('click', () => { irPara(indiceAtual - 1); reiniciarAutoplay(); });
    btnProximo.addEventListener('click', () => { irPara(indiceAtual + 1); reiniciarAutoplay(); });

    let esperaScroll;
    trilho.addEventListener('scroll', () => {
        clearTimeout(esperaScroll);
        esperaScroll = setTimeout(() => {
            const passo = fotos[1] ? fotos[1].offsetLeft - fotos[0].offsetLeft : 1;
            indiceAtual = Math.min(Math.round(trilho.scrollLeft / passo), totalPosicoes() - 1);
            marcarPontoAtivo();
        }, 80);
    });

    carrossel.addEventListener('mouseenter', pararAutoplay);
    carrossel.addEventListener('mouseleave', iniciarAutoplay);
    trilho.addEventListener('touchstart', pararAutoplay, { passive: true });
    trilho.addEventListener('touchend', iniciarAutoplay);

    let esperaResize;
    window.addEventListener('resize', () => {
        clearTimeout(esperaResize);
        esperaResize = setTimeout(() => { criarPontos(); irPara(Math.min(indiceAtual, totalPosicoes() - 1)); }, 150);
    });

    criarPontos();
    iniciarAutoplay();
}

iniciarCarrossel();

const menuHamburguer = document.querySelector('.menu-hamburguer');
const navBar = document.querySelector('.container_nav-bar');

menuHamburguer.addEventListener('click', () => {
 navBar.classList.toggle('ativo');
 menuHamburguer.classList.toggle('ativo');
});

// ---------- BUSCA (lupa do topo) ----------
// Na página Produtos: filtra a vitrine enquanto a pessoa digita.
// Nas outras páginas: Enter leva para Produtos já com a busca (?busca=...).

function normalizarBusca(texto) {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

// Esconde os cartões que não combinam. Lê os cartões NA HORA: eles chegam do servidor
// depois que a página carrega, então não dá para guardar a lista antes.
function filtrarVitrine(termo) {
    const vitrine = document.querySelector('.container_loja');
    if (!vitrine) return;

    const busca = normalizarBusca(termo);
    let encontrados = 0;

    vitrine.querySelectorAll('.cartao-produto').forEach(cartao => {
        const combina = normalizarBusca(cartao.querySelector('h3').textContent).includes(busca);
        cartao.style.display = combina ? '' : 'none';
        if (combina) encontrados++;
    });

    let aviso = document.getElementById('busca-sem-resultado');
    if (!aviso) {
        aviso = document.createElement('p');
        aviso.id = 'busca-sem-resultado';
        aviso.className = 'busca-sem-resultado';
        vitrine.after(aviso);
    }
    
    aviso.textContent = busca && encontrados === 0 ? `Nenhum produto encontrado para "${termo.trim()}".` : '';
    aviso.hidden = aviso.textContent === '';
}

const iconePesquisa = document.getElementById('icone-pesquisa');
const caixaPesquisa = document.getElementById('caixa-pesquisa');
const inputPesquisa = document.getElementById('input-pesquisa');

function abrirBusca() {
    caixaPesquisa.classList.add('ativa');
    inputPesquisa.focus();
}

function fecharBusca() {
    caixaPesquisa.classList.remove('ativa');
}

// Chamada pelo carregarEstoque() depois que os produtos aparecem na tela
function aplicarBuscaDoEndereco() {
    const termo = new URLSearchParams(window.location.search).get('busca');
    if (!termo || !inputPesquisa) return;
    inputPesquisa.value = termo;
    caixaPesquisa.classList.add('ativa');
    filtrarVitrine(termo);
}

if (iconePesquisa && caixaPesquisa && inputPesquisa) {
    
    iconePesquisa.setAttribute('role', 'button');
    iconePesquisa.setAttribute('tabindex', '0');
    iconePesquisa.setAttribute('aria-label', 'Buscar produtos');

    const alternarBusca = () => caixaPesquisa.classList.contains('ativa') ? fecharBusca() : abrirBusca();
    iconePesquisa.addEventListener('click', alternarBusca);
    iconePesquisa.addEventListener('keydown', (evento) => {
        if (evento.key === 'Enter' || evento.key === ' ') {
            evento.preventDefault();
            alternarBusca();
        }
    });

    inputPesquisa.addEventListener('input', () => filtrarVitrine(inputPesquisa.value));

    inputPesquisa.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape') {
            // Esc limpa a busca e fecha
            inputPesquisa.value = '';
            filtrarVitrine('');
            fecharBusca();
            return;
        }
        if (evento.key !== 'Enter') return;

        const termo = inputPesquisa.value.trim();
        if (document.querySelector('.container_loja')) {
            filtrarVitrine(termo); 
        } else if (termo !== '') {
            // caminhoRaiz() vem do auth.js; encodeURIComponent protege acentos, espaços e símbolos
            window.location.href = `${caminhoRaiz()}pages/loja.html?busca=${encodeURIComponent(termo)}`;
        }
    });

    // Clicar fora da caixa fecha (o filtro continua aplicado)
    document.addEventListener('click', (evento) => {
        if (!caixaPesquisa.contains(evento.target) && evento.target !== iconePesquisa) {
            fecharBusca();
        }
    });
}

async function carregarEstoque() {
    // Só a página Produtos tem vitrine; nas outras não há o que desenhar nem por que chamar a API
    const vitrine = document.querySelector('.container_loja');
    if (!vitrine) return;

    // Rede e tela em blocos separados: um erro de desenho não pode
    let produtosDoBanco;
    try {
        const resposta = await fetch('http://localhost:8080/api/produtos', { credentials: 'include' });
        if (!resposta.ok) throw new Error(`a API respondeu ${resposta.status}`);
        produtosDoBanco = await resposta.json();
    } catch (erro) {
        console.error("❌ O Front-End não conseguiu falar com o Back-End:", erro);
        return;
    }

    vitrine.replaceChildren(...produtosDoBanco.map(criarCartaoProduto));
    aplicarBuscaDoEndereco(); // veio de outra página com ?busca=...
}

// Monta o cartão com createElement + textContent: o nome do produto (digitado no
// painel de admin) é sempre tratado como TEXTO.
function criarCartaoProduto(produto) {
    const precoFormatado = produto.preco.toFixed(2).replace('.', ',');
    const precoAntigo = (produto.preco * 1.30).toFixed(2).replace('.', ',');

    const cartao = document.createElement('div');
    cartao.className = 'cartao-produto';

    const imagem = document.createElement('img');
    imagem.src = produto.caminho_imagem;
    imagem.alt = produto.nome;

    const titulo = document.createElement('h3');
    titulo.textContent = produto.nome;

    const preco = document.createElement('div');
    preco.className = 'preco';
    const riscado = document.createElement('span');
    riscado.textContent = `R$ ${precoAntigo}`;
    preco.append(precoFormatado, riscado);

    // addEventListener em vez de onclick="...('nome')": um nome com aspas quebrava (ou injetava) o código
    const botao = document.createElement('button');
    botao.className = 'btn';
    botao.textContent = 'Adicionar ao Carrinho';
    botao.addEventListener('click', () => {
        adicionarAoCarrinho(produto.id, produto.nome, produto.preco, produto.caminho_imagem);
    });

    cartao.append(imagem, titulo, preco, botao);
    return cartao;
}

carregarEstoque();
