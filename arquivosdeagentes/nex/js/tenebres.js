// Efeitos de Tenebres acompanham os controles de som e movimento do site.
function efeitosTenebres(portal, comEfeitos) {
  const raiz = document.documentElement;
  const arquivo = document.getElementById("archive");
  const ficha = document.querySelector(".stage");
  let proxima, anterior, falha, audio, faixa, carregamento;
  let pausado = false;

  let ocupadoAte = 0;
  function adiarFalhas() {
    ocupadoAte = performance.now() + 650;
  }
  function ocupado() {
    return performance.now() < ocupadoAte || document.activeElement?.matches("input, textarea, select, [contenteditable=true]");
  }

  function oscilar() {
    proxima = setTimeout(oscilar, 3300 + Math.random() ** 1.5 * 9600);
    if (ocupado() || document.querySelector("dialog[open]")) return;
    const area = !portal.hidden ? portal : !arquivo.hidden ? arquivo : ficha;
    // Não percorra os cartões de todas as fichas para escolher um único alvo.
    const alvos = area === portal ? ".hero-emblem, .brand strong, .shortcuts .tile svg, #atalhos"
      : area === arquivo ? ".archive-brand strong, #archiveTitle, .archive-brand .arq-sym, .archive-cover svg"
      : ".sheet-title, .sheet-title .arq-sym, .pentagram-svg text";
    const candidatos = area.querySelectorAll(alvos);
    const inicio = Math.floor(Math.random() * candidatos.length);
    let alvo;
    for (let i = 0; i < candidatos.length; i++) {
      const el = candidatos[(inicio + i) % candidatos.length];
      if (el === anterior || el.closest("[inert], [hidden], button:hover, :is(button, label):focus-within")) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width && rect.height && rect.top >= 0 && rect.bottom <= innerHeight &&
          rect.left < innerWidth && rect.right > 0) {
        alvo = el;
        break;
      }
    }
    if (alvo?.animate) {
      anterior = alvo;
      // Cortes curtos em alturas distintas, às vezes com um eco mais fraco.
      const x = (Math.random() < .5 ? -1 : 1) * (1.5 + Math.random() * 3);
      const topo = Math.floor(Math.random() * 55);
      const corte = 12 + Math.floor(Math.random() * 21);
      const eco = Math.random() < .3;
      const normal = { opacity: 1, translate: "0", clipPath: "inset(0)" };
      const quadros = [
        normal,
        { opacity: .82, translate: x + "px", clipPath: `inset(${topo}% 0 ${100 - topo - corte}%)`, offset: .12 },
        { opacity: .94, translate: -x * .55 + "px", clipPath: `inset(${52 - topo / 2}% 0 0)`, offset: .24 },
        { ...normal, offset: .4 },
      ];
      if (eco) {
        quadros.push({ ...normal, offset: .67 + Math.random() * .1 },
          { opacity: .88, translate: x * .45 + "px", clipPath: `inset(0 0 ${corte}%)`, offset: .82 });
      }
      quadros.push(normal);
      falha = alvo.animate(quadros, {
        duration: (eco ? 380 : 210) + Math.random() * 140,
        easing: "steps(2, end)",
      });
    }
  }

  // Duas oscilações lentas e independentes disfarçam a repetição do chuvisco.
  function modular(ctx, parametro, periodo, amplitude) {
    const onda = ctx.createOscillator();
    const profundidade = ctx.createGain();
    onda.frequency.value = 1 / periodo;
    profundidade.gain.value = amplitude;
    onda.connect(profundidade).connect(parametro);
    onda.start();
    return onda;
  }

  // O buffer decodificado pode ser reutilizado até depois de recriar o AudioContext.
  async function carregarRuido(ctx) {
    const resposta = await fetch("nex/audio/tenebres.wav");
    if (!resposta.ok) throw Error("Áudio indisponível");
    return ctx.decodeAudioData(await resposta.arrayBuffer());
  }

  async function som() {
    const ctx = audio;
    const ativo = raiz.classList.contains("tenebres");
    if (faixa && (!ativo || faixa.context !== ctx)) {
      const tempo = faixa.context.currentTime;
      faixa.volume.gain.setTargetAtTime(0, tempo, .08);
      faixa.fonte.stop(tempo + .5);
      for (const onda of faixa.ondas) onda.stop(tempo + .5);
      faixa = null;
    }
    if (!ctx) return;
    // Pausa também os osciladores de fundo, sem reiniciar o loop ao voltar.
    const pausar = ativo && document.hidden;
    if (pausar !== pausado) {
      pausado = pausar;
      const transicao = pausar ? ctx.suspend() : ctx.resume();
      transicao.catch(() => { if (audio === ctx) pausado = false; });
    }
    if (!ativo || pausar || faixa) return;
    try {
      carregamento ??= carregarRuido(ctx).catch((erro) => {
        carregamento = null;
        throw erro;
      });
      const ruido = await carregamento;
      // Uma troca de aba, tema ou contexto pode ocorrer durante o download.
      if (faixa || audio !== ctx || document.hidden || !raiz.classList.contains("tenebres")) return;
      const fonte = ctx.createBufferSource();
      const volume = ctx.createGain();
      fonte.buffer = ruido;
      fonte.loop = true;
      volume.gain.value = 0;
      volume.gain.setTargetAtTime(.45, ctx.currentTime, .35);
      const cor = ctx.createBiquadFilter();
      cor.type = "highshelf";
      cor.frequency.value = 3200;
      const intensidade = ctx.createGain();
      const ondas = [
        modular(ctx, intensidade.gain, 17 + Math.random() * 5, .06),
        modular(ctx, cor.gain, 29 + Math.random() * 7, 1.2),
      ];
      fonte.connect(cor).connect(intensidade).connect(volume).connect(ctx.destination);
      fonte.start();
      faixa = { context: ctx, fonte, volume, ondas };
    } catch (erro) {
      if (ctx === audio) console.warn("Ruído de Tenebres indisponível.", erro);
    }
  }
  function atualizar() {
    const animar = raiz.classList.contains("tenebres") && !document.hidden && comEfeitos();
    portal.classList.toggle("bruma-pausada", document.hidden && raiz.classList.contains("tenebres"));
    if (!animar) {
      for (const tipo of ["scroll", "pointerdown", "keydown"]) document.removeEventListener(tipo, adiarFalhas, true);
      clearTimeout(proxima);
      proxima = undefined;
      falha?.cancel();
      falha = anterior = null;
    } else if (proxima === undefined) {
      for (const tipo of ["scroll", "pointerdown", "keydown"])
        document.addEventListener(tipo, adiarFalhas, { capture: true, passive: true });
      proxima = setTimeout(oscilar, 2400 + Math.random() * 2500);
    }
    som();
  }
  return {
    atualizar, ocupado,
    ligarRuido(contexto) {
      audio = contexto;
      pausado = false;
      som();
    },
  };
}

function animarLema(lema, movimentoReduzido) {
  const raiz = document.documentElement;
  const portal = lema.closest("#portal");
  const prefixo = lema.querySelector(".prefixo");
  const verbo = lema.querySelector(".verbo");
  const fim = lema.querySelector(".falha:not(.prefixo)");
  const pontuacao = lema.querySelector(".pontuacao");
  const selo = portal.querySelector(".tenebres-abrir");
  const marca = portal.querySelector("header .brand");
  const aviso = portal.querySelector(".tenebres-aviso");
  const icone = document.getElementById("icone-site");
  const original = icone.href;
  const coresForcadas = matchMedia("(forced-colors: active)");
  const efeitos = efeitosTenebres(portal, comEfeitos);
  // O desbloqueio de teste era local e não identificava uma conta.
  // Só uma sessão DEV confirmada pode recuperar a preferência antiga.
  const chavePublica = "nex-tenebres-v2";
  const chaveDev = "nex-tenebres-dev";
  let chave = chavePublica;
  let estado, visivel = false, troca, expira;
  const preparados = new Set();
  const esperaInicial = 3;
  let restantes = esperaInicial;
  const chanceConvergencia = 0.01;

  try {
    const anterior = localStorage.getItem("nex-tenebres");
    if (anterior !== null) {
      if (!localStorage.getItem(chaveDev)) localStorage.setItem(chaveDev, anterior);
      localStorage.removeItem("nex-tenebres");
    }
  } catch {}

  function definirDev(dev) {
    const proxima = dev ? chaveDev : chavePublica;
    if (chave === proxima) return;
    chave = proxima;
    restantes = esperaInicial;
    fechar();
    limparFalha();
    aviso.textContent = "";
    aplicar(lerTema());
  }

  function lerTema() {
    try { return localStorage.getItem(chave); } catch { return null; }
  }
  function aplicar(valor) {
    estado = valor === "ativo" || valor === "guardado" ? valor : null;
    const ativo = estado === "ativo";
    raiz.classList.toggle("tenebres", ativo);
    verbo.textContent = ativo ? "está" : "é";
    fim.textContent = fim.dataset.palavra = ativo ? "aqui" : "real";
    lema.setAttribute("aria-label", ativo ? "O impossível está aqui." : "O impossível é real.");
    icone.href = ativo ? "nex/css/tenebres.svg" : original;
    const campo = portal.querySelector("#tema-tenebres");
    if (campo && !estado) campo.closest("fieldset").remove();
    else if (campo) campo.checked = ativo;
    else if (estado && portal.querySelector("#panel[open] #fx")) {
      portal.querySelector("#panel .panelHeading").insertAdjacentHTML("afterend", preferencias());
    }
    sincronizar();
  }
  function salvar(ativo) {
    aplicar(ativo ? "ativo" : "guardado");
    try {
      localStorage.setItem(chave, estado);
      return true;
    } catch { return false; }
  }
  function preferencias() {
    if (!estado) return "";
    return `<fieldset class="leitura">
      <legend>Tema exclusivo</legend>
      <label>
        <span><strong>Tenebres</strong><small id="tenebres-ajuda">Tema para todo o site. Ative o som ambiente para ouvir o chuvisco.</small></span>
        <input type="checkbox" role="switch" id="tema-tenebres" aria-label="Tenebres"
          aria-describedby="tenebres-ajuda" ${estado === "ativo" ? "checked" : ""}>
        <i class="sw" aria-hidden="true"></i>
      </label>
    </fieldset>`;
  }

  function fechar() {
    clearTimeout(expira);
    portal.classList.remove("convergencia", "sinal-tenebres");
    selo.hidden = true;
  }
  function revelar() {
    restantes = esperaInicial;
    portal.classList.add("convergencia");
    if (comEfeitos()) portal.classList.add("sinal-tenebres");
    selo.hidden = false;
    expira = setTimeout(() => {
      expira = undefined;
      if (!selo.matches(":focus")) fechar();
    }, 10000);
  }
  function desbloquear() {
    if (selo.hidden || estado) return;
    const foco = document.activeElement === selo;
    fechar();
    limparFalha();
    const salvo = salvar(true);
    if (foco) {
      lema.tabIndex = -1;
      lema.focus({ preventScroll: true });
    }
    aviso.textContent = salvo
      ? "Tenebres desbloqueado. Tema disponível em Configurações."
      : "Tenebres ativado. O navegador bloqueou o salvamento.";
    setTimeout(() => { aviso.textContent = ""; }, 5500);
  }
  portal.addEventListener("animationend", (evento) => {
    if (evento.target === portal && evento.animationName === "tenebres-nevoa") {
      portal.classList.remove("sinal-tenebres");
    }
  });
  selo.addEventListener("click", desbloquear);
  selo.addEventListener("blur", () => {
    if (!selo.hidden && expira === undefined) fechar();
  });
  marca.addEventListener("click", desbloquear);
  window.addEventListener("storage", (evento) => {
    if (evento.key !== chave && evento.key !== null) return;
    fechar();
    limparFalha();
    aplicar(lerTema());
  });
  aplicar(lerTema());

  // Adia os recursos secretos até a última interferência antes do primeiro sorteio.
  function prepararSelo() {
    for (const arquivo of comEfeitos() ? ["tenebres", "estatica"] : ["tenebres"]) {
      if (preparados.has(arquivo)) continue;
      preparados.add(arquivo);
      const imagem = new Image();
      imagem.src = "nex/css/" + arquivo + ".svg";
    }
  }

  function limparFalha() {
    prefixo.classList.remove("ativa");
    fim.classList.remove("ativa");
    pontuacao.textContent = ".";
  }
  function comEfeitos() {
    return !movimentoReduzido.matches && !coresForcadas.matches &&
      !raiz.classList.contains("leitura-contraste") && !portal.classList.contains("still");
  }
  // O mesmo relógio revela o selo sem animação quando os efeitos estão desligados.
  function interferencia() {
    troca = undefined;
    if (!visivel || document.hidden || portal.hidden) return;
    if (!document.querySelector("dialog[open]") && selo.hidden && (estado !== "ativo" || !efeitos.ocupado())) {
      const encontro = !estado && restantes === 0 && Math.random() < chanceConvergencia;
      if (!estado && restantes > 0) {
        restantes--;
        if (!restantes) prepararSelo();
      }
      if (comEfeitos()) {
        if (estado === "ativo") {
          lema.style.setProperty("--duracao-falha", (210 + Math.random() * 190) + "ms");
          lema.style.setProperty("--eco-falha", (35 + Math.random() * 100) + "ms");
        }
        const inicio = Math.random() < .5;
        prefixo.classList.toggle("ativa", encontro || inicio);
        fim.classList.toggle("ativa", encontro || !inicio);
        if (encontro) pontuacao.textContent = "?";
        else if (!inicio) {
          const sorteio = Math.random();
          if (sorteio < .4) pontuacao.textContent = sorteio < .2 ? "?" : "!";
        }
      }
      if (encontro) revelar();
    }
    const intervalo = estado === "ativo" ? 3900 + Math.random() * 6700 : 4600 + Math.random() * 3200;
    troca = setTimeout(interferencia, intervalo);
  }
  for (const trecho of [prefixo, fim]) {
    trecho.addEventListener("animationend", (evento) => {
      if (evento.animationName === "nex-falha" && evento.pseudoElement === "::after") {
        trecho.classList.remove("ativa");
        if (trecho === fim) pontuacao.textContent = ".";
      }
    });
  }
  function sincronizar() {
    efeitos.atualizar();
    if (!visivel || document.hidden || portal.hidden || (!comEfeitos() && estado)) {
      clearTimeout(troca);
      troca = undefined;
      fechar();
      limparFalha();
    } else {
      if (!comEfeitos()) {
        portal.classList.remove("sinal-tenebres");
        limparFalha();
      }
      if (troca === undefined) troca = setTimeout(interferencia, 3200 + Math.random() * 1600);
    }
  }
  new IntersectionObserver(([entrada]) => {
    visivel = entrada.isIntersecting;
    sincronizar();
  }).observe(lema);
  document.addEventListener("visibilitychange", sincronizar);
  movimentoReduzido.addEventListener("change", sincronizar);
  coresForcadas.addEventListener("change", sincronizar);
  new MutationObserver(sincronizar).observe(raiz, { attributeFilter: ["class"] });
  return { sincronizar, preferencias, salvar, definirDev, ligarRuido: efeitos.ligarRuido };
}
