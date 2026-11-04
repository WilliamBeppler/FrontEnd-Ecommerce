// Funções de pagamento usadas pelo checkout e pela página de volta do Mercado Pago.
// Ficam num arquivo só para a regra do "link confiável" não existir em duas cópias.

const API_PEDIDOS = 'http://localhost:8080/api/pedidos';

/**
 * Só aceita endereços HTTPS do próprio Mercado Pago.
 * Se a resposta da API viesse adulterada com outro endereço, o cliente
 * não seria mandado para um site falso de pagamento.
 */
function linkDoMercadoPago(link) {
    try {
        const url = new URL(link);
        const dominioOk = url.hostname === 'mercadopago.com.br' || url.hostname.endsWith('.mercadopago.com.br')
            || url.hostname === 'mercadopago.com' || url.hostname.endsWith('.mercadopago.com');
        return url.protocol === 'https:' && dominioOk;
    } catch (erro) {
        return false;
    }
}

/** Número de pedido válido: só dígitos (o que vem no endereço pode ter sido digitado por qualquer um). */
function numeroDePedidoValido(texto) {
    return /^\d{1,9}$/.test(texto || '');
}

/**
 * Pede ao servidor um NOVO link de pagamento para um pedido que ainda aguarda pagamento
 * e manda o cliente para lá. O servidor confere que o pedido é deste cliente.
 * Devolve uma mensagem de erro (texto) se não der certo.
 */
async function pagarPedidoNovamente(pedidoId) {
    try {
        const resposta = await fetch(`${API_PEDIDOS}/${encodeURIComponent(pedidoId)}/pagamento`, {
            method: 'POST',
            credentials: 'include'
        });

        if (resposta.status === 401) {
            irParaLogin();
            return 'Faça login para continuar.';
        }

        const dados = await resposta.json().catch(() => null);

        if (!resposta.ok) {
            // 400 (não aguarda mais pagamento), 404 (não é seu / não existe), 502 (Mercado Pago fora)
            return (dados && dados.erro) || 'Não foi possível abrir o pagamento agora.';
        }

        if (!dados || !linkDoMercadoPago(dados.linkPagamento)) {
            return 'Link de pagamento inválido.';
        }

        window.location.href = dados.linkPagamento;
        return null;
    } catch (erro) {
        console.error('Erro ao pedir novo link de pagamento:', erro);
        return 'Não foi possível falar com o servidor.';
    }
}
