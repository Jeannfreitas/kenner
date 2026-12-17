
(() => {
  const PRICE = 1099; // R$ 10,99
  const money = cents => (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  const sizes = ['34/35','36','37','38','39','40','41','42','43','44/45'];

  // Mantém o preço mostrado na página em R$ 10,99. Os priceTokens antigos
  // do espelho VTEX são assinados e não devem ser alterados manualmente.
  function fixVisibleProductPrice() {
    document.querySelectorAll('.skuBestPrice, .skuPrice').forEach(el => {
      if (el.textContent.trim() !== money(PRICE)) el.textContent = money(PRICE);
    });
    document.querySelectorAll('.valor-dividido, .skuBestInstallmentNumber, .skuBestInstallmentValue').forEach(el => {
      const parent = el.closest('.valor-dividido') || el;
      parent.style.setProperty('display', 'none', 'important');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixVisibleProductPrice, { once: true });
  } else {
    fixVisibleProductPrice();
  }
  const priceObserver = new MutationObserver(fixVisibleProductPrice);
  priceObserver.observe(document.documentElement, { childList: true, subtree: true, characterData: true });


  const button = document.createElement('button');
  button.id = 'levantpay-buy';
  button.type = 'button';
  button.textContent = 'COMPRAR COM PIX';

  const target = document.querySelector('.kenner__product--resume--price')
    || document.querySelector('.kenner__product--sidebar');

  if (target) target.appendChild(button);
  else document.body.appendChild(button);

  const overlay = document.createElement('div');
  overlay.id = 'lp-overlay';

  overlay.innerHTML = `
    <section id="lp-modal" role="dialog" aria-modal="true" aria-labelledby="lp-title">
      <button id="lp-close" aria-label="Fechar">×</button>
      <h2 id="lp-title">Finalizar pedido</h2>
      <p>Sandália Kenner Megah Slide Feel Off White</p>
      <p id="lp-total">R$ 10,99</p>

      <form id="lp-form">
        <div id="lp-row">
          <label>Tamanho
            <select name="size" required>
              ${sizes.map(x => `<option value="${x}">${x}</option>`).join('')}
            </select>
          </label>

          <label>Quantidade
            <input name="quantity" type="number" min="1" max="5" value="1" required>
          </label>
        </div>

        <label>Nome completo
          <input name="name" autocomplete="name" required minlength="2" placeholder="Seu nome">
        </label>

        <label>E-mail
          <input name="email" type="email" autocomplete="email" required placeholder="voce@email.com">
        </label>

        <label>CPF ou CNPJ
          <input name="document" inputmode="numeric" autocomplete="off" required maxlength="18" placeholder="Somente números ou com pontuação">
        </label>

        <p id="lp-error" aria-live="polite"></p>
        <button id="lp-submit" type="submit">GERAR PIX</button>
      </form>

      <div id="lp-payment">
        <h3>Pagamento via PIX</h3>
        <p>Escaneie o QR Code ou copie o código abaixo.</p>
        <img id="lp-qr" alt="QR Code PIX" hidden>
        <textarea id="lp-code" readonly></textarea>
        <button id="lp-copy" type="button">COPIAR CÓDIGO PIX</button>
        <p id="lp-status" aria-live="polite">Aguardando pagamento...</p>
      </div>
    </section>
  `;

  document.body.appendChild(overlay);

  const $ = selector => overlay.querySelector(selector);
  let pollTimer = null;

  function close() {
    overlay.classList.remove('lp-open');
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = null;
  }

  button.addEventListener('click', () => {
    $('#lp-total').textContent = money(PRICE);
    overlay.classList.add('lp-open');
  });

  $('#lp-close').addEventListener('click', close);

  overlay.addEventListener('click', e => {
    if (e.target === overlay) close();
  });

  $('#lp-form [name="quantity"]').addEventListener('input', e => {
    const q = Math.max(1, Math.min(5, Number(e.target.value) || 1));
    $('#lp-total').textContent = money(PRICE * q);
  });

  $('#lp-form').addEventListener('submit', async e => {
    e.preventDefault();

    const form = new FormData(e.currentTarget);
    const submit = $('#lp-submit');

    $('#lp-error').textContent = '';
    submit.disabled = true;
    submit.textContent = 'GERANDO PIX...';

    try {
      const response = await fetch('/api/charges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(form.entries()))
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Não foi possível gerar o PIX.');
      }

      $('#lp-form').style.display = 'none';
      $('#lp-payment').style.display = 'block';
      $('#lp-code').value = data.pix_code;

      if (data.qr_image) {
        $('#lp-qr').src = data.qr_image;
        $('#lp-qr').hidden = false;
      }

      $('#lp-status').textContent = 'Aguardando confirmação do pagamento...';

      pollTimer = setInterval(async () => {
        try {
          const r = await fetch(`/api/charges/${encodeURIComponent(data.id)}`);
          const status = await r.json();

          if (r.ok && status.status === 'paid') {
            clearInterval(pollTimer);
            pollTimer = null;
            $('#lp-status').textContent = 'Pagamento confirmado! Seu pedido foi pago.';
          }
        } catch (_) {
          // A próxima consulta tentará novamente.
        }
      }, 5000);

    } catch (error) {
      $('#lp-error').textContent = error.message;
    } finally {
      submit.disabled = false;
      submit.textContent = 'GERAR PIX';
    }
  });

  $('#lp-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('#lp-code').value);
      $('#lp-copy').textContent = 'COPIADO!';
    } catch {
      $('#lp-code').select();
      document.execCommand('copy');
      $('#lp-copy').textContent = 'COPIADO!';
    }
  });
})();
