function montarCabecalhoFicha() {
  const escapar = (e) => String(e ?? "").replace(/[&<>"']/g, (a) => "&#" + a.charCodeAt(0) + ";"),
    icones = {
      guia: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14m0 2.5v.1",
      home: "M3 10 12 2l9 8v11h-6v-7H9v7H3z",
      news: "M3 5h14v15H5a2 2 0 0 1-2-2zM17 9h4v9a2 2 0 0 1-2 2h-2M7 9h6M7 13h6M7 17h3",
      logout: "M10 4H4v16h6M9 12h12m-5-5 5 5-5 5",
      carta: "M2 5h20v14H2zM2 5l10 8 10-8",
      enviar: "M22 2 9 15M22 2l-8 20-5-7-7-5z",
      salvar: "M4 3h12l5 5v13H3V3zM8 3v6h8V3M7 21v-7h10v7",
      camera: "M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
      user: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1",
      close: "M5 5l14 14M5 19 19 5",
      search: "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6",
      lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
      new: "M14 3H5v18h9M14 3l5 5v3M14 3v5h5M8 12h5M8 16h3M18 14v8m-4-4h8",
      files: "M2 19V5h7l2 3h10v3M2 19l3-8h18l-3 8z",
      games:
        "M12 1 22 7v11l-10 5-10-5V7zM2 7l10-6 10 6-10-1zM12 6 6 17h12zM2 7l4 10-4 1m20-11-4 10 4 1M6 17l6 6 6-6",
      books: "M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1",
      apk: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm2 3h4m-3 14h2",
      download: "M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4",
      import: "M12 2v13m-5-5 5 5 5-5M3 15v5h18v-5",
      settings:
        "M10 2h4l1 3 2 1 3-.4 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5-2-3.5 2-2v-2l-2-2 2-3.5 3 .4 2-1zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
      plus: "M12 4v16M4 12h16",
      menu: "M2 5h20M2 12h20M2 19h20",
      arrow: "M9 5l7 7-7 7",
      sound: "M2 10h4l5-5v14l-5-5H2zM16 9l6 6m0-6-6 6",
      on: "M2 10h4l5-5v14l-5-5H2zM15 8q4 4 0 8m3-11q7 7 0 14",
    },
    icone = (e) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icones[e]}"/></svg>`,
    botao = (e, a, o = "") => `<button type="button" class="${o}" data-route="${e}">${a}</button>`,
    conteudoAnterior = new WeakMap();
  function atualizarHtml(e, a) {
    (conteudoAnterior.get(e) === a && e.childElementCount) || ((e.innerHTML = a), conteudoAnterior.set(e, a));
  }
  const atalhos = [
    ["guia", "Como jogar", "Guia para a primeira sessão"],
    ["books", "Biblioteca", "Regras, poderes e rituais"],
    ["import", "Importar ficha", "Por código ou arquivo JSON"],
    ["apk", "Baixar aplicativo", "Leve suas fichas com você"],
    ["settings", "Configurações", "Leitura, som e efeitos"],
    ["games", "Campanhas", "Em breve"],
  ];
  const marca =
      '<span class="arq-sym" aria-hidden="true"></span><span><small>Ordem Paranormal</small><strong>Arquivos de Agentes</strong></span>',
    menu = ["home", "files", "games", "books", "news", "settings"]
      .map((e, a) =>
        e === "games"
          ? `<button type="button" disabled style="cursor:default">${icone(e)}<span style="display:inline-grid;line-height:1.2">Campanhas<small style="font-size:.8em">Em breve</small></span></button>`
          : botao(e, icone(e) + ["Início", "Minhas Fichas", null, "Biblioteca", "Atualizações", "Configurações"][a]),
      )
      .join("");
  function criarAtalho([e, a, o]) {
    let t = `<span class="chip">${icone(e)}</span><span class="txt"><b>${a}</b><small>${o}</small></span>`;
    if (e === "apk") {
      if (window.agentesEstado) return "";
      const arquivo = "https://odwnsrppcdyedcbivdcy.supabase.co/storage/v1/object/public/agentes-android/4a27855e4b33482e1491f604cbb0518e453fa9c5cb5bd7d68e1b7847dd843748.apk?download=Arquivos%20de%20Agentes.apk";
      return `<a class="tile" href="${arquivo}" download="Arquivos de Agentes.apk">${t}<span class="download-icon" aria-hidden="true">${icone("download")}</span></a>`;
    }
    if (e === "games") return `<button class="tile" type="button" disabled style="cursor:default">${t}</button>`;
    return botao(e, t + icone("arrow"), "tile");
  }
  function paginaInicial() {
    return `<header><div class="wrap">
   ${botao("menu", icone("menu") + "<span>Menu</span>", "burger")}
   ${botao("home", marca, "brand")}
   <nav aria-label="Navegação principal">${menu}</nav>
   <div class="tools">${botao("audio", icone("sound"), "audio")}<div id="identity">${botao("account", icone("user") + "Entrar")}</div></div>
 </div></header>
 <div class="wrap">
 <section class="hero" aria-labelledby="motto">
   <span class="hero-selo">
     <span class="hero-emblem" aria-hidden="true"></span>
     <button type="button" class="tenebres-abrir" aria-label="Tocar o símbolo de Tenebres" hidden></button>
   </span>
   <h1 id="motto" aria-label="O impossível é real.">O <span class="prefixo falha" data-palavra="im">im</span>possível <span class="verbo">é</span> <span class="fim-lema"><span class="falha" data-palavra="real">real</span><span class="pontuacao">.</span></span></h1>
   <p>Crie sua ficha de Ordem Paranormal RPG e consulte atributos, perícias e rituais durante a sessão.</p>
   <div class="ctas">${botao("new", icone("plus") + "Criar personagem", "primary")}${botao("files", icone("files") + "Minhas Fichas")}</div>
 </section>
 <h2 id="atalhos">Acesso rápido</h2>
 <section aria-labelledby="atalhos" class="shortcuts">
   ${atalhos.map(criarAtalho).join("")}
 </section>
 <section id="bulletins" tabindex="-1"><h2>Atualizações</h2><div id="updates"></div></section>
 <footer>
 <div class="links">${botao("terms", "Termos de uso")}${botao("privacy", "Política de privacidade")}<a href="https://github.com/arquivosdeagente/arquivosdeagentes/issues/new" target="_blank" rel="noopener">Reportar problema</a>${botao("credits", "Créditos")}</div>
 <span id="health">Status indisponível</span>
 <p>Projeto independente criado por fãs de Ordem Paranormal RPG.<span class="version"></span></p>
 </footer></div>
 <div class="tenebres-aviso" role="status"></div>
 <dialog id="panel" aria-labelledby="panelTitle"></dialog>`;
  }

  return {
    escapar, icone, botao, atualizarHtml, menu, paginaInicial,
  };
}

function montarUtilFicha() {
  const buscar = (e) => document.querySelector(e),
    escapar = (e) => String(e ?? "").replace(/[&<>"']/g, (a) => "&#" + a.charCodeAt(0) + ";"),
    novoId = () => "ag_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  const normalizarBusca = texto => String(texto ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  // Prepara a consulta uma vez por digitação. As listas com índice já guardam o texto normalizado.
  function filtroBusca(consulta, indexado = false) {
    const termos = normalizarBusca(consulta).split(/[\s,;:·()\/\p{Pd}]+/u).filter(Boolean);
    if (!termos.length) return null;
    return valor => {
      const texto = indexado ? valor : normalizarBusca(valor);
      return termos.every(termo => texto.includes(termo));
    };
  }
  // Cada lista pertence a uma abertura da tela. A identidade é o próprio
  // objeto, nunca um ID que possa se repetir em outra conta.
  function listaFiltravel(destino, criar) {
    const elementos = new WeakMap();
    return (itens, vazio, atualizar) => {
      if (!itens.length) {
        destino.innerHTML = vazio;
        return;
      }
      const ordem = itens.map(item => {
        if (!elementos.has(item)) elementos.set(item, criar(item));
        const elemento = elementos.get(item);
        atualizar?.(elemento, item);
        return elemento;
      });
      const manter = new Set(ordem);
      for (const filho of Array.from(destino.children)) {
        if (!manter.has(filho)) filho.remove();
      }
      // Não desconectar controles que continuam na mesma posição.
      let proximo = destino.firstElementChild;
      for (const elemento of ordem) {
        if (elemento === proximo) proximo = proximo.nextElementSibling;
        else destino.insertBefore(elemento, proximo);
      }
    };
  }

  const avatar = (e) => (String(e).startsWith("data:image/") ? `style="background-image:url('${escapar(e)}')"` : "");
  const iconesRecursos = { pv: '<i class="ico-pv"></i>', pe: '<i class="ico-pe"></i>', san: '<i class="ico-san"></i>' };
  let sequencia = 0;
  function proximoId() {
    return ++sequencia;
  }

  // Retângulos e eventos usam pixels da janela. As transformações e a
  // rolagem dos cartões usam pixels locais da coluna redimensionada.
  function escala(elemento) {
    if (elemento.currentCSSZoom) return elemento.currentCSSZoom;
    const coluna = elemento.closest("#app > section");
    return coluna ? parseFloat(getComputedStyle(coluna).zoom) || 1 : 1;
  }
  function areaVisivel() {
    const tela = window.visualViewport;
    const topo = tela?.offsetTop || 0;
    const esquerda = tela?.offsetLeft || 0;
    const altura = tela?.height || innerHeight;
    const largura = tela?.width || innerWidth;
    return { topo, esquerda, altura, largura, fundo: topo + altura, direita: esquerda + largura };
  }
  return {
    buscar, escapar, normalizarBusca, filtroBusca, listaFiltravel, novoId, proximoId, escala, areaVisivel, avatar, iconesRecursos,
  };
}

function montarSeletoresFicha({ util }) {
  const configuracoes = {};
  let sequencia = 0;
  let aberto = null;
  function criar({
    key: e,
    val: a,
    options: o,
    variant: t = "csel-box",
    placeholder: r = "Selecionar...",
    allLabel = null,
    onPick: s = null,
    label: i = "",
  }) {
    let n = "cs_" + ++sequencia,
      c = o.map((Q) => (typeof Q == "object" ? Q : { val: Q, label: String(Q) })),
      l = c.find((Q) => String(Q.val) === String(a)),
      u = l ? l.label : a ? String(a) : r;
    const config = { key: e, val: a, normOpts: c, onPick: s, label: i };
    if (allLabel) {
      c.unshift({ val: "", label: allLabel });
      config.multi = { selected: new Set(), all: false, placeholder: r, label: i };
    }
    configuracoes[n] = config;
    const nomeAcessivel = allLabel ? i + ", " + u : i + " atual: " + u;
    let f = `<span class="csel-val">${util.escapar(u)}</span><span class="csel-arrow">&#9662;</span>`;
    return `
  <div class="csel ${t}" data-csel="${n}"${e ? ` data-field="${util.escapar(e)}"` : ""}>
    <button type="button" class="csel-btn" data-a="csel" data-i="${n}" aria-haspopup="listbox" aria-controls="cselMenu" aria-expanded="false"${i ? ` aria-label="${util.escapar(nomeAcessivel)}"` : ""}>
      ${e === "nex" ? `<span class="nex-chip">${f}</span>` : f}
    </button>
  </div>`;
  }
  function menu() {
    let e = util.buscar("#cselMenu");
    return (
      e ||
        ((e = document.createElement("div")),
        (e.className = "csel-menu"),
        (e.id = "cselMenu"),
        e.setAttribute("role", "listbox"),
        e.setAttribute("aria-label", "Opções"),
        document.body.appendChild(e)),
      e
    );
  }
  function fechar() {
    let e = util.buscar("#cselMenu");
    if (e?.hasAttribute("aria-multiselectable")) {
      e.removeAttribute("aria-multiselectable");
      e.setAttribute("aria-label", "Opções");
      e.replaceChildren();
    }
    (e && e.parentElement !== document.body && document.body.appendChild(e),
      e && (e.inert = true, e.classList.remove("show")),
      document.querySelectorAll(".csel.open").forEach((a) => {
        (a.classList.remove("open"), a.querySelector(".csel-btn")?.setAttribute("aria-expanded", "false"));
      }),
      (aberto = null));
  }
  function opcaoMarcada(config, opcao) {
    const multi = config.multi;
    if (!multi) return String(opcao.val) === String(config.val);
    return opcao.val === "" ? multi.all : multi.selected.has(opcao.val);
  }
  function textoOpcao(opcao, marcada) {
    const resumo = opcao.resumo ? `<small>${util.escapar(opcao.resumo)}</small>` : "";
    return `<span>${util.escapar(opcao.label)}${resumo}</span>${marcada ? '<span aria-hidden="true">✓</span>' : ""}`;
  }
  function alternarOpcao(id, config, valor) {
    const botao = document.querySelector(`[data-csel="${id}"] .csel-btn`);
    if (!botao || aberto !== id) return fechar();
    const { multi, normOpts } = config;
    // Marcar cada nome individualmente mantém o envio restrito a esses IDs.
    if (valor === "") {
      multi.all = !multi.all;
      multi.selected = new Set(multi.all ? normOpts.slice(1).map(o => o.val) : []);
    } else {
      multi.all = false;
      if (!multi.selected.delete(valor)) multi.selected.add(valor);
    }
    menu().querySelectorAll(".csel-opt").forEach((el, indice) => {
      const opcao = normOpts[indice];
      const marcada = opcaoMarcada(config, opcao);
      if (el.classList.contains("sel") === marcada) return;
      el.classList.toggle("sel", marcada);
      el.setAttribute("aria-selected", String(marcada));
      el.innerHTML = textoOpcao(opcao, marcada);
    });
    const nomes = normOpts.filter(o => multi.selected.has(o.val)).map(o => o.label);
    const resumo = multi.all ? normOpts[0].label : nomes.length > 2
      ? nomes.length + " selecionados" : nomes.join(", ") || multi.placeholder;
    botao.querySelector(".csel-val").textContent = resumo;
    botao.setAttribute("aria-label", multi.label + ", " + (multi.all ? resumo : nomes.join(", ") || resumo));
    botao.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function abrir(e, a) {
    let o = menu();
    if (aberto === e && o.classList.contains("show")) {
      fechar();
      return;
    }
    fechar();
    let t = configuracoes[e];
    if (!t || !a) return;
    aberto = e;
    a.closest(".csel")?.classList.add("open");
    a.setAttribute("aria-expanded", "true");
    t.rolagemJanela = a.closest(".dlg-body")?.scrollTop;
    t.rolagemArquivo = a.closest("#archive")?.scrollTop;
    o.classList.toggle("opcoes-classe", t.key === "classe");
    o.setAttribute("aria-label", t.label || "Opções");
    if (t.multi) {
      t.multi.rolagemPortal = util.buscar("#portal").scrollTop;
      o.setAttribute("aria-multiselectable", "true");
      o.setAttribute("aria-label", t.multi.label);
    }
    o.innerHTML = t.normOpts.map(m => {
      const marcada = opcaoMarcada(t, m);
      return `<button type="button" role="option" aria-selected="${marcada}" class="csel-opt ${marcada ? "sel" : ""}" data-a="cselopt" data-i="${e}" data-l="${util.escapar(m.val)}">
        ${textoOpcao(m, marcada)}
      </button>`;
    }).join("");
    o.inert = false;
    o.classList.add("show");
    let r = document.querySelector("#dlg[open], #cpDlg[open]");
    r
      ? o.parentElement !== r && r.appendChild(o)
      : o.parentElement !== document.body && document.body.appendChild(o);
    const tamanho = Math.max(...t.normOpts.map(m => String(m.label).length));
    o.classList.toggle("csel-perfil", a.closest(".id-fields") !== null);
    o.classList.toggle("csel-compact", !t.multi && tamanho <= 6);
    o.classList.toggle("csel-medium", !t.multi && tamanho > 6 && tamanho <= 14);
    posicionar();
    let g = o.querySelector(".sel");
    o.scrollTop = g ? Math.max(0, g.offsetTop - o.clientHeight / 2) : 0;
  }
  function posicionar() {
    if (aberto == null) return;
    const botao = util.buscar(`[data-csel="${aberto}"] .csel-btn`);
    if (!botao?.getClientRects().length) return fechar();
    const lista = menu(), campo = botao.getBoundingClientRect(), tela = util.areaVisivel();
    if (campo.bottom <= tela.topo || campo.top >= tela.fundo) return fechar();
    const limite = Math.max(0, tela.largura - 16);
    Object.assign(lista.style, {
      width: configuracoes[aberto].multi ? campo.width + "px" : "max-content",
      minWidth: Math.min(campo.width, limite) + "px",
      maxWidth: limite + "px",
    });
    const largura = Math.min(limite, Math.max(lista.offsetWidth, campo.width));
    const centralizar = botao.closest(".sk-attr-wrap, .inv-pat");
    let esquerda = campo.left;
    if (centralizar) esquerda += (campo.width - largura) / 2;
    else if (botao.closest("#archiveSort")) esquerda = campo.right - largura;
    const acima = campo.top - tela.topo - 14;
    const abaixo = tela.fundo - campo.bottom - 14;
    const subir = acima > abaixo && (botao.closest(".pf") || abaixo < 216);
    Object.assign(lista.style, {
      width: largura + "px",
      left: Math.max(tela.esquerda + 8, Math.min(esquerda, tela.direita - largura - 8)) + "px",
      maxHeight: Math.max(0, Math.min(280, subir ? acima : abaixo)) + "px",
      transformOrigin: subir ? "center bottom" : "center top",
      top: subir ? "auto" : campo.bottom + 4 + "px",
      bottom: subir ? innerHeight - campo.top + 4 + "px" : "auto",
    });
  }
  function obter(e) {
    return configuracoes[e];
  }
  function limpar(e) {
    for (let a of e.querySelectorAll("[data-csel]")) {
      if (aberto === a.dataset.csel) fechar();
      delete configuracoes[a.dataset.csel];
    }
  }

  return {
    get aberto() { return aberto; }, criar, menu, fechar, alternarOpcao, abrir, posicionar, obter, limpar,
  };
}

function montarDialogosFicha({ atributos, condicoes, movimento, seletores, util, cabecalho }) {
  const quantidadeDados = (e) => Math.min(100, Math.max(1, Math.trunc(e > 0 ? e : 2 + Math.abs(e)) || 2)),
    dadosPericia = (e, a) => {
      let o = atributos.pericia(e, a).a;
      return (Number(a.attr[o]) || 0) - condicoes.penalidadeDados(o, e);
    };
  const observador =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver((e) => {
            for (let { target: a } of e)
              a.parentElement?.style.setProperty("--filters-height", a.offsetHeight + "px");
          }),
    seletorCatalogo = "#dlg.cat-dlg, #portal #panel.library",
    animacoesSaida = new WeakMap();
  function interromperSaida(e) {
    let a = animacoesSaida.get(e);
    if (a) {
      (animacoesSaida.delete(e), clearTimeout(a.timer), e.removeAttribute("inert"));
      for (let o of a.motions) o.playState !== "idle" && ((o.playbackRate = 1), o.finish());
    }
  }
  const nexNativeExit = CSS.supports("transition-behavior: allow-discrete") && CSS.supports("overlay: auto");
  function fechar(e) {
    if (!e.open || animacoesSaida.has(e)) return;
    if (nexNativeExit || !movimento.nexMotionEnabled() || !e.getAnimations) {
      e.close();
      return;
    }
    let a = e.getAnimations().filter((r) => ["sheet-in", "dlgIn", "rise"].includes(r.animationName));
    if (!a.length) {
      e.close();
      return;
    }
    let o = { motions: a };
    (animacoesSaida.set(e, o), e.setAttribute("inert", ""));
    let t = () => {
      animacoesSaida.get(e) === o &&
        (animacoesSaida.delete(e), clearTimeout(o.timer), e.open && e.close(), e.removeAttribute("inert"));
    };
    o.timer = setTimeout(t, 350);
    for (let r of a) r.reverse();
    Promise.allSettled(a.map((r) => r.finished)).then(t);
  }
  function cancelar(e) {
    !e.cancelable ||
      e.defaultPrevented ||
      !e.currentTarget.matches(seletorCatalogo) ||
      (e.preventDefault(), fechar(e.currentTarget));
  }
  const comandos = new Map();
  function registrar(e) {
    for (let [a, o] of Object.entries(e)) {
      if (comandos.has(a)) throw new Error("Comando repetido: " + a);
      comandos.set(a, o);
    }
  }
  function temAcao(e) {
    return comandos.has(e);
  }
  function executar(e, ...a) {
    return comandos.get(e)(...a);
  }
  let confirmar;
  function abrir(e, a, o, t = {}) {
    (observador?.disconnect(), seletores.fechar());
    let r = util.buscar("#dlg");
    (interromperSaida(r), seletores.limpar(r), delete r.dataset.loadForm);
    const swap = r.open && r.dataset.title !== e;
    let s = r.open && r.dataset.title === e,
      i = (s && r.querySelector(".dlg-body")?.scrollTop) || 0,
      n =
        s &&
        r.querySelector(":is(.cfg-tab-btn, .theme-pill, .seg-btn, .chk-pill, .bg-sw)[data-a]:focus-visible")?.dataset;
    ((r.dataset.title = e),
      (r.innerHTML = `
    <header class="dlg-head">
      <h3 id="dialogTitle">${e}</h3>
      <button type="button" class="dlg-x" data-a="close" aria-label="Fechar janela">${cabecalho.icone("close")}</button>
    </header>
    <div class="dlg-body">${a}</div>
    ${
      t.catalog
        ? '<span class="catalog-notice" role="status"></span>'
        : `
    <footer class="dlg-foot">
      <button type="button" data-a="close">${t.closeLabel || (o ? "Cancelar" : "Fechar")}</button>
      ${o ? `<button type="button" data-a="ok" class="primary${t.danger ? " danger" : ""}">${t.okLabel || "Salvar"}</button>` : ""}
    </footer>`
    }`),
      (confirmar = o),
      r.classList.toggle("is-danger", !!t.danger),
      r.classList.toggle("is-sm", t.size === "sm"),
      r.classList.toggle("cat-dlg", !!t.catalog),
      r.classList.remove("hub-dlg"),
      r.open || r.showModal());
    let c = r.querySelector(".dlg-body");
    if (swap && t.direcao) movimento.animarAba(c, 12 * t.direcao);
    else if (swap) movimento.nexEnterList(c);
    (c && (c.scrollTop = i),
      n &&
        Array.from(r.querySelectorAll("button[data-a]"))
          .find(({ dataset: u }) => u.a === n.a && u.i === n.i && u.l === n.l)
          ?.focus({ preventScroll: !0 }));
  }
  function escolherCriacao(guia, livre) {
    const { icone } = cabecalho;
    const opcao = (id, simbolo, titulo, texto) => `
      <button type="button" class="pf-opcao" id="primeira-${id}">
        ${icone(simbolo)}<span><b>${titulo}</b><small>${texto}</small></span>${icone("arrow")}
      </button>`;
    abrir("Primeira ficha", `
      <div class="pf">
        <h4>Como quer criar seu personagem?</h4>
        ${opcao("guia", "guia", "Criação guiada", "Siga o passo a passo.")}
        ${opcao("livre", "new", "Criação livre", "Preencha na ordem que quiser.")}
        <p>Nas próximas fichas, você vai direto para a criação livre.</p>
      </div>`, null, { closeLabel: "Cancelar", direcao: -1 });
    const janela = util.buscar("#dlg");
    const guiada = janela.querySelector("#primeira-guia");
    guiada.onclick = guia;
    janela.querySelector("#primeira-livre").onclick = livre;
    guiada.focus({ preventScroll: true });
  }
  function confirmacao(e) {
    return `<p class="dlg-confirm">${e}</p>`;
  }
  (() => {
    let e = util.buscar("#dlg"),
      a = !1;
    (e.addEventListener("pointerdown", (o) => {
      a = o.target === e;
    }),
      e.addEventListener("click", (o) => {
        const fundo = a && o.target === e && !confirmar;
        a = false;
        if (!temAcao("close")) {
          if (fundo || o.target.closest('[data-a="close"]')) fechar(e);
        } else if (fundo) executar("close");
      }));
  })();

  return {
    quantidadeDados, dadosPericia, observador, seletorCatalogo, interromperSaida, fechar, cancelar,
    escolherCriacao, registrar, temAcao, executar, get confirmar() { return confirmar; }, abrir, confirmacao,
  };
}
