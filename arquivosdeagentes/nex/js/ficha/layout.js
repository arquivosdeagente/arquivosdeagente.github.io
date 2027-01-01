// Único responsável pela grade, rolagem e área visível da ficha.
function montarLayoutFicha({ estado, util, seletores, fundos }) {
  const rolagemPorColuna = new Map();
  function areaRolavel(e) {
    return e.querySelector(".panel-scroll, .sk-scroll") || e;
  }
  function guardarRolagem() {
    for (let e of document.querySelectorAll("#app > section"))
      e.offsetHeight && rolagemPorColuna.set(e.dataset.position, areaRolavel(e).scrollTop);
  }
  function restaurarRolagem() {
    for (let e of document.querySelectorAll("#app > section"))
      e.offsetHeight && (areaRolavel(e).scrollTop = rolagemPorColuna.get(e.dataset.position) ?? 0);
  }
  function sincronizarSecao() {
    const palco = util.buscar(".stage");
    const menu = util.buscar("#pnav");
    const { pSec } = estado.navegacao();
    const secao = palco.dataset.view === "dual" && pSec === "left" ? "right" : pSec;
    if (palco.dataset.section !== secao) palco.dataset.section = secao;
    if (menu.dataset.sec !== secao) menu.dataset.sec = secao;
    for (const botao of menu.querySelectorAll("button")) {
      const ativa = botao.dataset.i === secao;
      botao.classList.toggle("on", ativa);
      if (ativa && botao.getAttribute("aria-current") !== "page") botao.setAttribute("aria-current", "page");
      if (!ativa) botao.removeAttribute("aria-current");
      util.buscar("#app > .col-" + botao.dataset.i)?.classList.toggle("p-active", ativa);
    }
  }
  function ajustarNotas() {
    // Medir antes de escrever. O botão pode voltar a ser necessário após girar a tela.
    const botoes = [];
    for (const texto of document.querySelectorAll("#app .anot-desc.clamp:not(.has-img)")) {
      const botao = texto.nextElementSibling;
      if (!botao?.classList.contains("anot-more") || texto.offsetParent === null) continue;
      const oculto = texto.scrollHeight <= texto.clientHeight + 1;
      if (botao.hidden !== oculto) botoes.push({ botao, oculto });
    }
    for (const { botao, oculto } of botoes) botao.hidden = oculto;
  }
  function limparRolagem() {
    rolagemPorColuna.clear();
  }
  // Preferência do dispositivo. O percentual é relativo ao ajuste automático.
  const escalaPaisagem = {
    min: 80, max: 150, passo: 5,
    valor: 100,
    aplicar(valor) {
      if (!Number.isInteger(valor) || valor < this.min || valor > this.max || valor % this.passo !== 0) return;
      this.valor = valor;
      document.documentElement.style.setProperty("--escala-paisagem", String(valor / 100));
    },
    salvar() {
      try { localStorage.setItem("nex-escala-paisagem", String(this.valor)); } catch {}
    },
  };
  try { escalaPaisagem.aplicar(Number(localStorage.getItem("nex-escala-paisagem"))); } catch {}

  function atualizarColunas(modo) {
    const stage = util.buscar(".stage");
    if (!stage) return;
    const largura = document.documentElement.clientWidth;
    const horizontal = largura > innerHeight && !nexRetrato();
    const paisagem = horizontal && innerHeight <= 560;
    const tresColunas = paisagem || (largura >= 1050 && (modo === "paisagem" || horizontal));
    const vista = modo === "retrato" ? "single" :
      tresColunas ? "triple" : largura < 700 ? "single" : "dual";
    if (stage.dataset.view === vista) return;
    guardarRolagem();
    stage.dataset.view = vista;
    sincronizarSecao();
    restaurarRolagem();
  }

  const viewport = window.visualViewport;
  let ajustePendente = null;
  let layoutPendente = false;

  let larguraBase = innerWidth;
  let alturaBase = innerHeight;
  let alturaAnterior = 0;
  let focoPendente = false;

  function campoAtivo() {
    const campo = document.activeElement;
    return campo?.matches('input:not([readonly], [type="range"], [type="checkbox"], [type="radio"], [type="file"], [type="button"], [type="submit"], [type="color"]), textarea:not([readonly]), [contenteditable="true"]') ? campo : null;
  }

  function ajustarAltura() {
    if (!util.buscar(".stage")) return;
    const estilo = document.documentElement.style;
    if (!viewport || Math.abs(viewport.scale - 1) > 0.01 || viewport.height < 1) {
      document.documentElement.removeAttribute("data-teclado");
      alturaAnterior = 0;
      estilo.removeProperty("--visible-top");
      estilo.removeProperty("--visible-height");
      estilo.removeProperty("--keyboard-inset");
      return;
    }
    const { height, offsetTop } = viewport;
    // Alguns navegadores reduzem a janela inteira, outros só a área visível.
    const campo = campoAtivo();
    if (innerWidth !== larguraBase || !campo || innerHeight > alturaBase) {
      larguraBase = innerWidth;
      alturaBase = innerHeight;
    }
    const aberto = innerHeight - height > 80 ||
      (campo && matchMedia("(pointer: coarse)").matches && alturaBase - height > 80);
    const raiz = document.documentElement;
    const modo = aberto ? (height < 260 ? "curto" : "aberto") : null;
    const mudou = raiz.getAttribute("data-teclado") !== modo;
    if (mudou) {
      if (modo) raiz.setAttribute("data-teclado", modo);
      else raiz.removeAttribute("data-teclado");
    }
    const teclado = Math.max(0, innerHeight - height - offsetTop);
    ajustarPropriedade(estilo, "--visible-top", Math.round(offsetTop) + "px");
    ajustarPropriedade(estilo, "--keyboard-inset", Math.round(teclado) + "px");
    ajustarPropriedade(estilo, "--visible-height", Math.floor(height) + "px");
    // Não disputar a rolagem manual quando só o deslocamento da tela muda.
    if (campo && aberto && (mudou || focoPendente || alturaAnterior !== height)) {
      const alvo = campo.closest(".res-row, .sk-row") || campo;
      alvo.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    }
    alturaAnterior = height;
    focoPendente = false;
  }
  function ajustarPropriedade(estilo, nome, valor) {
    if (estilo.getPropertyValue(nome) !== valor) estilo.setProperty(nome, valor);
  }
  // O teclado e a rotação podem disparar eventos da janela e da área visível juntos.
  function agendarAjuste() {
    if (ajustePendente !== null) return;
    ajustePendente = requestAnimationFrame(() => {
      ajustePendente = null;
      ajustarAltura();
      if (layoutPendente) {
        layoutPendente = false;
        const ficha = estado.fichaAtual();
        atualizarColunas(ficha.layoutMode);
        fundos.ajustarOrientacao();
        ajustarNotas();
      }
      seletores.posicionar();
    });
  }
  function atualizarLayout() {
    layoutPendente = true;
    if (seletores.aberto != null) seletores.fechar();
    agendarAjuste();
  }
  document.addEventListener("focusin", () => {
    if (!campoAtivo()) return;
    focoPendente = true;
    agendarAjuste();
  });
  document.addEventListener("focusout", agendarAjuste);
  viewport?.addEventListener("resize", agendarAjuste);
  viewport?.addEventListener("scroll", agendarAjuste, { passive: true });
  window.addEventListener("orientationchange", agendarAjuste);
  document.addEventListener("fullscreenchange", agendarAjuste);
  document.addEventListener("webkitfullscreenchange", agendarAjuste);
  window.addEventListener("pageshow", agendarAjuste);
  window.addEventListener("resize", atualizarLayout);
  screen.orientation?.addEventListener("change", atualizarLayout);

  return {
    guardarRolagem, restaurarRolagem, sincronizarSecao, ajustarNotas, limparRolagem,
    ajustarAltura, agendarAjuste, escalaPaisagem, atualizarColunas,
  };
}
