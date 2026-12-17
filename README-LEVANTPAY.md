# Loja Kenner + LevantPay (PIX)

## Requisitos
- Node.js 18 ou superior
- Chave de API LevantPay

## Executar localmente
1. Abra esta pasta no VS Code.
2. No terminal, execute `npm install`.
3. Copie `.env.example` para `.env`.
4. Coloque sua chave em `LEVANTPAY_API_KEY`. Não compartilhe nem envie esse arquivo ao GitHub.
5. Execute `npm start`.
6. Acesse `http://localhost:3000`.

## Webhook
Configure na área da LevantPay a URL pública `https://SEU-DOMINIO/api/webhooks/levantpay`.
A validação foi implementada como HMAC-SHA256 hexadecimal do corpo bruto, usando `LEVANTPAY_WEBHOOK_SECRET` ou, se vazio, `LEVANTPAY_API_KEY`, conforme a instrução recebida. Confirme com o suporte da LevantPay se o header vem como hexadecimal puro ou `sha256=...` e se o segredo é a chave da API.

## Observações importantes
- O checkout implementado gera PIX para o único produto presente nesta cópia: Sandália Kenner Megah Slide Feel Off White, preço configurado em R$ 239,90. Confira preço, disponibilidade e tamanhos antes de publicar.
- O servidor recalcula o total usando o preço cadastrado nele; não confia no valor enviado pelo navegador.
- A cópia HTTrack não contém catálogo/estoque/entrega reais da loja original. Este exemplo não calcula frete nem registra endereço de entrega.
- O armazenamento de pedidos em `data/orders.json` é simples para desenvolvimento. Para produção, use banco de dados e HTTPS.
- Não foi possível testar cobranças reais sem uma chave válida e acesso ao ambiente da LevantPay.


## Alterações desta versão
- Removidos/ocultados os botões originais de compra e adicionar ao carrinho da cópia VTEX.
- A página mantém somente o botão **COMPRAR COM PIX** como caminho de compra.
- O seletor de tamanho original da página foi ocultado; a numeração deve ser escolhida exclusivamente no formulário do checkout PIX.
