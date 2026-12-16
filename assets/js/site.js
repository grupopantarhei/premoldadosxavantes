/* Lajes Xavantes — interações
   - WhatsApp com mensagem pronta (data-zap) + eventos para o GTM (data-cta)
   - simulador de vão, formulário → WhatsApp, topo, barra do celular, animações */
(() => {
  const ZAP = '5543999371046';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  window.dataLayer = window.dataLayer || [];
  const evento = (nome, dados = {}) => window.dataLayer.push({ event: nome, ...dados });
  const linkZap = (msg) => `https://wa.me/${ZAP}?text=${encodeURIComponent(msg)}`;
  const fmt = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: n % 1 ? 1 : 0 }) + ' m';

  /* ---------- links de WhatsApp ---------- */
  $$('[data-zap]').forEach((a) => {
    a.href = linkZap(a.dataset.zap);
    a.target = '_blank';
    a.rel = 'noopener';
  });

  /* ---------- eventos de clique (GA4/Meta via GTM) ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-cta]');
    if (!el) return;
    const tipo = el.href?.includes('wa.me') ? 'clique_whatsapp' : el.href?.startsWith('tel:') ? 'clique_telefone' : 'clique_cta';
    evento(tipo, { cta: el.dataset.cta });
  });

  /* ---------- topo e barra do celular ---------- */
  const topo = $('#topo');
  const barra = $('#barra-celular');
  // barra de progresso de leitura no topo da tela
  const progresso = document.createElement('div');
  progresso.className = 'progresso';
  progresso.setAttribute('aria-hidden', 'true');
  document.body.prepend(progresso);
  const aoRolar = () => {
    const y = window.scrollY;
    progresso.style.transform = `scaleX(${Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - innerHeight))})`;
    topo?.toggleAttribute('data-rolou', y > 40);
    barra?.toggleAttribute('data-visivel', y > window.innerHeight * 0.7 && !perto('#orcamento'));
  };
  const perto = (sel) => {
    const r = $(sel)?.getBoundingClientRect();
    return r && r.top < window.innerHeight && r.bottom > 0;
  };
  window.addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();

  /* ---------- aparecer ao rolar ---------- */
  const vistos = new IntersectionObserver((itens) => {
    itens.forEach((i) => {
      if (!i.isIntersecting) return;
      i.target.classList.add('visto');
      vistos.unobserve(i.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('.surge').forEach((el) => vistos.observe(el));

  /* ---------- números contando ---------- */
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const contar = new IntersectionObserver((itens) => {
    itens.forEach((i) => {
      if (!i.isIntersecting) return;
      contar.unobserve(i.target);
      const el = i.target, fim = +el.dataset.conta, ini = fim > 1000 ? fim - 30 : 0, t0 = performance.now();
      const passo = (t) => {
        const p = Math.min((t - t0) / 1400, 1), e = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(ini + (fim - ini) * e);
        if (p < 1) requestAnimationFrame(passo);
      };
      if (!calmo) requestAnimationFrame(passo);
    });
  }, { threshold: 0.6 });
  $$('[data-conta]').forEach((el) => contar.observe(el));

  /* ---------- vídeo da obra só carrega perto da tela ---------- */
  const vids = new IntersectionObserver((itens) => {
    itens.forEach((i) => {
      if (!i.isIntersecting) return;
      const v = i.target;
      $$('source[data-src]', v).forEach((s) => (s.src = s.dataset.src));
      v.load();
      if (!calmo) v.play().catch(() => {});
      vids.unobserve(v);
    });
  }, { rootMargin: '200px' });
  $$('[data-lazy-video]').forEach((v) => vids.observe(v));

  /* ---------- depoimentos em vídeo: toca ao clicar ---------- */
  $$('.depo-play').forEach((b) => b.addEventListener('click', () => {
    const v = document.createElement('video');
    Object.assign(v, { src: b.dataset.video, controls: true, autoplay: true, playsInline: true });
    b.replaceChildren(v);
    evento('play_depoimento', { video: b.dataset.video });
  }, { once: true }));

  /* ---------- simulador de vão ---------- */
  const faixa = $('#calc-vao');
  if (faixa) {
    const laje = $('#calc-laje'), arm = $('#calc-armadura'), cota = $('#calc-cota-texto'),
      valor = $('#calc-valor'), titulo = $('#calc-res-titulo'), texto = $('#calc-res-texto'),
      cta = $('#calc-cta'), campoVao = $('#f-vao');
    const X0 = 60, TOPO = 100, ALT = 20;
    let X1 = 540;
    const apoio = $('#calc-apoio-dir'), cotaFim = $('#calc-cota-fim'), cotaLinha = $('#calc-cota line');

    const indicar = (v) => {
      if (v <= 5.5) return { tipo: 'trelicada', nome: 'Laje treliçada', txt: 'Ótimo custo-benefício para esse vão. Ideal para casas, sobrados e garagens.' };
      if (v <= 6.5) return { tipo: 'limite', nome: 'Treliçada ou protendida', txt: 'Faixa de decisão: depende da carga e do uso. O engenheiro avalia o seu caso e indica a mais econômica.' };
      return { tipo: 'protendida', nome: 'Laje protendida', txt: 'Para esse vão, a protendida trabalha com mais segurança e menos pilares. É a escolha de prédios e galpões.' };
    };

    const desenhar = () => {
      const v = +faixa.value, ind = indicar(v);
      // o apoio da direita anda junto com o vão (escala do desenho)
      X1 = X0 + 480 * (0.3 + 0.7 * (v - 2) / 11);
      apoio.setAttribute('x', X1 - 16);
      cotaFim.setAttribute('x1', X1); cotaFim.setAttribute('x2', X1);
      cotaLinha.setAttribute('x2', X1);
      cota.setAttribute('x', (X0 + X1) / 2);
      // flecha exagerada de propósito quando a treliçada passa do ideal
      const flecha = ind.tipo === 'protendida' ? -4 : Math.max(0, (v - 4) * 5);
      const meio = (X0 + X1) / 2;
      laje.setAttribute('d', `M${X0 - 16} ${TOPO} Q${meio} ${TOPO + flecha * 2} ${X1 + 16} ${TOPO} L${X1 + 16} ${TOPO + ALT} Q${meio} ${TOPO + ALT + flecha * 2} ${X0 - 16} ${TOPO + ALT} Z`);
      laje.setAttribute('class', ind.tipo === 'protendida' ? 'fill-noite-500' : 'fill-prata');

      // armadura: treliça em zigue-zague ou cabos retos
      let d = '';
      if (ind.tipo === 'protendida') {
        arm.setAttribute('stroke', '#7dd3fc');
        for (const y of [TOPO + 13, TOPO + 17]) d += `M${X0 - 10} ${y} Q${meio} ${y - 10} ${X1 + 10} ${y}`;
      } else {
        arm.setAttribute('stroke', '#cbbd7f');
        const n = 16, passo = (X1 - X0) / n;
        const y = (x, base) => base + flecha * 2 * (1 - Math.pow((x - meio) / (meio - X0 + 16), 2));
        d = `M${X0} ${y(X0, TOPO + 4)}`;
        for (let i = 1; i <= n; i++) {
          const x = X0 + passo * i;
          d += ` L${x} ${y(x, i % 2 ? TOPO + 16 : TOPO + 4)}`;
        }
      }
      arm.innerHTML = `<path d="${d}"/>`;

      const t = fmt(v);
      cota.textContent = valor.textContent = t;
      titulo.textContent = ind.nome;
      texto.textContent = ind.txt;
      cta.href = linkZap(`Olá! Usei o simulador do site: o maior vão da minha obra é de ${t}. A indicação foi "${ind.nome}". Pode confirmar comigo?`);
      cta.target = '_blank';
    };
    // o vão só vai para a mensagem do formulário se a pessoa mexeu no simulador
    faixa.addEventListener('input', () => { desenhar(); if (campoVao) campoVao.value = fmt(+faixa.value); });
    faixa.addEventListener('change', () => evento('simulador_vao', { vao: +faixa.value }));
    desenhar();
  }

  /* ---------- formulário → WhatsApp ---------- */
  const form = $('#form-orcamento');
  if (form) {
    const obrig = ['nome', 'cidade', 'produto', 'tipo'];
    const preenchido = (n) => (form.elements[n].value || '').trim() !== '';
    const progresso = () => {
      const ok = obrig.filter(preenchido).length;
      $('#form-barra').style.width = (ok / obrig.length) * 100 + '%';
      $('#form-conta').textContent = `${ok}/${obrig.length}`;
    };
    const marcar = (n, erro) => {
      const el = n === 'tipo' ? $('#f-tipos') : form.elements[n];
      const box = el.closest('fieldset') || el.parentElement;
      el.classList?.toggle('erro', erro);
      box.querySelector('.erro-msg')?.classList.toggle('hidden', !erro);
    };
    form.addEventListener('input', (e) => {
      progresso();
      if (e.target.name && obrig.includes(e.target.name)) marcar(e.target.name, false);
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.elements.empresa.value) return; // robô
      const faltando = obrig.filter((n) => !preenchido(n));
      faltando.forEach((n) => marcar(n, true));
      if (faltando.length) {
        (faltando[0] === 'tipo' ? $('#f-tipos input') : form.elements[faltando[0]]).focus();
        return;
      }
      const f = Object.fromEntries(new FormData(form));
      const linhas = [
        `Olá! Meu nome é ${f.nome.trim()}. Quero um orçamento.`,
        `• Cidade da obra: ${f.cidade.trim()}`,
        `• Tipo de obra: ${f.tipo}`,
        `• Laje: ${f.produto}`,
        f.area && `• Área aproximada: ${f.area.trim()}`,
        f.vao && `• Maior vão (simulador): ${f.vao}`,
      ].filter(Boolean);
      evento('envio_formulario', { produto: f.produto, tipo: f.tipo });
      window.open(linkZap(linhas.join('\n')), '_blank', 'noopener');
    });
    progresso();
  }

  $$('[data-ano]').forEach((el) => (el.textContent = new Date().getFullYear()));
})();
