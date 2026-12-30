window.nexTxt = function (valor) {
  const chave = "nex-texto";
  const estilo = document.documentElement.style;
  if (valor) {
    try { localStorage.setItem(chave, valor); } catch {}
  } else {
    try { valor = localStorage.getItem(chave); } catch {}
    valor ||= estilo.getPropertyValue("--txt") || "1";
  }
  estilo.setProperty("--txt", valor);
  return valor;
};
nexTxt();

// Campos editáveis também recebem :focus-visible por clique ou toque.
// Marcar só o campo acionado preserva o foco por teclado e por script.
document.addEventListener("pointerdown", evento => {
  const campo = evento.target.closest?.('input:not([type=checkbox], [type=radio], [type=range], [type=file], [type=color]), textarea, [contenteditable=true]');
  if (!campo || campo.disabled || evento.button !== 0) return;
  campo.setAttribute("data-foco-direto", "");
}, true);
function limparFocoDireto(evento) {
  evento.target.removeAttribute?.("data-foco-direto");
}
document.addEventListener("focusout", limparFocoDireto, true);
document.addEventListener("pointercancel", limparFocoDireto, true);
document.addEventListener("pointerup", evento => {
  if (evento.target.hasAttribute?.("data-foco-direto")) {
    requestAnimationFrame(() => {
      if (!evento.target.matches(":focus")) limparFocoDireto(evento);
    });
  }
}, true);

/* Em celular/tablet, o teclado encolhe a janela e o navegador passa a achar que está deitado.
   Com o aparelho em pé, as regras de orientação continuam valendo como "em pé". */
(function () {
  const toque = matchMedia("(pointer: coarse)");
  const folhas = new WeakMap();
  window.nexRetrato = function () {
    if (!toque.matches) return false;
    const orientacao = screen.orientation?.type;
    if (orientacao) return orientacao.startsWith("portrait");
    return typeof window.orientation === "number" && window.orientation % 180 === 0;
  };
  // Indexar uma vez, inclusive @media aninhadas. O foco e o teclado
  // não mudam a orientação física do aparelho.
  function indexar(regras, lista) {
    for (const regra of regras) {
      const original = regra.media?.mediaText;
      if (original?.includes("orientation")) {
        const retrato = original
          .replace(/\(orientation:\s*landscape\)/g, "(max-width: 0px)")
          .replace(/\(orientation:\s*portrait\)/g, "(min-width: 0px)");
        if (retrato !== original) lista.push({ regra, original, retrato });
      }
      if (regra.cssRules) indexar(regra.cssRules, lista);
    }
  }
  function aplicarFolha(folha, emRetrato) {
    let lista = folhas.get(folha);
    if (!lista) {
      if (!emRetrato) return;
      lista = [];
      try {
        indexar(folha.cssRules, lista);
      } catch { return; } // Folha externa sem acesso via CSSOM.
      folhas.set(folha, lista);
    }
    for (const { regra, original, retrato } of lista) {
      const texto = emRetrato ? retrato : original;
      if (regra.media.mediaText !== texto) regra.media.mediaText = texto;
    }
  }
  const paisagem = matchMedia("(orientation: landscape)");
  let anterior;
  function aplicar() {
    // Só percorrer as folhas se a janela e a orientação física discordarem.
    const emRetrato = nexRetrato() && paisagem.matches;
    if (anterior === emRetrato) return;
    anterior = emRetrato;
    for (const folha of document.styleSheets) aplicarFolha(folha, emRetrato);
  }
  addEventListener("pageshow", aplicar);
  document.addEventListener("DOMContentLoaded", aplicar);
  document.addEventListener("load", ({ target }) => {
    if (target.sheet && anterior) aplicarFolha(target.sheet, true);
  }, true);
  toque.addEventListener?.("change", aplicar);
  addEventListener("orientationchange", aplicar);
  addEventListener("resize", aplicar);
  if (screen.orientation && screen.orientation.addEventListener)
    screen.orientation.addEventListener("change", aplicar);
})();

// Preferências do navegador, independentes dos temas salvos nas fichas.
(() => {
  const raiz = document.documentElement;
  const opcoes = [
    ["contraste", "Alto contraste", "Realça textos e bordas e oculta o fundo decorativo."],
    ["fonte", "Fonte simples", "Usa letras sem serifa nos títulos e textos."],
  ];
  for (const [nome] of opcoes) {
    let ativa = nome === "contraste" && matchMedia("(prefers-contrast: more)").matches;
    try {
      const salva = localStorage.getItem("nex-" + nome);
      if (salva !== null) ativa = salva === "1";
    } catch {}
    raiz.classList.toggle("leitura-" + nome, ativa);
  }

  // O HTML usa fonte do sistema até a leitura das preferências. O CSS solicita os demais pesos conforme o texto visível.
  if (!raiz.classList.contains("leitura-fonte")) {
    for (const nome of ["special-elite", "courier-prime"]) {
      const link = document.createElement("link");
      link.rel = "preload";
      link.as = "font";
      link.type = "font/woff2";
      link.crossOrigin = "anonymous";
      link.href = "nex/fontes/" + nome + ".woff2";
      document.head.append(link);
    }
  }

  window.nexLeitura = (local) => `<fieldset class="leitura">
    <legend>Acessibilidade visual</legend>
    ${opcoes.map(([nome, titulo, ajuda]) => `
      <label>
        <span><strong>${titulo}</strong><small id="ajuda-${local}-${nome}">${ajuda}</small></span>
        <input type="checkbox" role="switch" data-leitura="${nome}" aria-label="${titulo}" aria-describedby="ajuda-${local}-${nome}"
          ${raiz.classList.contains("leitura-" + nome) ? "checked" : ""}>
        <i class="sw" aria-hidden="true"></i>
      </label>`).join("")}
  </fieldset>`;

  document.addEventListener("change", ({ target }) => {
    const nome = target.dataset.leitura;
    if (!nome || !opcoes.some(([chave]) => chave === nome)) return;
    raiz.classList.toggle("leitura-" + nome, target.checked);
    try {
      localStorage.setItem("nex-" + nome, target.checked ? "1" : "0");
    } catch {}
  });
})();
