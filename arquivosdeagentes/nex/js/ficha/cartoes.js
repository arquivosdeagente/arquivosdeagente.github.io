function montarCartoesFicha({ estado, util, sessao, atualizacao, dialogos }) {
  const seta = '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
  const seletorSeta = ".xp-chev,.rit-chev";
  const controles = seletorSeta + ",.org-x";
  const revelacoes = new WeakMap();
  // Cartões gerados pela classe ou trilha não possuem um objeto salvo na ficha.
  const geradosAbertos = new Set();
  let itensAbertos = new WeakSet();

  function limpar() {
    itensAbertos = new WeakSet();
    geradosAbertos.clear();
  }

  function itemDoCartao(elemento) {
    const { org, oi } = elemento.dataset;
    return org ? estado.fichaAtual()[org]?.[Number(oi)] : null;
  }

  function exibirDetalhes(elemento, aberto) {
    elemento.classList.toggle("xp-open", aberto);
    elemento.querySelector(":scope > .xp-body").inert = !aberto;
    if (elemento.classList.contains("rit-card")) elemento.classList.toggle("open", aberto);
    const controle = elemento.querySelector(".preview-toggle," + seletorSeta);
    controle.classList.toggle("xp-on", aberto);
    controle.setAttribute("aria-expanded", String(aberto));
    if (!controle.matches(".preview-toggle")) {
      const nome = elemento.querySelector(".xp-head :is(h3,h4)").textContent.trim();
      controle.setAttribute("aria-label", (aberto ? "Ocultar detalhes de " : "Mostrar detalhes de ") + nome);
    }
  }

  function envolver(classe, ...filhos) {
    const div = document.createElement("div");
    div.className = classe;
    div.append(...filhos);
    return div;
  }

  function sincronizar(painel) {
    for (const elemento of painel.querySelectorAll(".wp-card,.inv-card.item-card,.rit-card,.hab2,.anot-card")) {
      if (elemento.classList.contains("xp-card")) continue;
      const topo = elemento.querySelector(":scope > :is(.wp-top,.inv-card-top,.rit-main,.hab2-top,.item-top)");
      if (!topo) continue;
      const gaveta = elemento.querySelector(":scope > .rit-drawer");
      const corpo = gaveta || document.createElement("div");
      corpo.classList.add("xp-body");
      corpo.id = "details-" + util.proximoId();
      const extras = topo.querySelectorAll(".inv-chips,.hab2-tags,.rit-rolls");
      const detalhes = gaveta ? [...gaveta.children] :
        [...elemento.children].filter(filho => filho !== topo && !filho.matches(".org-x"));
      corpo.replaceChildren(envolver("xp-in", envolver("xp-pad", ...extras, ...detalhes)));
      topo.after(corpo);
      topo.classList.add("xp-head");
      const controle = topo.querySelector(".rit-chev") || document.createElement("button");
      controle.type = "button";
      controle.setAttribute("aria-controls", corpo.id);
      if (!controle.parentNode) {
        controle.className = "xp-chev";
        topo.append(controle);
      }
      controle.innerHTML = seta;
      elemento.classList.add("xp-card");
      const item = itemDoCartao(elemento);
      if (item) {
        controle.title = "Toque para abrir ou segure para remover";
        exibirDetalhes(elemento, itensAbertos.has(item));
      } else {
        const { classe, trilha } = estado.fichaAtual();
        elemento.dataset.cardKey = [classe, trilha, topo.querySelector("h3,h4").textContent.trim()].join("/");
        exibirDetalhes(elemento, geradosAbertos.has(elemento.dataset.cardKey));
      }
    }
  }

  function alternarDetalhes(elemento) {
    const aberto = !elemento.classList.contains("xp-open");
    const item = itemDoCartao(elemento);
    const chave = item || elemento.dataset.cardKey;
    const conjunto = item ? itensAbertos : geradosAbertos;
    if (chave) {
      if (aberto) conjunto.add(chave);
      else conjunto.delete(chave);
    }
    const painel = elemento.closest(".panel-scroll,.dlg-body");
    revelacoes.get(painel)?.abort();
    exibirDetalhes(elemento, aberto);
    if (aberto && painel) revelarNoPainel(elemento, painel);
  }

  // Interação manual ou outra abertura cancela a rolagem pendente do painel.
  function revelarNoPainel(elemento, painel) {
    const tarefa = new AbortController();
    revelacoes.set(painel, tarefa);
    const cancelar = () => tarefa.abort();
    for (const tipo of ["pointerdown", "wheel", "touchmove", "keydown"])
      document.addEventListener(tipo, cancelar, { passive: true, capture: true, signal: tarefa.signal });
    tarefa.signal.addEventListener("abort", () => revelacoes.delete(painel), { once: true });
    const corpo = elemento.querySelector(":scope > .xp-body");
    // Acompanhar a borda do cartão enquanto ele cresce evita uma segunda
    // animação de rolagem. Sem transição, basta medir uma vez.
    function acompanhar() {
      if (tarefa.signal.aborted) return;
      if (!elemento.isConnected || !elemento.classList.contains("xp-open") ||
          !elemento.offsetHeight || painel.closest("[inert]")) return cancelar();
      const area = painel.getBoundingClientRect();
      const caixa = elemento.getBoundingClientRect();
      const zoom = util.escala(painel);
      const folga = Math.max(0, (area.height - caixa.height) / zoom);
      const delta = Math.min(
        (caixa.top - area.top) / zoom - Math.min(4, folga / 2),
        (caixa.bottom - area.bottom) / zoom + Math.min(1, folga / 2),
      );
      if (caixa.bottom > area.bottom && delta > 1) {
        painel.scrollBy({ top: delta, behavior: "instant" });
      }
      const expandindo = corpo?.getAnimations?.().some(m =>
        m.transitionProperty === "grid-template-rows" && m.playState === "running");
      if (expandindo) requestAnimationFrame(acompanhar);
      else cancelar();
    }
    requestAnimationFrame(acompanhar);
  }

  function remover(elemento, item) {
    const ficha = estado.fichaAtual();
    const { org } = elemento.dataset;
    const lista = ficha?.[org];
    if (!elemento.isConnected || !Array.isArray(lista)) return;
    const indice = lista.indexOf(item);
    if (indice < 0) return;
    lista.splice(indice, 1);
    if (org === "arm" && ficha.favArm === item.n && !lista.some(arma => arma.n === item.n)) ficha.favArm = "";
    sessao.salvar();
    atualizacao.renderizar();
  }

  function mostrarRemocao(elemento, botao) {
    const controle = elemento.querySelector(seletorSeta);
    if (controle) {
      const caixa = elemento.getBoundingClientRect();
      const rect = controle.getBoundingClientRect();
      const zoom = util.escala(elemento);
      botao.style.setProperty("--remove-x", (rect.left + rect.width / 2 - caixa.left) / zoom - elemento.clientLeft + "px");
      botao.style.setProperty("--remove-y", (rect.top + rect.height / 2 - caixa.top) / zoom - elemento.clientTop + "px");
    }
    elemento.classList.add("xp-xshow");
    botao.classList.add("holding");
  }

  function ativarControles() {
    let pressao = null;
    let ignorarClique = null;
    function cancelar(evento) {
      if (!pressao || (evento?.pointerId != null && pressao.id !== evento.pointerId)) return;
      clearTimeout(pressao.mostrar);
      clearTimeout(pressao.apagar);
      pressao.elemento.classList.remove("xp-xshow");
      pressao.botao.classList.remove("holding");
      pressao = null;
    }
    document.addEventListener("pointerdown", evento => {
      cancelar();
      ignorarClique = null;
      const controle = evento.target.closest(controles);
      const elemento = controle?.closest("#app [data-org]");
      if (!elemento || !evento.isPrimary || evento.button !== 0) return;
      evento.stopPropagation();
      const botao = elemento.querySelector(".org-x");
      const item = itemDoCartao(elemento);
      if (!botao || !item) return;
      pressao = { elemento, botao, id: evento.pointerId, x: evento.clientX, y: evento.clientY };
      pressao.mostrar = setTimeout(() => {
        ignorarClique = elemento;
        mostrarRemocao(elemento, botao);
      }, controle === botao ? 0 : 350);
      pressao.apagar = setTimeout(() => {
        cancelar();
        remover(elemento, item);
      }, controle === botao ? 700 : 850);
    }, true);
    document.addEventListener("pointermove", evento => {
      if (pressao && Math.hypot(pressao.x - evento.clientX, pressao.y - evento.clientY) > 12) cancelar(evento);
    }, true);
    for (const tipo of ["pointerup", "pointercancel"]) document.addEventListener(tipo, cancelar, true);
    window.addEventListener("blur", cancelar);
    document.addEventListener("visibilitychange", cancelar);
    document.addEventListener("contextmenu", evento => {
      if (evento.target.closest(controles)) evento.preventDefault();
    });
    document.addEventListener("click", evento => {
      if (evento.defaultPrevented) return;
      const alvo = evento.target;
      const previa = alvo.closest(".preview-toggle");
      if (previa) return alternarDetalhes(previa.closest(".preview-card"));
      const elemento = alvo.closest(".xp-head")?.closest(".xp-card");
      if (!elemento) return;
      if (!alvo.closest(seletorSeta) &&
          (alvo.closest("button,input,a,select,[data-a]") || !window.getSelection()?.isCollapsed)) return;
      if (elemento !== ignorarClique || evento.detail === 0) alternarDetalhes(elemento);
      ignorarClique = null;
    });
    document.addEventListener("keydown", evento => {
      if (evento.key !== "Delete" || !evento.target.matches(controles)) return;
      const elemento = evento.target.closest("[data-org]");
      const item = elemento && itemDoCartao(elemento);
      if (!item) return;
      evento.preventDefault();
      const nota = elemento.dataset.org === "anot";
      const acao = nota ? "Excluir" : "Remover";
      dialogos.abrir(nota ? "Excluir anotação?" : "Remover da ficha?",
        dialogos.confirmacao(`${acao} “${util.escapar(item.n)}”?`), () => remover(elemento, item),
        { danger: true, okLabel: acao, size: "sm" });
    });
  }

  const icones = {
    Energia: "assets/element-energia.png",
    Morte: "assets/element-morte.png",
    Sangue: "assets/element-sangue.png",
    Conhecimento: "assets/element-conhecimento.png",
    Medo: "assets/element-medo.png",
  };
  function elementSymbol(element, label = false, extraClass = "") {
    const accessibility = label ? `role="img" aria-label="${util.escapar(element)}"` : 'aria-hidden="true"';
    return `<span class="element-symbol ${extraClass}" ${accessibility} style="mask-image:url('${icones[element]}')"></span>`;
  }

  function botao({ a, i = "", l = "", label = "Usar", sub, low, disabled, title, extra = "", cls }) {
    const dados = `${i !== "" ? ` data-i="${i}"` : ""}${l !== "" ? ` data-l="${l}"` : ""}${extra}`;
    const classe = "use-btn" + (cls ? " " + cls : "") + (low ? " low" : "");
    const atributos = (low ? ' aria-disabled="true"' : "") + (disabled ? " disabled" : "") +
      (title ? ` title="${util.escapar(title)}"` : "");
    return `<button type="button" class="${classe}" data-a="${a}"${dados}${atributos}><b>${util.escapar(label)}</b>${sub ? `<em>${util.escapar(sub)}</em>` : ""}</button>`;
  }

  function lista(botoes) {
    if (!botoes.length) return "";
    return `<div class="cast-grid use-grid" style="--n:${Math.min(botoes.length, 3)}" role="group" aria-label="Usar">${botoes.join("")}</div>`;
  }

  function cartao({ title, tags = [], desc = "", mid = "", btns = [] }) {
    return `<article class="hab2 ${btns.length ? "ativa" : "passiva"}">
      <div class="hab2-top">
        <div class="hab2-tit">
          <h4>${util.escapar(title)}</h4>
          <div class="hab2-tags">${tags.map(([nome, classe]) => `<span class="hab2-tag ${classe || ""}">${util.escapar(nome)}</span>`).join("")}</div>
        </div>
      </div>
      <div class="hab2-desc">${util.escapar(desc)}</div>
      ${mid}
      ${lista(btns)}
    </article>`;
  }

  return {
    seta, limpar, sincronizar, ativarControles, marcar: item => itensAbertos.add(item), elementSymbol, botao, lista, cartao,
  };
}
