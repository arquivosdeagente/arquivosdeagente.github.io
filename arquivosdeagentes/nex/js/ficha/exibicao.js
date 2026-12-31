function montarExibicaoFicha({
  inventario, poderes, estado, movimento, util, painel, seletores, temas, layout, simbolos, sessao, cartoes, arrasteDireto,
  campos, regras,
}) {
  const abas = [
    ["com", "COMBATE", inventario.combate],
    ["hab", "HABILIDADES", poderes.habilidades],
    ["rit", "RITUAIS", poderes.rituais],
    ["anot", "ANOTAÇÕES", poderes.anotacoes],
  ];
  const indiceAba = chave => abas.findIndex(([id]) => id === chave);

  function colunaDireita(dados) {
    if (estado.navegacao().tab === "inv") estado.alterarNavegacao({ tab: "com" });
    const { tab, pSec } = estado.navegacao();
    const indice = indiceAba(tab);
    const conteudo = indice < 0 ? "" : abas[indice][2](dados);
    const botoes = abas.map(([id, nome]) =>
      `<button data-a="tab" aria-pressed="${tab === id}" data-i="${id}" class="${tab === id ? "on" : ""}">${nome}</button>`
    );
    return `
  <section class="col-right ${pSec === "right" ? "p-active" : ""}">
    <div class="main-tabs" style="--i:${Math.max(0, indice)}"><i class="mt-ind" aria-hidden="true"></i>
      ${botoes.join("")}
    </div>
    ${conteudo}
  </section>`;
  }

  function filtrarPericias(somenteTreinadas) {
    if (somenteTreinadas === estado.filtros().only) return;
    const menu = util.buscar("#app .sub-tabs-sk");
    const origem = movimento.origemAba(menu);
    estado.alterarNavegacao({ pSec: "mid" });
    estado.alterarFiltros({ only: somenteTreinadas });
    renderizar(["mid"], { parcial: true });
    movimento.animarTroca(menu, origem, util.buscar("#sc"));
  }

  function mudarAba(tab) {
    if (tab === estado.navegacao().tab || indiceAba(tab) < 0) return;
    const menu = util.buscar("#app .main-tabs");
    const origem = movimento.origemAba(menu);
    estado.alterarNavegacao({ pSec: "right", tab });
    renderizar(["right"], { parcial: true });
    movimento.animarTroca(menu, origem, util.buscar(".col-right > .panel-scroll"));
  }

  const efeitosTela = [];
  function atualizarTelaCheia() {
    const stage = util.buscar(".stage");
    const botao = util.buscar("#fsBtn");
    const icone = util.buscar("#fsIco");
    if (!stage || !botao || !icone) return;
    const ativa = !!(estado.navegacao().compactMode || document.fullscreenElement || document.webkitFullscreenElement);
    // O clique e fullscreenchange podem confirmar a mesma mudança.
    const mudou = stage.classList.contains("immersive") !== ativa;
    if (!mudou && botao.getAttribute("aria-pressed") === String(ativa)) return;

    const animar = mudou && !stage.inert && movimento.nexMotionEnabled();
    const paineis = animar && stage.dataset.view === "single"
      ? [...stage.querySelectorAll("#pnav, #app")] : [];
    const origem = paineis.map(alvo => alvo.getBoundingClientRect().top);
    for (const efeito of efeitosTela) efeito.cancel();
    efeitosTela.length = 0;

    stage.classList.toggle("immersive", ativa);
    botao.setAttribute("aria-pressed", String(ativa));
    botao.classList.toggle("active", ativa);
    botao.title = ativa ? "Sair do modo imersivo" : "Tela cheia";
    botao.setAttribute("aria-label", botao.title);
    icone.innerHTML = ativa
      ? '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>'
      : '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>';
    if (!animar) return;
    // Compensar a mudança real do cabeçalho, sem redimensionar o texto.
    const destinos = paineis.map(alvo => alvo.getBoundingClientRect().top);
    const tempo = { id: "nex-tela-cheia", duration: 180, easing: "cubic-bezier(.3,.55,.28,1)" };
    function mover(alvo, quadros) {
      const efeito = movimento.nexAnimate(alvo, quadros, tempo);
      if (!efeito) return;
      efeitosTela.push(efeito);
    }
    paineis.forEach((alvo, i) => {
      const dy = origem[i] - destinos[i];
      if (Math.abs(dy) > .5) {
        mover(alvo, [{ translate: `0 ${dy}px` }, { translate: "none" }]);
      }
    });
    if (!efeitosTela.length) {
      // Em colunas, a ficha já está na posição final. Suavizar sem deslocar o texto.
      if (stage.dataset.view !== "single") {
        mover(util.buscar("#app"), [{ opacity: .9 }, { opacity: 1 }]);
      }
      mover(icone, [{ scale: .78, opacity: .5 }, { scale: 1, opacity: 1 }]);
    } else if (!ativa) {
      mover(stage.querySelector(":scope > header"), [{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1 }]);
    }
  }
  const montadores = { left: painel.colunaEsquerda, mid: painel.colunaCentral, right: colunaDireita };
  function mudarSecao(secao) {
    if (!Object.hasOwn(montadores, secao)) return;
    const menu = util.buscar("#pnav");
    estado.alterarNavegacao({ pSec: secao });
    if (secao === menu.dataset.sec) return;
    const origem = movimento.origemAba(menu);

    seletores.fechar();
    layout.guardarRolagem();
    layout.sincronizarSecao();
    layout.restaurarRolagem();
    layout.ajustarNotas();
    // A barra interna permanece fixa, inclusive ao entrar pela navegação principal.
    const coluna = util.buscar("#app > .p-active");
    const conteudo = coluna?.querySelector(":scope > .panel-scroll, #sc") ?? coluna;
    movimento.animarTroca(menu, origem, conteudo);
  }
  simbolos.observar(util.buscar(".stage"), (e) => {
    let a = util.buscar(".stage");
    if (
      a.inert ||
      document.querySelector("dialog[open]") ||
      a.dataset.view !== "single" ||
      seletores.aberto ||
      arrasteDireto(e) ||
      e.closest(
        "input, textarea, select, [contenteditable], [data-org]:not(.xp-card), .res-row, .csel, .attr-node, .avatar, .inv-card-title, .org-x, a, .blk-drag, .org-dragging",
      )
    )
      return;
    let o = e.closest(".main-tabs, .sub-tabs-sk");
    if (o) {
      let s = [...o.querySelectorAll("button")],
        i = s.findIndex((n) => n.classList.contains("on"));
      return { target: o, commit: (n) => s[i + n]?.click() };
    }
    if (!e.closest("#pnav, #app") || e.closest("button:not([data-a=psec], .sk-dots)")) return;
    let t = Object.keys(montadores),
      r = t.indexOf(a.dataset.section);
    return {
      target: util.buscar("#app > .p-active"),
      commit: (s) => {
        t[r + s] && mudarSecao(t[r + s]);
      },
    };
  });
  simbolos.observar(util.buscar("#archiveGrid"), (e) => {
    let a = e.closest(".agent-entry");
    if (!(!a || innerWidth > 740 || e.closest("button, details")))
      return { target: a, leftOnly: !0, commit: () => a.querySelector(".agent-options").click() };
  });
  // A região de avisos persiste mesmo na troca de colunas.
  const celular = matchMedia(util.buscar("#estiloCelular").media +
    ", (pointer: coarse) and (width < 700px), (pointer: coarse) and (max-width: 960px) and (max-height: 560px)");
  const aviso = document.createElement("div");
  aviso.id = "avisoRecursos";
  aviso.setAttribute("role", "status");
  aviso.setAttribute("aria-atomic", "true");
  function sincronizarAviso() {
    aviso.textContent = "";
    if (celular.matches) util.buscar(".stage").append(aviso);
    else aviso.remove();
  }
  sincronizarAviso();
  celular.addEventListener("change", sincronizarAviso);

  function resumoRecursos() {
    const resumo = new Map();
    for (const barra of document.querySelectorAll("#app .res-bar[data-k]")) {
      const titulo = barra.querySelector(".res-title").textContent.toLowerCase();
      const atual = barra.querySelector('input[data-k^="cur."]');
      const limite = barra.querySelector('input[data-k^="max."]');
      resumo.set(barra.dataset.k, atual ? titulo + " " + atual.defaultValue + " de " + limite.defaultValue : titulo);
    }
    return resumo;
  }

  // Só a camada visual interpola números. Os campos e a ficha já contêm o valor definitivo.

  function lerBarra(bar) {
    const frame = movimento.nexBars.get(bar);
    const zerada = bar.classList.contains("res-zero");
    const field = bar.querySelector('input[data-k^="cur."]');
    return {
      titulo: bar.querySelector(".res-title").textContent,
      zerada,
      destino: frame?.destino,
      value: frame?.value ?? Number(field?.defaultValue || 0),
      fill: frame?.fill ?? (zerada ? 0 : parseFloat(bar.style.getPropertyValue("--fill"))),
    };
  }
  function animarBarras(previous) {
    if (!movimento.nexMotionEnabled()) return;
    for (const bar of document.querySelectorAll("#app .res-bar[data-k]")) {
      const from = previous.get(bar.dataset.k);
      if (!from) continue;
      const to = lerBarra(bar);
      // Esforço conserva o nome ao zerar, mas segue a mesma transição de Vida e Sanidade.
      if ((from.zerada !== to.zerada || from.titulo !== to.titulo) && bar.offsetWidth) {
        movimento.nexAnimate(bar.querySelector(".res-title"), [{ opacity: .65 }, { opacity: 1 }],
          { id: "nex-titulo-recurso", duration: movimento.duracao(), easing: "ease-out" });
      }
      // O ícone indica a última ação, mesmo se a contagem anterior ainda estiver em curso.
      const mudanca = to.value - (from.destino ?? from.value);
      if (!mudanca && from.value === to.value && from.fill === to.fill) continue;
      if (!bar.offsetWidth) continue;
      if (mudanca) movimento.animarRecurso(bar.closest(".res-row").querySelector(".res-ico i"), mudanca);
      const field = bar.querySelector('input[data-k^="cur."]');
      if (!field || (from.value === to.value && from.fill === to.fill)) continue;
      const delta = to.value - from.value, length = Math.max(from.fill, to.fill);
      const frame = { ...from, destino: to.value, stop };
      movimento.nexBars.set(bar, frame);
      const count = document.createElement("span");
      count.className = "nex-count";
      count.setAttribute("aria-hidden", "true");
      const glow = document.createElement("span");
      glow.className = "nex-sheen";
      glow.setAttribute("aria-hidden", "true");
      if (delta) {
        const style = getComputedStyle(field);
        for (const property of ["fontFamily","fontSize","fontWeight","letterSpacing","lineHeight","textAlign","color"])
          count.style[property] = style[property];
        Object.assign(count.style, {
          left: field.offsetLeft + "px", top: field.offsetTop + "px",
          width: field.offsetWidth + "px", height: field.offsetHeight + "px"
        });
        count.textContent = from.value;
        field.classList.add("nex-ticking");
        field.addEventListener("focus", releaseField, { once: true });
        bar.append(count, glow);
      }
      const started = performance.now();
      const duration = Math.abs(delta) <= 1 ? 220 : 300;
      let request;
      if (length) {
        bar.style.setProperty("--nex-length", length + "%");
        bar.classList.add("nex-meter");
      }
      function releaseField() {
        field.removeEventListener("focus", releaseField);
        field.classList.remove("nex-ticking");
        count.remove();
      }
      function stop() {
        cancelAnimationFrame(request);
        releaseField();
        glow.remove();
        bar.classList.remove("nex-meter");
        bar.style.removeProperty("--nex-length");
        bar.style.removeProperty("--nex-progress");
        movimento.nexBars.delete(bar);
      }
      function draw() {
        const t = Math.min(1, (performance.now() - started) / duration);
        if (t >= 1 || !bar.isConnected || movimento.movimentoReduzido.matches) return stop();
        const progress = 1 - (1 - t) ** 2;
        frame.fill = from.fill + (to.fill - from.fill) * progress;
        if (length) bar.style.setProperty("--nex-progress", frame.fill / length);
        if (delta) {
          const current = Math.round(from.value + delta * progress);
          if (frame.value !== current) count.textContent = frame.value = current;
          const shine = Math.sin(Math.PI * t);
          count.style.transform = "translateY(" + (-1.5 * Math.sign(delta) * shine) + "px)";
          glow.style.opacity = shine;
          glow.style.transform = "translateX(" + (Math.sign(delta) * (progress - .5) * 70) + "%)";
        }
        request = requestAnimationFrame(draw);
      }
      draw();
    }
  }

  function atualizarRecursos(...recursos) {
    const { tab } = estado.navegacao();
    const usaPE = recursos.includes("pe") && (tab === "hab" || tab === "rit");
    const usaSanidade = recursos.includes("san") && tab === "hab";
    renderizar(usaPE || usaSanidade ? ["right"] : [], { parcial: true, recursos });
  }

  function atualizarTreino(pericia, estrela) {
    // Crime muda a carga do revólver compacto e pode afetar as três colunas.
    if (pericia === "Crime" || !estrela?.isConnected) return renderizar();
    seletores.fechar();
    painel.atualizarLinhaTreino(estrela, estado.fichaAtual(), pericia, estado.filtros().only);
    const defesa = pericia === "Fortitude" || pericia === "Reflexos";
    if (defesa && estado.navegacao().tab === "com") renderizar(["right"], { parcial: true });
  }

  // As abas são fixas. Preservar os botões mantém o foco e os rótulos SVG durante a troca.
  function atualizarPainel(coluna, nova) {
    const abas = coluna.firstElementChild;
    const novasAbas = nova.firstElementChild;
    if (coluna.dataset.position !== nova.dataset.position) coluna.dataset.position = nova.dataset.position;
    const indice = Number(novasAbas.style.getPropertyValue("--i"));
    abas.style.setProperty("--i", indice);
    for (const [posicao, botao] of abas.querySelectorAll("button").entries()) {
      const ativo = posicao === indice;
      botao.classList.toggle("on", ativo);
      if (botao.getAttribute("aria-pressed") !== String(ativo)) botao.setAttribute("aria-pressed", String(ativo));
    }
    while (abas.nextSibling) abas.nextSibling.remove();
    novasAbas.remove();
    coluna.append(...nova.children);
  }

  function trocarColunas(app, colunas, contexto) {
    const posicoes = {
      left: "profile", mid: contexto.filtros.only ? "trained" : "skills", right: contexto.navegacao.tab,
    };
    const modelo = document.createElement("template");
    painel.observador?.disconnect();
    for (const nome of colunas) {
      const anterior = app.querySelector(".col-" + nome);
      if (anterior) seletores.limpar(anterior);
      modelo.innerHTML = montadores[nome](contexto).trim();
      const nova = modelo.content.firstElementChild;
      nova.dataset.position = posicoes[nome];
      if (nome === "right") cartoes.sincronizar(nova);
      if (anterior && nome !== "left") atualizarPainel(anterior, nova);
      else if (anterior) anterior.replaceWith(nova);
      else app.append(nova);
    }
    for (const lista of app.querySelectorAll(":scope > .col-left, #sc, .col-right > .panel-scroll")) {
      painel.observador?.observe(lista);
    }
    layout.sincronizarSecao();
    simbolos.prepararFonte();
  }

  function restaurarFoco(app, ativo, focoVisivel) {
    if (!ativo || ativo.isConnected) return;
    const { k, a, i } = ativo.dataset;
    if (k) app.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true });
    if (!focoVisivel) return;
    const botao = app.querySelector(`[data-a="${a}"][data-i="${CSS.escape(i)}"]`);
    // Ao limpar, o próprio botão desaparece. Volte ao início do grupo de filtros.
    const alternativa = a === "fclr" ? app.querySelector(".rf-el .rf-chip")
      : a === "train" ? util.buscar(".sub-tabs-sk .on") : null;
    (botao || alternativa)?.focus({ preventScroll: true });
  }

  function anunciarRecursos(anteriores) {
    const alterados = [];
    for (const [chave, texto] of resumoRecursos()) {
      if (anteriores.get(chave) !== texto) alterados.push(texto);
    }
    if (alterados.length) aviso.textContent = alterados.join(". ");
  }

  function prepararBarras(app, ficha, perfilInteiro, recursos) {
    const anteriores = new Map();
    for (const barra of app.querySelectorAll(".res-bar[data-k]")) {
      const chave = barra.dataset.k;
      if (!perfilInteiro && !recursos.includes(chave)) continue;
      anteriores.set(chave, lerBarra(barra));
      movimento.nexBars.get(barra)?.stop();
      if (!perfilInteiro) barra.closest(".res-row").outerHTML = painel.recursoAtual(ficha, chave).trim();
    }
    return anteriores;
  }

  function renderizar(colunas = Object.keys(montadores), { parcial = false, recursos = [] } = {}) {
    const app = util.buscar("#app");
    const ficha = estado.fichaAtual();
    const novaFicha = estado.iniciouExibicao();
    if (novaFicha) {
      sessao.cancelarEdicao();
      cartoes.limpar();
      layout.limparRolagem();
      aviso.textContent = "";
      colunas = Object.keys(montadores);
    }
    seletores.fechar();
    if (novaFicha || !parcial) {
      campos.atualizarTitulo(ficha.personagem || "");
      regras.atualizarOrigem(ficha);
      temas.aplicar();
      atualizarTelaCheia();
    }

    const ativo = !novaFicha && app.contains(document.activeElement) ? document.activeElement : null;
    const focoVisivel = ativo?.matches(":is(.star-btn, .res-step, .dt-step, .rf-chip, .rf-clear, .hab2-chip):focus-visible");
    if (!novaFicha && colunas.length) layout.guardarRolagem();

    const perfilInteiro = colunas.includes("left");
    const mudouRecurso = !novaFicha && (perfilInteiro || recursos.length);
    const anteriores = celular.matches && mudouRecurso ? resumoRecursos() : null;
    const barras = mudouRecurso ? prepararBarras(app, ficha, perfilInteiro, recursos) : null;
    if (colunas.length) {
      trocarColunas(app, colunas, {
        ficha, filtros: estado.filtros(), navegacao: estado.navegacao(), tecnologia: estado.tecnologiaAtual(), notaAberta: estado.notaAberta,
      });
      if (colunas.includes("right")) layout.ajustarNotas();
      layout.restaurarRolagem();
    }
    if (anteriores?.size) anunciarRecursos(anteriores);
    if (barras?.size) animarBarras(barras);
    restaurarFoco(app, ativo, focoVisivel);
  }

  return {
    filtrarPericias, mudarAba, atualizarTelaCheia, mudarSecao, renderizar, atualizarRecursos, atualizarTreino,
  };
}
