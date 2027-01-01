function montarPoderesFicha({
  util, dialogos, estado, sessao, atualizacao, regras, grimorio, personagens, condicoes, painel, cartoes,
  biblioteca, atributos, tipos, seletores, trilhas, progressao, editor, cabecalho,
}) {
  function botaoRemover(e, a, o) {
    return `<button type="button" class="org-x" data-i="${a}" data-l="${e}" aria-label="Segure para remover ${util.escapar(o || "")}" title="Segure para remover"><svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" style="pointer-events:none"><path d="M5 5L15 15M15 5L5 15"/></svg></button>`;
  }
  dialogos.registrar({
    dtstep: (e) => {
      ((estado.fichaAtual().dt = (Number(estado.fichaAtual().dt) || 0) + (+e || 0)), sessao.salvar(), atualizacao.renderizar());
    },
    monsel: (e) => {
      estado.fichaAtual().monstEl ||
        (estado.filtros().monstPend === e ? ((estado.fichaAtual().monstEl = e), estado.alterarFiltros({ monstPend: "" }), sessao.salvar()) : estado.alterarFiltros({ monstPend: e }), atualizacao.renderizar());
    },
  });
  function L1(e, a) {
    let o = regras.textoBusca(a.q).split(/\s+/).filter(Boolean);
    return e.rit
      .map((t, r) => ({ r: t, i: r, elNorm: grimorio.normalizarElemento(t.el) }))
      .filter(({ r: t, elNorm: r }) => {
        if ((a.fe && r !== a.fe) || (a.fc && t.c !== a.fc)) return !1;
        if (!o.length) return !0;
        let s = regras.textoBusca([t.n, r, t.c + "o circulo", personagens.circulos[t.c - 1], t.exec, t.alc, t.alvo, t.dur, t.desc].join(" "));
        return o.every((i) => s.includes(i));
      });
  }
  function contagemRituais(e, a) {
    return a.q.trim() ? L1(e, a).length + "/" + e.rit.length : "";
  }
  function custosRitual(e) {
    let a = (personagens.custosCirculo[e.c - 1] || 1) + condicoes.penalidade("pe");
    return [
      ["Normal", a, "nor"],
      e.dis || e.cd ? ["Discente", a + condicoes.inteiro(e.pd, 2), "dis"] : null,
      e.ver || e.cv ? ["Verdadeiro", a + condicoes.inteiro(e.pv, 5), "ver"] : null,
    ].filter(Boolean);
  }
  function dicaSecao(texto) {
    return `<p class="sec-hint">${util.escapar(texto)}</p>`;
  }

  function buscaVazia(tipo, termo) {
    const filtro = termo.trim() ? `a busca por “${util.escapar(termo.trim())}”` : "os filtros selecionados";
    return `<div class="cb-empty" role="status">Não há ${tipo} para ${filtro}.</div>`;
  }

  function busca(id, nome, termo, contagem) {
    const contador = id === "q" ? "qCount" : "hCount";
    const limpar = id === "q" ? "qClear" : "hClear";
    return `<div class="search-box rit-search${termo ? " has-q" : ""}" role="search">
      ${cabecalho.icone("search")}
      <input id="${id}" type="search" placeholder="Buscar ${nome}…" value="${util.escapar(termo)}" aria-label="Buscar ${nome}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
      <span class="rs-count" id="${contador}" aria-live="polite">${contagem}</span>
      <button type="button" class="rs-clear" id="${limpar}" aria-label="Limpar busca" title="Limpar busca">${cabecalho.icone("close")}</button>
    </div>`;
  }

  function listaRituais(e, a) {
    let o = L1(e, a);
    return o.length
      ? o
          .map(({ r: t, i: r, elNorm: s }) => {
            let i = [
                ["nor", "NORMAL"],
                ["dis", "DISCENTE"],
                ["ver", "VERDADEIRO"],
              ].filter(([l]) => t[l]),
              n = painel.peDisponivel(e),
              c = custosRitual(t);
            return `
    <div class="rit-card el-${util.escapar(s)}" data-org="rit" data-oi="${r}">
      <div class="rit-main">
        <div class="rit-sigil" title="Elemento: ${util.escapar(s)}">
          ${cartoes.elementSymbol(s, true)}
        </div>
        <div class="rit-body">
          <div class="rit-title">
            <span class="rom">${personagens.circulos[t.c - 1] || "I"}</span>
            <h3>${util.escapar(t.n)}</h3>
          </div>
          <div class="rit-rolls">
            ${!i.length && biblioteca.bonusRitual(t) ? `<div class="roll-col bonus" title="Bônus do ritual"><strong>${util.escapar(biblioteca.bonusRitual(t))}</strong><span>BÔNUS</span></div>` : ""}
            ${i
              .map(
                ([l, u]) => `
              <button class="roll-col" data-a="rroll" data-i="${r}" data-l="${l}" title="Rolar ${u}">
                <strong>${util.escapar(t[l].toUpperCase())}</strong>
                <span>${u}</span>
              </button>
            `,
              )
              .join("")}
          </div>
        </div>
        <button class="rit-chev" type="button" aria-label="Expandir detalhes">&#8964;</button>
      </div>
      ${botaoRemover("rit", r, t.n)}
      <div class="rit-drawer">
        <div class="rit-meta">
          <span><b>Elemento:</b> ${util.escapar(s)}</span>
          ${t.exec ? `<span><b>Execução:</b> ${util.escapar(t.exec)}</span>` : ""}
          ${t.alc ? `<span><b>Alcance:</b> ${util.escapar(t.alc)}</span>` : ""}
          ${t.dur ? `<span><b>Duração:</b> ${util.escapar(t.dur)}</span>` : ""}
          ${t.alvo ? `<span><b>Alvo:</b> ${util.escapar(t.alvo)}</span>` : ""}
          ${t.res ? `<span><b>Resistência:</b> ${util.escapar(t.res)}</span>` : ""}
        </div>
        ${t.desc ? `<div class="rit-desc">${util.escapar(t.desc)}</div>` : ""}
        <div class="rit-cast">
          <div class="rit-cast-title">Conjurar</div>
          <div class="cast-grid use-grid" style="--n:${c.length}" role="group" aria-label="Conjurar">${c.map(([l, u, f]) => cartoes.botao({ a: "conj", i: r, l: f, label: l, sub: u + " PE", low: n < u, cls: "el-" + util.escapar(s), extra: ` data-pe="${u}"` })).join("")}</div>
        </div>
      </div>
    </div>`;
          })
          .join("")
      : e.rit.length
        ? buscaVazia("rituais", a.q)
        : dicaSecao("Abra o grimório para adicionar rituais à ficha.");
  }
  const combateMisto = (e) => Array.isArray(e.cbMix) && e.cbMix.includes("arm") && e.cbMix.includes("itens");
  function botaoAdicionar(e, a, o, t = "") {
    return `<button type="button" class="sec-add" data-a="${e}"${t ? ` data-l="${t}"` : ""}
    aria-haspopup="dialog" aria-label="${util.escapar(o)}" title="${util.escapar(o)}"><b class="sec-add-label">${util.escapar(a)}</b></button>`;
  }
  const titulo = (nome, quantidade, acao = "") => `<div class="sec-hd"><span>${nome}</span>${Number.isInteger(quantidade) ? `<i>${quantidade}</i>` : ""}${acao}</div>`,
    ordenarBlocos = (e, a, o) => {
      let t = Object.keys(o),
        r = (Array.isArray(e[a]) ? e[a] : [])
          .flatMap((s) => (s === "rtop" ? ["rsearch", "rdt"] : [s]))
          .filter((s, i, n) => t.includes(s) && n.indexOf(s) === i);
      return (
        t.forEach((s) => {
          r.includes(s) || r.push(s);
        }),
        r.map((s) => o[s]).join("")
      );
    };
  function rituais({ ficha: e, filtros: a }) {
    let o = e.classe === "Ocultista" && e.trilha === "Graduado" && e.nex >= 65 ? 5 : 0,
      t = 10 + atributos.limitePE(e) + (Number(e.attr.PRE) || 0) + (Number(e.dt) || 0) + o,
      r = {};
    return (
      (r.rsearch = `<div class="cb-blk" data-blk="rsearch">
      <div class="rit-top">
        <div class="rit-controls">
          ${busca("q", "ritual", a.q, contagemRituais(e, a))}
        </div>
      </div></div>`),
      (r.rdt = `<div class="cb-blk" data-blk="rdt">
      <div class="rit-top">
        <div class="dt-ctl">
          <div class="dt-box" title="10 + Limite de PE/Turno (${atributos.limitePE(e)}) + Presença (${e.attr.PRE}) + Bônus (${(Number(e.dt) || 0) >= 0 ? "+" : ""}${Number(e.dt) || 0})${o ? " + Graduado (+5)" : ""}">
            <div class="dt-row">
              <button type="button" class="dt-step" data-a="dtstep" data-i="-1" aria-label="Diminuir DT de rituais">&minus;</button>
              <strong>${t}</strong>
              <button type="button" class="dt-step" data-a="dtstep" data-i="1" aria-label="Aumentar DT de rituais">+</button>
            </div>
            <span>DT de Rituais</span>
          </div>
        </div>
      </div></div>`),
      (r.rfil = `<div class="cb-blk" data-blk="rfil">
      <div class="rit-fil">
        <div class="rf-row">
          <span class="rf-lbl">Elemento${a.fe ? `<b>${util.escapar(a.fe)}</b>` : ""}</span>
          <div class="rf-grid rf-el" role="group" aria-label="Elemento">
            ${personagens.elementos.map(
              (s) => `
              <button class="rf-chip${a.fe === s ? " on" : ""}" data-a="fe" data-i="${s}" title="Filtrar: ${s}" aria-label="${s}" aria-pressed="${a.fe === s}">
                ${cartoes.elementSymbol(s)}
              </button>
            `,
            ).join("")}
          </div>
        </div>
        <div class="rf-row">
          <span class="rf-lbl">Círculo${a.fc ? `<b>${a.fc}º</b>` : ""}</span>
          <div class="rf-grid rf-ci" role="group" aria-label="Círculo">
            ${personagens.circulos.map(
              (s, i) => `
              <button class="rf-chip${a.fc === i + 1 ? " on" : ""}" data-a="fc" data-i="${i + 1}" title="${i + 1}º Círculo" aria-label="${s} — ${i + 1}º círculo" aria-pressed="${a.fc === i + 1}">
                <b>${s}</b>
              </button>
            `,
            ).join("")}
          </div>
        </div>
        ${a.fe || a.fc ? '<button class="rf-clear" data-a="fclr">Limpar filtros</button>' : ""}
      </div></div>`),
      (r.rlist = `<div class="cb-blk" data-blk="rlist">
      ${titulo("Rituais", e.rit.length, botaoAdicionar("lib", "Grimório", "Grimório de rituais"))}
      <div class="rl-list" id="rl">${listaRituais(e, a)}</div></div>`),
      `<div class="panel-scroll cb-col cb-row" data-ord="ritOrder" data-cnt="4">${ordenarBlocos(e, "ritOrder", r)}</div>`
    );
  }
  function ni(e, a) {
    let o = painel.filtrarHabilidades(e, a);
    if (o.length) return H1(e, o);
    return painel.habilidades(e).length
      ? buscaVazia("habilidades", a.hq)
      : dicaSecao("Escolha poderes no catálogo ou defina a classe do agente.");
  }
  function el(e, a) {
    return H1(
      e,
      painel.filtrarHabilidades(e, a).filter(({ h: o }) => tipos.tipoHabilidade(o) === "Poder"),
    );
  }
  function atualizarHabilidades(e, a) {
    let o = util.buscar("#hl");
    o && (seletores.limpar(o), (o.innerHTML = ni(e, a)), cartoes.sincronizar(o));
    let t = util.buscar("#hcp");
    t && ((t.innerHTML = el(e, a)), cartoes.sincronizar(t));
  }
  function al(e) {
    return `<div class="hab2-foot">
          ${seletores.criar({ key: "premonitionSkill", val: e.premonitionSkill || "", options: personagens.pericias.map(([a]) => a).filter((a) => a !== "Vontade"), placeholder: "Perícia da premonição" })}
          ${cartoes.lista([cartoes.botao({ a: "premonition", label: e.scenePE == null ? "Sinal da premonição" : "Encerrar cena", sub: e.scenePE == null ? "+2 PE temporários" : "Remover PE temporários" })])}
        </div>`;
  }
  function H1(e, a) {
    let o = painel.peDisponivel(e);
    return a
      .map(({ h: t, i: r, premonicao: s, versatilidade: i, escolha: n }) => {
        let c = tipos.custoHabilidade(t),
          l = tipos.tipoHabilidade(t);
        if (i) {
          let Q = (n?.custos || []).map(([g, m, , h = 0]) =>
            cartoes.botao({
              a: "cast",
              i: g,
              l: h,
              label: m || "Usar",
              sub: g + " PE" + (h ? " · " + h + " SAN" : ""),
              disabled: o < g || e.cur.san < h,
            }),
          );
          return cartoes.cartao({
            title: t.n,
            tags: [["Classe", "t-classe"], ["NEX 50%"]],
            desc: t.desc,
            mid: cartoes.lista([cartoes.botao({ a: "versatilidade", label: n ? "Trocar escolha" : "Escolher poder ou trilha" })]),
            btns: Q,
          });
        }
        let u = c > 0 && o < c,
          f = r == null ? "" : `data-org="hab" data-oi="${r}"`;
        return `<article class="hab2${c || s ? " ativa" : " passiva"}" ${f}>
      <div class="hab2-top">
        <div class="hab2-tit">
          <h4>${util.escapar(tipos.nomeHabilidade(t)) || "Sem nome"}</h4>
          <div class="hab2-tags">
            ${l ? `<span class="hab2-tag t-${util.escapar(l.toLowerCase())}">${util.escapar(l)}</span>` : ""}
            ${s ? `<span class="hab2-tag pe">${painel.peCena(e)} PE temporários</span>` : ""}
            ${c || !s ? `<span class="hab2-tag ${c ? "pe" : "pas"}">${c ? c + " PE" : "Passiva"}</span>` : ""}
          </div>
        </div>
      </div>
      ${t.desc ? `<div class="hab2-desc">${util.escapar(t.desc)}</div>` : ""}
      ${c ? `<div class="hab2-foot">${cartoes.lista([cartoes.botao({ a: "hcast", i: r, sub: c + " PE", low: u, title: u ? "PE insuficiente" : "Gastar " + c + " PE" })])}</div>` : ""}
      ${s ? al(e) : ""}
      ${r == null ? "" : botaoRemover("hab", r, tipos.nomeHabilidade(t))}
    </article>`;
      })
      .join("");
  }
  function contagemHabilidades(e, a) {
    return a.hq.trim() || a.hf !== "all" ? `${painel.filtrarHabilidades(e, a).length}/${painel.habilidades(e).length}` : "";
  }
  const elementos = ["Sangue", "Morte", "Conhecimento", "Energia"];
  function G1() {
    let e = estado.fichaAtual().monstEl || "";
    if (e)
      return `<div class="tec-row" style="margin-bottom:8px"><button class="tec-chip on" disabled aria-pressed="true">${e}</button></div>`;
    let a = elementos
        .map(
          (t) =>
            `<button class="tec-chip${estado.filtros().monstPend === t ? " on" : ""}" data-a="monsel" data-i="${t}" aria-pressed="${estado.filtros().monstPend === t}">${estado.filtros().monstPend === t ? "Confirmar " + t : t}</button>`,
        )
        .join(""),
      o = estado.filtros().monstPend
        ? `<div class="rit-desc" style="margin-bottom:6px">Toque de novo em “${estado.filtros().monstPend}” para confirmar. Depois de confirmado, o elemento não pode mais ser alterado.</div>`
        : "";
    return `<div class="tec-row" style="margin-bottom:8px">${a}</div>${o}`;
  }
  const exemplosElemento = {
    Sangue: "beber sangue humano",
    Morte: "inalar cinzas de mortos",
    Conhecimento: "tatuar palavras que causam medo",
    Energia: "receber choques de cabos elétricos",
  };
  function B1(e, a) {
    if (a === 0) {
      if (!estado.fichaAtual().monstEl) return "Escolha um elemento.";
      let i = String(e)
        .split(
          `
`,
        )
        .find((n) => n.startsWith("• " + estado.fichaAtual().monstEl.toUpperCase() + ":"));
      return i ? i.slice(2) : "";
    }
    let o = (estado.fichaAtual().monstEl || "").toUpperCase();
    e = String(e)
      .replace(
        / Escolha um elemento: Sangue, Morte, Conhecimento ou Energia\./,
        estado.fichaAtual().monstEl ? ` Seu elemento: ${estado.fichaAtual().monstEl}.` : " Escolha um elemento.",
      )
      .replace(/ \(Sangue: beber[^)]*\)/, estado.fichaAtual().monstEl ? ` (por exemplo, ${exemplosElemento[estado.fichaAtual().monstEl]})` : "")
      .replace(
        / Se adquirir afinidade com um elemento, deverá escolher aquele selecionado para esta habilidade\./,
        estado.fichaAtual().monstEl
          ? ""
          : " Se adquirir afinidade com um elemento, deverá escolher aquele para esta habilidade.",
      );
    let t = e.split(`
`),
      r = [],
      s = !1;
    for (let i of t) {
      if (i.startsWith("• ")) {
        o && i.startsWith("• " + o + ":") && (r.push(i), (s = !0));
        continue;
      }
      r.push(i);
    }
    if (!o && t.some((i) => i.startsWith("• "))) {
      let i = r.findIndex((c) => /^(Especial|Transformação)/.test(c)),
        n = "Escolha um elemento acima para ver os efeitos.";
      i < 0 ? r.push(n) : r.splice(i, 0, n);
    } else if (o && s) {
      let i = r.findIndex((l) => l.startsWith("• ")),
        n = r.splice(i, 1)[0],
        c = r.findIndex((l) => /^(Especial|Transformação)/.test(l));
      c < 0 ? r.push(n) : r.splice(c, 0, n);
    }
    return r.join(`
`);
  }
  function rl(e, a) {
    let o = Number(e.nex) >= 65 ? ["amp", "des", "let", "per"] : ["amp", "des"],
      t = o.reduce((n, c) => n + (a[c] || 0), 0),
      r = regras.custoAniquilador() * t,
      s = painel.peDisponivel(e),
      i = (n) =>
        ({
          amp: "Amplo" + (a.amp ? " ×" + a.amp : ""),
          des: "Destruidor",
          let: "Letal" + (a.let ? (a.let > 1 ? " +5" : " +2") : ""),
          per: "Perfurante",
        })[n];
    return `<div class="tec-row">${o.map((n) => `<button class="tec-chip${a[n] ? " on" : ""}" data-a="tecfx" data-i="${n}" aria-pressed="${!!a[n]}">${i(n)}</button>`).join("")}</div>
    ${cartoes.lista([cartoes.botao({ a: "tecuse", label: t ? (s < r ? "Falta PE" : "Usar") : "Escolha um efeito", sub: r ? r + " PE" : "", disabled: !t || s < r })])}`;
  }
  function U1(e, a) {
    if (!e.trilha || /Sem Trilha|Nenhuma/.test(e.trilha) || e.classe === "Mundano") return "";
    let t = e.trackAbilities || {},
      r = regras.marcosTrilha(e)
        .map((n, c) => ({ nex: n, i: c }))
        .filter((n) => Number(e.nex) >= n.nex);
    if (!r.length) return "";
    let s = painel.peDisponivel(e),
      i = e.cur.san ?? atributos.limites(e).san;
    return r
      .map(({ nex: n, i: c }) => {
        let l = e.backupTrail,
          u =
            l && l.classe === e.classe && l.n === e.trilha && !trilhas.oficial(e.trilha)
              ? l.hab[c]
              : (trilhas.habilidades[e.trilha] || [])[c],
          f = t[progressao.chaveTrilha(e, n)] || {},
          Q = f.name || f.desc ? f : u ? { name: `${u[0]} — NEX ${n}%`, desc: u[1] } : {},
          g =
            (trilhas.oficial(e.trilha) && u?.[2]) ||
            (progressao.custosTrilha[e.trilha] || [])[c] ||
            [...new Set((Q.desc || "").match(/\d+(?= ?PE\b)/g) || [])].map((P) => [+P]);
        (e.trilha === "Pirotécnico" && c === 0 && (g = Number(e.nex) >= 40 ? [g[1] || [1]] : g.slice(0, 1)),
          e.trilha === "Aniquilador" && c === 1 && (g = []));
        let m = g.filter((P) => Number(e.nex) >= (P[2] || 0)),
          h = m.map(([P, E, , p = 0]) =>
            cartoes.botao({
              a: "cast",
              i: P,
              l: p,
              label: E && m.length > 1 ? E.charAt(0).toUpperCase() + E.slice(1) : "Usar",
              sub: `${P} PE${p ? ` · ${p} SAN` : ""}`,
              low: !1,
              disabled: s < P || i < p,
              title: `Gastar ${P} PE${p ? ` e ${p} SAN` : ""}`,
            }),
          ),
          A = m.length ? Math.min(...m.map((P) => P[0])) : 0;
        return cartoes.cartao({
          title: Q.name || `Habilidade de ${e.trilha} — NEX ${n}%`,
          tags: [
            ["Trilha", "t-trilha"],
            ["NEX " + n + "%"],
            m.length ? [(m.length > 1 ? "a partir de " : "") + A + " PE", "pe"] : ["Passiva", "pas"],
          ],
          desc:
            e.trilha === "Monstruoso"
              ? B1(Q.desc || "", c)
              : Q.desc || "O texto desta habilidade ainda não está na ficha. Consulte o livro.",
          mid:
            (e.trilha === "Monstruoso" ? G1() : "") +
            (e.trilha === "Aniquilador" && n === 40 ? rl(e, a) : ""),
          btns: h,
        });
      })
      .join("");
  }
  const niveisTrilha = [5, 25, 55, 85],
    indiceTrilha = (e) => niveisTrilha.filter((a) => e >= a).length - 1,
    descreverNivel = (e, a) => {
      let o = e.filter(([t]) => a >= t).pop();
      return o ? `<b>NEX ${o[0]}%: ${o[1]}</b>` : "";
    };
  function cartoesDeClasse(e) {
    let a = personagens.habilidadesClasse[e.classe],
      o = Number(e.nex);
    if (!a || o < 5) return [];
    let t = painel.peDisponivel(e),
      r = (i, n, c) =>
        cartoes.botao({
          a: "cast",
          i,
          l: 0,
          label: c ? n.charAt(0).toUpperCase() + n.slice(1) : "Usar",
          sub: c ? `${i} PE` : `${i} PE · ${n}`,
          disabled: t < i,
          title: `Gastar ${i} PE`,
        });
    return a
      .filter((i) => i.n !== "Versatilidade" && (!i.min || o >= i.min))
      .map((i) => {
        let n = "",
          c = [];
        if ((i.tiers && (n += `<div class="cls-tiers">${descreverNivel(i.tiers, o)}</div>`), i.pe))
          if (i.eclet) {
            let [l, u] = a.find((f) => f.n === "Engenhosidade")?.adicionais || [2, 4];
            (c.push(r(i.pe[0], "treinado", !0)),
              o >= 40 && c.push(r(i.pe[0] + l, "veterano", !0)),
              o >= 75 && c.push(r(i.pe[0] + u, "expert", !0)));
          } else {
            let l = Math.min(indiceTrilha(o), i.pe.length - 1);
            for (let u = 0; u <= l; u++) c.push(r(i.pe[u], i.lbl[u], l > 0));
          }
        return cartoes.cartao({
          title: i.n,
          tags: [
            ["Classe", "t-classe"],
            c.length ? [(c.length > 1 ? "a partir de " : "") + i.pe[0] + " PE", "pe"] : ["Passiva", "pas"],
          ],
          desc: i.desc,
          mid: n,
          btns: c,
        });
      });
  }
  function habilidades({ ficha: e, filtros: a, tecnologia: o }) {
    let t = painel.habilidades(e).length,
      classe = cartoesDeClasse(e),
      r = classe.join(""),
      s = e.classe === "Mundano" || Number(e.nex) < 10 ? "" : U1(e, o),
      i = botaoAdicionar("pwrlib", "Catálogo", "Catálogo de poderes"),
      n = { hcls: !!r, htr: !!s, hpow: !0 },
      c = Array.isArray(e.habMix)
        ? e.habMix
        : Array.isArray(e.habMerge) && e.habMerge.length
          ? [...e.habMerge, "hpow"]
          : [];
    ((c = tipos.gruposHabilidades.filter((g) => c.includes(g) && n[g])), c.length < 2 && (c = []));
    let l = c.length ? c[c.length - 1] : "",
      u = (g) => `${
        t
          ? `
        <div class="hab2-bar">
          ${busca("hq", "habilidade", a.hq, contagemHabilidades(e, a))}
        </div>
        <div class="hab2-chips" role="group" aria-label="Filtrar habilidades">
          ${[
            ["all", "Todas"],
            ["ativa", "Ativas"],
            ["passiva", "Passivas"],
            ["origem", "Origem"],
          ]
            .map(
              ([m, h]) =>
                `<button class="hab2-chip${a.hf === m ? " on" : ""}" data-a="hfil" data-i="${m}" aria-pressed="${a.hf === m}">${h}</button>`,
            )
            .join("")}
        </div>`
          : ""
      }
        ${g}
        <div id="hl">${ni(e, a)}</div>`,
      f = { hcls: r, htr: s },
      Q = {};
    return (
      ["hpow", "hcls", "htr"].forEach((g) => {
        if (n[g])
          if (c.length && g === l) {
            let m = c
                .filter((P) => P !== g)
                .map((P) => `<div class="mg-grp" data-mg="${P}">${f[P]}</div>`)
                .join(""),
              h = c.includes("hpow"),
              A = h ? titulo("Habilidades e poderes", t, i) : titulo("Classe e trilha");
            Q[g] = `<div class="cb-blk" data-blk="${g}">${A}${h ? u(m) : `${m}${f[g]}`}</div>`;
          } else
            c.includes(g) ||
              (g === "hcls"
                ? (Q.hcls = `<div class="cb-blk" data-blk="hcls">${titulo("Habilidades de classe", classe.length)}${r}</div>`)
                : g === "htr"
                  ? (Q.htr = `<div class="cb-blk" data-blk="htr">${titulo("Progressão da trilha")}${s}</div>`)
                  : (Q.hpow = `<div class="cb-blk" data-blk="hpow">${titulo("Habilidades e poderes", t, i)}${u("")}</div>`));
      }),
      `<div class="panel-scroll cb-col" data-ord="habOrder" data-cnt="${Object.keys(Q).length}">${ordenarBlocos(e, "habOrder", Q)}</div>`
    );
  }
  const textoLongo = (e) =>
    String(e || "")
      .split(
        `
`,
      )
      .reduce((a, o) => a + Math.max(1, Math.ceil(o.length / 42)), 0) > 5;
  function anotacoes({ ficha: e, notaAberta: a }) {
    let o = ({ a: c, i: l }) => {
        let u = editor.temImagem(c) || textoLongo(c.desc),
          f = a(c);
        return `
          <div class="item-card hab-card anot-card${c.pin ? " pinned" : ""}" data-org="anot" data-oi="${l}">
            <div class="item-top">
              <h4>${c.pin ? '<i class="pin-ico" aria-label="Fixada"></i>' : ""}${util.escapar(c.n)}</h4>
            </div>
            ${c.desc ? `<div class="rit-desc anot-desc${editor.temImagem(c) ? " has-img" : ""}${u && !f ? " clamp" : ""}">${editor.descricao(c)}</div>${u ? `<button class="anot-more" data-a="anotmore" data-i="${l}" aria-expanded="${f}">${f ? "Ler menos" : "Ler mais"}</button>` : ""}` : ""}
            <div class="rit-actions">
              <span style="flex:1"></span>
              <button class="mini-btn${c.pin ? " on" : ""}" data-a="pinanot" data-i="${l}">${c.pin ? "Desafixar" : "Fixar"}</button>
              <button class="mini-btn" data-a="edit" data-l="anot" data-i="${l}">Editar</button>
            </div>
            ${botaoRemover("anot", l, c.n)}
          </div>
        `;
      },
      t = e.anot.map((c, l) => ({ a: c, i: l })),
      r = t.filter((c) => c.a.pin),
      s = t.filter((c) => !c.a.pin),
      i = {};
    r.length &&
      s.length &&
      (i.apin = `<div class="cb-blk" data-blk="apin">${titulo("Fixadas", r.length)}${r.map(o).join("")}</div>`);
    let n = r.length && s.length ? s : [...r, ...s];
    return (
      (i.alist = `<div class="cb-blk" data-blk="alist">${titulo("Anotações", e.anot.length, botaoAdicionar("new", "Adicionar", "Adicionar anotação", "anot"))}${n.length ? n.map(o).join("") : dicaSecao("Registre pistas, nomes e acontecimentos da sessão.")}</div>`),
      `<div class="panel-scroll cb-col" data-ord="anotOrder" data-cnt="${Object.keys(i).length}">${ordenarBlocos(e, "anotOrder", i)}</div>`
    );
  }

  return {
    botaoRemover, contagemRituais, custosRitual, listaRituais, combateMisto, botaoAdicionar, titulo, dicaSecao,
    rituais, atualizarHabilidades, contagemHabilidades, habilidades, anotacoes,
  };
}
