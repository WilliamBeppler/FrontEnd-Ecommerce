# Pedacinho do Céu — Loja (front-end)

A loja virtual da **Pedacinho do Céu Produtos Coloniais**: vitrine, carrinho, cadastro, login, checkout e pagamento com **Mercado Pago**.

> Projeto de estudo. Os pagamentos usam o ambiente **de teste** do Mercado Pago: nenhuma cobrança real é feita.

Este repositório é uma das três partes do sistema:

| Parte | Repositório | Endereço em desenvolvimento |
|---|---|---|
| **Loja (este)** | [FrontEnd-Ecommerce](https://github.com/WilliamBeppler/FrontEnd-Ecommerce) | `http://localhost:5500` |
| Back-end (API) | [BackEnd-Ecommerce](https://github.com/WilliamBeppler/BackEnd-Ecommerce) | `http://localhost:8080` |
| Painel de administração | [Painel-Admin-Ecommerce](https://github.com/WilliamBeppler/Painel-Admin-Ecommerce) | `http://localhost:5501` |

## Tecnologias

**HTML, CSS e JavaScript puros**, sem framework e sem etapa de build.

## Funcionalidades

- **Página inicial** com carrossel de fotos (setas, bolinhas, arrastar no celular).
- **Vitrine** carregada da API, só com produtos ativos.
- **Carrinho** com botão de quantidade (de 1 a 99), guardado no navegador.
- **Cadastro e login**, numa página própria e num pop-up do carrinho, alternando entre "Entrar" e "Criar conta".
- **Checkout:** o cliente informa o endereço e é levado ao **Mercado Pago** para pagar com PIX, cartão ou boleto. A loja não tem campos de cartão.
- **Página de volta do pagamento:** mostra "confirmando", "confirmado", "pendente" ou "não concluído", com a opção de **tentar pagar de novo** sem criar outro pedido.
- **Responsiva:** pensada para o celular.

## Segurança no front

- A sessão fica num **cookie HttpOnly** criado pela API: o JavaScript não consegue ler o token. Para saber se há alguém logado, a loja pergunta à API (`/api/usuarios/me`).
- Dados vindos do banco (nome de produto, por exemplo) são exibidos com `textContent`, **nunca `innerHTML`**: um nome com código não é executado.
- **A página de volta não confia no endereço.** Um `status=approved` digitado na barra não confirma nada; quem diz se o pedido foi pago é a API, depois de consultar o Mercado Pago.
- Antes de redirecionar para o pagamento, a loja confere que o link é **HTTPS do domínio do Mercado Pago**.
- O navegador nunca envia preço, total ou dono do pedido: só **o que** foi escolhido e **quantos**.

## Estrutura

```
├── index.html               página inicial (carrossel)
├── pages/
│   ├── loja.html            vitrine
│   ├── pagina-carrinho.html carrinho e pop-up de login
│   ├── perfil.html          minha conta (entrar, criar conta, sair, meus pedidos)
│   ├── checkout.html        endereço e ida para o pagamento
│   ├── pagamento-retorno.html  volta do Mercado Pago
│   └── historia.html, termos.html, privacidade.html
├── js/
│   ├── auth.js              sessão (cookie), login, cadastro, logout
│   ├── perfil.js            página Minha conta e Meus pedidos
│   ├── main.js              carrossel, menu, busca, vitrine
│   ├── carrinho.js          carrinho e quantidade
│   ├── checkout.js          resumo e criação do pedido
│   ├── pagamento.js         funções de pagamento compartilhadas
│   └── pagamento-retorno.js página de volta do pagamento
├── styles/                  CSS
└── imgs/                    imagens
```
