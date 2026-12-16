/* Link na bio: aberto/fechado, simulador de vão, vídeo da obra e "entregamos na sua cidade?".
   WhatsApp (data-zap) e eventos (data-cta) ficam com o site.js. */
(() => {
  const ZAP = '5543999371046';
  const $ = (s) => document.querySelector(s);
  const zap = (msg) => `https://wa.me/${ZAP}?text=${encodeURIComponent(msg)}`;
  const evento = (nome, dados) => (window.dataLayer = window.dataLayer || []).push({ event: nome, ...dados });

  /* ---------- aberto agora? (horário de Brasília; seg a sex, 7h30 às 17h30) ---------- */
  const status = $('#bio-status');
  const atualizar = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).map((x) => [x.type, x.value]));
    const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    const min = +p.hour * 60 + +p.minute, util = dia >= 1 && dia <= 5;
    const aberto = util && min >= 450 && min < 1050;
    let txt;
    if (aberto) txt = 'Aberto agora · até 17h30';
    else if (util && min < 450) txt = 'Fechado · abre hoje às 7h30';
    else if (dia >= 1 && dia <= 4) txt = 'Fechado · abre amanhã às 7h30';
    else txt = 'Fechado · abre segunda às 7h30';
    status.dataset.aberto = aberto;
    status.querySelector('[data-status-texto]').textContent = txt + (aberto ? '' : ' · WhatsApp 24h');
  };
  atualizar();
  setInterval(atualizar, 60000);

  /* ---------- simulador de vão (mesmas faixas da home) ---------- */
  const faixa = $('#b-vao');
  const indicar = (v) => v <= 5.5
    ? { tipo: 'trelicada', nome: 'Laje treliçada', txt: 'Ótimo custo-benefício para esse vão. Ideal para casas, sobrados e garagens.' }
    : v <= 6.5
      ? { tipo: 'limite', nome: 'Treliçada ou protendida', txt: 'Faixa de decisão: depende da carga e do uso. O engenheiro avalia o seu caso e indica a mais econômica.' }
      : { tipo: 'protendida', nome: 'Laje protendida', txt: 'Para esse vão, a protendida trabalha com mais segurança e menos pilares. É a escolha de prédios e galpões.' };
  const fmt = (n) => n.toLocaleString('pt-BR') + ' m';
  const desenhar = () => {
    const v = +faixa.value, ind = indicar(v), TOPO = 50, ALT = 12;
    // o vão cresce a partir do centro do desenho
    const larg = 260 * (0.32 + 0.68 * (v - 2) / 10), X0 = 160 - larg / 2, X1 = 160 + larg / 2, meio = 160;
    $('#b-apoio-esq').setAttribute('x', X0 - 11);
    $('#b-apoio-dir').setAttribute('x', X1 - 11);
    for (const [id, x] of [['#b-cota-ini', X0], ['#b-cota-fim', X1]]) { $(id).setAttribute('x1', x); $(id).setAttribute('x2', x); }
    $('#b-cota').setAttribute('x1', X0); $('#b-cota').setAttribute('x2', X1);
    const cota = $('#b-cota-txt'); cota.setAttribute('x', meio); cota.textContent = fmt(v);
    // a flecha (barriga) é exagerada de propósito quando a treliçada passa do ideal
    const f = ind.tipo === 'protendida' ? -3 : Math.max(0, (v - 4) * 4);
    const laje = $('#b-laje');
    laje.setAttribute('d', `M${X0 - 11} ${TOPO} Q${meio} ${TOPO + f * 2} ${X1 + 11} ${TOPO} L${X1 + 11} ${TOPO + ALT} Q${meio} ${TOPO + ALT + f * 2} ${X0 - 11} ${TOPO + ALT} Z`);
    laje.setAttribute('fill', ind.tipo === 'protendida' ? '#3d5a75' : '#d2d3d5');
    const arm = $('#b-arm');
    let d = '';
    if (ind.tipo === 'protendida') {
      arm.setAttribute('stroke', '#7dd3fc');
      for (const y of [TOPO + 8, TOPO + 10.5]) d += `M${X0 - 6} ${y} Q${meio} ${y - 6} ${X1 + 6} ${y}`;
    } else {
      arm.setAttribute('stroke', '#ad9f60');
      const n = 14, passo = (X1 - X0) / n;
      const y = (x, base) => base + f * 2 * (1 - Math.pow((x - meio) / (meio - X0 + 11), 2));
      d = `M${X0} ${y(X0, TOPO + 3)}`;
      for (let i = 1; i <= n; i++) { const x = X0 + passo * i; d += ` L${x} ${y(x, i % 2 ? TOPO + 10 : TOPO + 3)}`; }
    }
    arm.innerHTML = `<path d="${d}"/>`;
    $('#b-valor').textContent = fmt(v);
    $('#b-nome').textContent = ind.nome;
    $('#b-nome').style.color = ind.tipo === 'protendida' ? '#7dd3fc' : '';
    $('#b-txt').textContent = ind.txt;
    const b = $('#b-enviar');
    b.href = zap(`Olá! Vim pelo Instagram e usei o simulador: o maior vão da minha obra é de ${fmt(v)}. A indicação foi "${ind.nome}". Pode confirmar comigo?`);
    b.target = '_blank'; b.rel = 'noopener';
  };
  faixa.addEventListener('input', desenhar);
  faixa.addEventListener('change', () => evento('simulador_vao', { vao: +faixa.value, origem: 'bio' }));
  desenhar();

  /* ---------- vídeo da obra: só baixa quando a pessoa toca ---------- */
  $('#bio-video').addEventListener('click', (e) => {
    const b = e.currentTarget, v = document.createElement('video');
    Object.assign(v, { src: b.dataset.video, controls: true, autoplay: true, playsInline: true, className: 'size-full object-cover' });
    b.replaceWith(v);
    evento('play_video', { video: 'predio-centro', origem: 'bio' });
  }, { once: true });

  /* ---------- entregamos na sua cidade? ---------- */
  const sel = $('#b-cidade'), res = $('#b-cidade-res'), ir = $('#b-cidade-ir'), txt = $('#b-cidade-txt');
  sel.addEventListener('change', () => {
    const o = sel.selectedOptions[0];
    res.style.gridTemplateRows = o.value ? '1fr' : '0fr';
    if (!o.value) return;
    const nome = o.textContent.replace(/ ·.*/, '');
    ir.target = '';
    if (o.value === 'outra') {
      txt.textContent = 'Dependendo da obra, entregamos mais longe. Pergunte pra gente.';
      ir.href = zap(o.dataset.zap); ir.target = '_blank';
      ir.lastChild.textContent = 'Perguntar no WhatsApp';
    } else if (o.dataset.pagina) {
      txt.textContent = `Sim! ${nome} ${o.dataset.km}.`;
      ir.href = o.dataset.pagina;
      ir.lastChild.textContent = `Ver laje em ${nome}`;
    } else {
      txt.textContent = `Sim! ${nome} ${o.dataset.km}.`;
      ir.href = zap(`Olá! Vim pelo Instagram. Sou de ${nome} e quero um orçamento de laje.`); ir.target = '_blank';
      ir.lastChild.textContent = `Orçar para ${nome}`;
    }
    ir.dataset.cta = `bio-cidade-${o.value}`;
  });
})();
