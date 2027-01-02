function montarCatalogosFicha({
  util, cartoes, ilustracoes, inventario, dialogos, movimento, equipamentos, regras, estado, poderes,
  rolagens, tipos, personagens, atributos, grimorio, biblioteca,
}) {
  function semResultados() {
    return '<div class="cb-empty" role="status">Nenhum resultado. Altere a busca ou os filtros.</div>';
  }

  function cartao({
    name: e,
    spaces = 0,
    badge: a = "",
    element: o = "",
    detail: t,
    action: r,
    i: s,
    group: i,
    owned: n,
    blocked: c,
    library: l,
    select: u = "",
  }) {
    let f = "details-" + util.proximoId(),
      Q = util.escapar(o ? e + " · " + o : e),
      g = a ? (o ? "Círculo " : "Categoria ") + util.escapar(a) + " " : "",
      m = o ? cartoes.elementSymbol(o, true, "preview-element") : "",
      h =
        r === "catadd"
          ? `<span class="preview-name">${ilustracoes.gearIcon(e, spaces)}<span class="gear-name">${util.escapar(e)}${inventario.gearRank(a)}</span></span>`
          : `${a ? `<span class="preview-badge">${util.escapar(a)}</span>` : ""}
    <span class="preview-name">${util.escapar(e)}</span>${m}`,
      A = `<button type="button" class="preview-toggle" aria-expanded="false"
    aria-label="Detalhes de ${r ? "" : g}${Q}" aria-controls="${f}">${r ? "" : h}${cartoes.seta}</button>`,
      P = i === "trilhas" ? "Usar" : "Adicionar",
      E = i === "trilhas" ? "na ficha" : "à ficha",
      p = r
        ? `<button type="button" class="preview-item" data-a="${r}" data-i="${util.escapar(s)}"
      ${i ? `data-l="${util.escapar(i)}"` : ""} ${c ? "disabled" : ""}
      aria-label="${c ? g + Q + " · " + util.escapar(c) : P + " " + g + Q + " " + E}">
      ${h}
      ${c ? `<span class="preview-state">${util.escapar(c)}</span>` : ""}
      ${r === "catadd" ? `<span class="preview-count">${n ? "×" + n : ""}</span>` : ""}
    </button>${A}`
        : A + u;
    return `<article class="preview-card${l ? " hb-card" : ""}${n ? " on" : ""}">
    <div class="preview-row">${p}</div>
    <div class="xp-body" id="${f}" inert><div class="xp-in"><div class="xp-pad">${t}</div></div></div>
  </article>`;
  }
  function abrir(e, a) {
    dialogos.abrir(e, a, null, { catalog: !0 });
    let o = util.buscar("#dlg .cat-top");
    o && dialogos.observador?.observe(o);
  }
  function filtrar(e, a, o, t) {
    for (let r of document.querySelectorAll(`#dlg .cat-top [data-a="${e}"]`)) {
      let s = (r.dataset.i ?? r.dataset.l) === String(a);
      (r.classList.toggle("on", s), r.setAttribute("aria-pressed", String(s)));
    }
    ((util.buscar(o).innerHTML = t()), (util.buscar("#dlg .dlg-body").scrollTop = 0), movimento.nexEnterList(util.buscar(o)));
  }
  function notificar(e) {
    let a = util.buscar("#dlg .catalog-notice");
    a &&
      ((a.textContent = e),
      clearTimeout(a.expiry),
      (a.expiry = setTimeout(() => {
        a.textContent = "";
      }, 2400)));
  }
  function detalhes(...e) {
    return `<div class="preview-info">${e
      .filter(Boolean)
      .map((a) => `<span>${util.escapar(a)}</span>`)
      .join("")}</div>`;
  }
  function descricao(e) {
    return e ? `<p class="preview-text">${util.escapar(e)}</p>` : "";
  }
  const filtrosArma = [
    ["", "Todas"],
    ["Luta", "Corpo a corpo"],
    ["Pontaria", "Disparo"],
  ];
  const categorias = equipamentos.categorias.slice(1);
  const categoriasArma = ["0", "I", "II", "III", "IV"].map(nivel => [nivel, "Categoria " + nivel]);
  const indiceEquipamentos = new Map(categorias.map(([grupo]) => {
    const itens = grupo === "arm" ? equipamentos.armas : equipamentos.itens[grupo];
    return [grupo, itens.map((item, indice) => ({
      item, indice, grupo,
      busca: util.normalizarBusca(item[0] + (grupo === "amal" ? " " + item[5] : "")),
    }))];
  }));

  function buscarEquipamentos({ catG, catSub, catQ }, ficha) {
    const corresponde = util.filtroBusca(catQ, true);
    const grupos = catG === "all" ? indiceEquipamentos.keys() : [catG];
    const resultados = [];
    for (const grupo of grupos) {
      if (grupo === "arm" && catG === "all" && !poderes.combateMisto(ficha)) continue;
      for (const registro of indiceEquipamentos.get(grupo) || []) {
        if (catG === "arm" && catSub && registro.item[7] !== catSub) continue;
        if (!corresponde || corresponde(registro.busca)) resultados.push(registro);
      }
    }
    return resultados;
  }

  function contarPorNome(itens) {
    const totais = new Map();
    for (const { n } of itens) totais.set(n, (totais.get(n) || 0) + 1);
    return totais;
  }

  function detalhesArma(arma) {
    const alcance = arma[4] && arma[4] !== "—" ? arma[4] : "Corpo a corpo";
    const municao = arma[8] ? `${arma[8]} · ${arma[9]} tiros` : "";
    const dados = { n: arma[0], sk: arma[7] };
    const agilidade = rolagens.agil(dados) ? "Ágil" : rolagens.baioneta(dados) ? "Ágil quando fixada" : "";
    return detalhes("Dano " + arma[2], "Crít " + arma[3], alcance, equipamentos.tiposDano[arma[5]] || arma[5],
      agilidade, arma[7], arma[6] + " esp.", municao);
  }

  function detalhesItem(item, grupo, foraDaOrdem) {
    const usos = regras.usosItem(item[0]);
    const resumo = foraDaOrdem ? [] : ["Cat. " + item[1]];
    resumo.push(item[2] + " esp.");
    if (usos) resumo.push(usos === 1 ? "1 uso" : usos + " usos");
    if (item[4]) resumo.push("caixa com " + item[4]);
    if (item[5]) resumo.push(item[5]);
    return detalhes(resumo.join(" • ")) + (grupo === "mun" ? "" : descricao(item[3]));
  }

  function listarEquipamentos() {
    const ficha = estado.fichaAtual();
    const filtros = estado.catalogo();
    const lista = buscarEquipamentos(filtros, ficha);
    if (!lista.length) return semResultados();
    const armas = contarPorNome(ficha.arm);
    const inventario = contarPorNome(ficha.inv);
    const foraDaOrdem = regras.foraDaOrdem();
    function renderizar({ item, indice, grupo }) {
      const arma = grupo === "arm";
      return cartao({
        name: item[0], i: indice, action: "catadd", group: grupo,
        spaces: arma ? item[6] : item[2],
        badge: foraDaOrdem ? "" : item[1],
        owned: (arma ? armas : inventario).get(item[0]) || 0,
        detail: arma ? detalhesArma(item) : detalhesItem(item, grupo, foraDaOrdem),
      });
    }
    if (foraDaOrdem) lista.sort((a, b) => a.item[0].localeCompare(b.item[0], "pt-BR"));
    const soArmas = filtros.catG === "arm" && !foraDaOrdem;
    if (!soArmas && filtros.catG !== "all") return lista.map(renderizar).join("");

    const grupos = new Map();
    for (const registro of lista) {
      const chave = soArmas ? registro.item[1] : registro.grupo;
      if (!grupos.has(chave)) grupos.set(chave, []);
      grupos.get(chave).push(registro);
    }
    return (soArmas ? categoriasArma : categorias).map(([chave, nome]) => {
      const itens = grupos.get(chave);
      if (!itens) return "";
      return `<div class="cat-group"><span>${nome}</span><i>${itens.length}</i></div>${itens.map(renderizar).join("")}`;
    }).join("");
  }
  function abrirEquipamentos(e) {
    e && estado.alterarCatalogo({ catG: e });
    let a = poderes.combateMisto(estado.fichaAtual()),
      o = estado.catalogo().catG !== "arm" || a,
      t = a
        ? "Catálogo de Armas e Inventário"
        : estado.catalogo().catG === "arm"
          ? "Catálogo de Armas"
          : "Catálogo de Itens";
    abrir(
      t,
      `
    <div class="cat-top">
      ${
        o
          ? `<div class="cat-tabs cat-categories" role="group" aria-label="Categorias do catálogo">${equipamentos.categorias.filter(
              ([r]) => a || r !== "arm",
            )
              .map(
                ([r, s]) =>
                  `<button type="button" class="mini-btn${r === estado.catalogo().catG ? " on" : ""}" aria-pressed="${r === estado.catalogo().catG}" data-a="cattab" data-l="${r}">${s}</button>`,
              )
              .join("")}</div>`
          : ""
      }
      ${estado.catalogo().catG === "arm" ? `<div class="cat-subs" role="group" aria-label="Tipos de arma">${filtrosArma.map(([r, s]) => `<button type="button" class="mini-btn${r === estado.catalogo().catSub ? " on" : ""}" aria-pressed="${r === estado.catalogo().catSub}" data-a="catsub" data-l="${r}">${s}</button>`).join("")}</div>` : ""}
      <input id="catQ" class="cat-q" type="search" value="${util.escapar(estado.catalogo().catQ)}" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="Buscar ${estado.catalogo().catG === "arm" ? "arma" : "item"}…" aria-label="Buscar no catálogo">
    </div>
    <div class="cat-list cat-grid dlg-grid-2" id="catList">${listarEquipamentos()}</div>`,
    );
  }
  function possuiPoder(nome, ficha) {
    if (ficha.versatilidade?.[ficha.classe] === "poder:" + nome && regras.versatilidadeEscolhida(ficha)) return true;
    return ficha.hab.some(item => tipos.tipoHabilidade(item) === "Poder" && tipos.nomeHabilidade(item) === nome);
  }

  function avaliarRequisitos(req, ficha) {
    const textos = [];
    let ok = true;
    function exigir(texto, atende) {
      textos.push(texto);
      if (!atende) ok = false;
    }
    for (const [chave, minimo] of Object.entries(req.a || {})) {
      exigir(personagens.nomesAtributos[chave] + " " + minimo, (Number(ficha.attr[chave]) || 0) >= minimo);
    }
    if (req.nex) exigir("NEX " + req.nex + "%", Number(ficha.nex) >= req.nex);
    const treinado = nome => atributos.pericia(nome, ficha).t >= 1;
    for (const nome of req.t || []) exigir("treinado em " + nome, treinado(nome));
    if (req.tAny) exigir("treinado em " + req.tAny.join(" ou "), req.tAny.some(treinado));
    if (req.p) exigir(req.p, possuiPoder(req.p, ficha));
    return { txt: textos.join(", "), ok };
  }
  function cartaoVersatilidade(e, a) {
    let o = regras.versatilidade(e);
    const corresponde = util.filtroBusca(a);
    return !o || (corresponde && !corresponde(o.n + " " + o.desc))
      ? ""
      : cartao({
          name: o.n,
          action: "versatilidade",
          i: 0,
          blocked: e.nex < o.min ? "NEX 50%" : "",
          detail: detalhes("Classe", "NEX 50%") + descricao(o.desc),
        });
  }
  function bloqueioVersatilidade(e, a) {
    return a.versatilidade?.[a.classe] === e.id
      ? "Selecionado"
      : !e.multi && a.hab.some((o) => tipos.nomeHabilidade(o) === e.nome)
        ? "Já possui"
        : e.req && !avaliarRequisitos(e.req, a).ok
          ? "Bloqueado"
          : "";
  }
  function versatilidade() {
    let e = estado.fichaAtual(),
      a = regras.opcoesVersatilidade(e);
    if (!a.length) return;
    abrir(
      "Versatilidade",
      '<div class="cat-top"><input id="versQ" type="search" class="cat-q" aria-label="Buscar poder ou trilha" placeholder="Buscar poder ou trilha…"></div><div class="cat-list cat-grid dlg-grid-2" id="versLista"></div>',
    );
    let o = util.buscar("#versQ"),
      t = util.buscar("#versLista");
    function r() {
      const corresponde = util.filtroBusca(o.value);
      t.innerHTML =
        [!1, !0]
          .map((i) => {
            let n = a
              .map((c, l) => {
                if (!!c.trilha !== i || (corresponde && !corresponde([c.nome, c.trilha, c.desc].join(" ")))) return "";
                let u = c.req && avaliarRequisitos(c.req, e).txt;
                return cartao({
                  name: c.trilha ? c.trilha + " · " + c.nome : c.nome,
                  action: "versEscolher",
                  i: l,
                  blocked: bloqueioVersatilidade(c, e),
                  detail: detalhes(u ? "Requisito: " + u : "", ...c.custos.map(([f]) => f + " PE")) + descricao(c.desc),
                });
              })
              .filter(Boolean);
            return n.length
              ? `<div class="cat-group"><span>${i ? "Outra trilha" : "Poder de classe"}</span><i>${n.length}</i></div>` +
                  n.join("")
              : "";
          })
          .join("") || '<div class="cb-empty">Nenhuma opção encontrada.</div>';
    }
    ((o.oninput = r), r());
  }
  function escolherVersatilidade(e, a) {
    let o = regras.opcoesVersatilidade(e)[a];
    return !o || bloqueioVersatilidade(o, e) ? !1 : ((e.versatilidade = { ...e.versatilidade, [e.classe]: o.id }), !0);
  }
  function filtrarPoderes() {
    const corresponde = util.filtroBusca(estado.catalogo().pwQ);
    return personagens.poderesDisponiveis(estado.fichaAtual().classe)
      .map((a, o) => ({ p: a, i: o }))
      .filter(({ p: a }) => !corresponde || corresponde(a[0] + " " + a[1] + " " + avaliarRequisitos(a[3], estado.fichaAtual()).txt));
  }
  function cartaoPoder(e, a, o, t, r, s, i, n) {
    return cartao({
      name: o,
      action: e,
      i: a,
      blocked: i && n,
      detail: detalhes(t ? t + " PE" : "Passiva", r) + descricao(s),
    });
  }
  function poderClasse({ p: [e, a, o, t, r], i: s }) {
    let i = avaliarRequisitos(t, estado.fichaAtual()),
      n = !r && possuiPoder(e, estado.fichaAtual()),
      c = n || !i.ok;
    return cartaoPoder(
      "pwradd",
      s,
      e,
      o,
      i.txt ? "Requisito: " + i.txt : "",
      a,
      c,
      n ? "Já possui" : i.ok ? "" : "Bloqueado",
    );
  }
  function filtrarParanormais() {
    const corresponde = util.filtroBusca(estado.catalogo().parQ);
    return personagens.poderesParanormais
      .map((a, o) => ({ p: a, i: o }))
      .filter(({ p: [a, o, t, , r] }) => !corresponde || corresponde([a, o, t, r].join(" ")));
  }
  function poderParanormal({ p: [e, a, o, t, r], i: s }) {
    let i = e !== "Aprender Ritual" && estado.fichaAtual().hab.some((n) => tipos.tipoHabilidade(n) === "Paranormal" && tipos.nomeHabilidade(n) === e);
    return cartaoPoder("paradd", s, e, t, a + (o ? " • Requisito: " + o : ""), r, i, i ? "Já possui" : "");
  }
  const categoriasPoderes = [
    ["all", "Todos"],
    ["pow", "Classe"],
    ["general", "Gerais"],
    ["par", "Paranormais"],
  ];
  function listaPoderes() {
    let e = estado.catalogo().ppMode === "par" ? [] : filtrarPoderes(),
      a = estado.catalogo().ppMode,
      o = personagens.poderesDisponiveis(estado.fichaAtual().classe).length - personagens.poderesGerais.length,
      t = a === "general" ? [] : e.filter(({ i: c }) => c < o),
      r = a === "pow" ? [] : e.filter(({ i: c }) => c >= o),
      s = a === "par" || a === "all" ? filtrarParanormais() : [],
      i = a === "all" || a === "pow" ? cartaoVersatilidade(estado.fichaAtual(), estado.catalogo().pwQ) : "";
    if (!i && !t.length && !r.length && !s.length)
      return semResultados();
    let n = (c, l) =>
      estado.catalogo().ppMode === "all" ? `<div class="cat-group"><span>${c}</span><i>${l}</i></div>` : "";
    return (
      (t.length || i ? n("Classe", t.length + +!!i) + t.map(poderClasse).join("") + i : "") +
      (r.length ? n("Gerais", r.length) + r.map(poderClasse).join("") : "") +
      (s.length ? n("Paranormais", s.length) + s.map(poderParanormal).join("") : "")
    );
  }
  function filtrosPoderes() {
    let e = personagens.poderesDisponiveis(estado.fichaAtual().classe).length > personagens.poderesGerais.length;
    return categoriasPoderes
      .filter(([a]) => a !== "pow" || e)
      .map(
        ([a, o]) =>
          `<button type="button" class="mini-btn${estado.catalogo().ppMode === a ? " on" : ""}" data-a="ppmode" data-i="${a}" aria-pressed="${estado.catalogo().ppMode === a}">${o}</button>`,
      )
      .join("");
  }
  function abrirPoderes() {
    return `<div class="cat-top">
      <div class="cat-tabs" id="ppChips" role="group" aria-label="Filtrar por tipo">${filtrosPoderes()}</div>
      <input id="ppQ" class="cat-q" type="search" placeholder="Buscar poder…" value="${util.escapar(estado.catalogo().pwQ)}" aria-label="Buscar poder ou paranormal" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
    </div>
    <div class="cat-list cat-grid dlg-grid-2" id="ppList">${listaPoderes()}</div>`;
  }
  function filtrarRituais() {
    const corresponde = util.filtroBusca(estado.catalogo().libQ);
    return grimorio.lista
      .map((a, o) => ({ r: a, i: o }))
      .filter(
        ({ r: a }) =>
          !corresponde || corresponde([a.n, a.el, personagens.circulos[a.c - 1], a.c + "º circulo", a.c + " circulo"].join(" ")),
      );
  }
  const opcoesCirculo = [
    [0, "Todos"],
    [1, "1º Círculo"],
    [2, "2º Círculo"],
    [3, "3º Círculo"],
    [4, "4º Círculo"],
  ];
  function filtrosElementos() {
    return personagens.elementos.map(
      (e) =>
        `<button type="button" class="mini-btn lib-el${estado.catalogo().libE === e ? " on" : ""}" aria-pressed="${estado.catalogo().libE === e}" data-a="libel" data-i="${e}" title="${e}" aria-label="${e}">${cartoes.elementSymbol(e)}</button>`,
    ).join("");
  }
  function filtrosCirculos() {
    return opcoesCirculo
      .filter(([e]) => !estado.catalogo().aprender || e <= grimorio.circuloMaximo(estado.fichaAtual().nex))
      .map(
        ([e, a]) =>
          `<button type="button" class="mini-btn${estado.catalogo().libC === e ? " on" : ""}" aria-pressed="${estado.catalogo().libC === e}" data-a="libtab" data-i="${e}" aria-label="${e ? personagens.circulos[e - 1] + " — " : ""}${a}">${e ? `<span class="circle-long">${a}</span><span class="circle-short">${["I", "II", "III", "IV"][e - 1]}</span>` : a}</button>`,
      )
      .join("");
  }
  function detalhesRitual(e) {
    let a = poderes.custosRitual(e).map(([o, t, r]) => o + " · " + t + " PE" + (e[r] ? " · " + e[r] : ""));
    return detalhes(e.el, e.c + "º círculo", e.exec, e.alc, e.alvo, e.dur, biblioteca.bonusRitual(e)) + detalhes(...a) + descricao(e.desc);
  }
  function listaRituais() {
    let e = filtrarRituais().filter(
      ({ r: o }) =>
        (!estado.catalogo().aprender || o.c <= grimorio.circuloMaximo(estado.fichaAtual().nex)) &&
        (!estado.catalogo().libC || o.c === estado.catalogo().libC) &&
        (!estado.catalogo().libE || o.el === estado.catalogo().libE),
    );
    if (!e.length)
      return semResultados();
    let a = ({ r: o, i: t }) =>
      cartao({
        name: o.n,
        i: t,
        action: "add",
        blocked: estado.catalogo().aprender && estado.fichaAtual().rit.some((r) => r.n === o.n && r.el === o.el) ? "Já conhece" : "",
        badge: personagens.circulos[o.c - 1],
        element: o.el,
        detail: detalhesRitual(o),
      });
    return [1, 2, 3, 4]
      .map((o) => {
        let t = e.filter(({ r }) => r.c === o).sort((r, s) => r.r.n.localeCompare(s.r.n, "pt-BR"));
        return t.length
          ? `<div class="cat-group"><span>${o}º Círculo</span><i>${t.length}</i></div>${t.map(a).join("")}`
          : "";
      })
      .join("");
  }
  function rituais() {
    return `<div class="cat-top">
      <div class="cat-tabs lib-tabs" id="libChips" role="group" aria-label="Filtrar por círculo">${filtrosCirculos()}</div>
      <div class="cat-tabs lib-els" id="libEls" role="group" aria-label="Filtrar por elemento">${filtrosElementos()}</div>
      <input id="libQ" class="cat-q" type="search" placeholder="Buscar ritual…" value="${util.escapar(estado.catalogo().libQ)}" aria-label="Buscar ritual no grimório" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
    </div>
    <div class="cat-list cat-grid dlg-grid-2" id="libList">${listaRituais()}</div>`;
  }

  return {
    cartao, abrir, filtrar, notificar, detalhes, descricao, listarEquipamentos, abrirEquipamentos,
    versatilidade, escolherVersatilidade, categoriasPoderes, listaPoderes, abrirPoderes, detalhesRitual,
    listaRituais, rituais,
  };
}

function registrarPesquisaFicha({ estado, poderes, cartoes, catalogos, criacao, util }) {
  const campos = new Map([
      [
        "q",
        {
          clear: "qClear",
          update: (i) => {
            estado.alterarFiltros({ q: i });
          },
          list: "#rl",
          html: () => poderes.listaRituais(estado.fichaAtual(), estado.filtros()),
          afterRender: cartoes.sincronizar,
          count: "#qCount",
          label: () => poderes.contagemRituais(estado.fichaAtual(), estado.filtros()),
        },
      ],
      [
        "hq",
        {
          clear: "hClear",
          update: (i) => {
            (estado.alterarFiltros({ hq: i }), poderes.atualizarHabilidades(estado.fichaAtual(), estado.filtros()));
          },
          count: "#hCount",
          label: () => poderes.contagemHabilidades(estado.fichaAtual(), estado.filtros()),
        },
      ],
      [
        "ppQ",
        {
          update: (i) => {
            estado.alterarCatalogo({ pwQ: i, parQ: i });
          },
          list: "#ppList",
          html: catalogos.listaPoderes,
        },
      ],
      [
        "libQ",
        {
          update: (i) => {
            estado.alterarCatalogo({ libQ: i });
          },
          list: "#libList",
          html: catalogos.listaRituais,
        },
      ],
      [
        "catQ",
        {
          update: (i) => {
            estado.alterarCatalogo({ catQ: i });
          },
          list: "#catList",
          html: catalogos.listarEquipamentos,
        },
      ],
      [
        "hbSearch",
        {
          update: (i) => {
            estado.alterarCatalogo({ hbQ: i });
          },
          list: "#hbList",
          html: () => criacao.lista(),
        },
      ],
    ]);
  const botoes = new Map([...campos].filter(([, campo]) => campo.clear).map(([id, campo]) => [campo.clear, id]));
  const seletorLimpar = Array.from(botoes.keys(), id => "#" + id).join(",");

  function atualizar(campo, entrada) {
    campo.update(entrada.value);
    const lista = campo.list && util.buscar(campo.list);
    if (lista) {
      lista.innerHTML = campo.html();
      campo.afterRender?.(lista);
    }
    const contador = campo.count && util.buscar(campo.count);
    if (contador) contador.textContent = campo.label();
    if (campo.clear) entrada.closest(".rit-search")?.classList.toggle("has-q", !!entrada.value);
  }

  function limpar(entrada) {
    entrada.value = "";
    entrada.focus();
    atualizar(campos.get(entrada.id), entrada);
  }
  document.addEventListener("input", ({ target }) => {
    const campo = campos.get(target.id);
    if (campo) atualizar(campo, target);
  });
  document.addEventListener("click", ({ target }) => {
    const botao = target.closest?.(seletorLimpar);
    if (!botao) return;
    const entrada = document.getElementById(botoes.get(botao.id));
    if (entrada) limpar(entrada);
  });
  document.addEventListener("keydown", evento => {
    const entrada = evento.target;
    if (evento.key !== "Escape" || evento.isComposing || evento.defaultPrevented) return;
    if (!campos.has(entrada.id) || !entrada.value) return;
    evento.preventDefault();
    if (entrada.closest("dialog")) evento.stopPropagation();
    limpar(entrada);
  }, true);
}
