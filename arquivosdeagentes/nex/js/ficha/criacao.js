function montarCriacaoFicha({
  trilhas, util, regras, editor, equipamentos, personagens, rolagens, catalogos, estado, sessao,
  seletores, dialogos, grimorio, movimento, exibicao, agentes, arquivos, campos,
}) {
  const { hbListHtml: lista, hbBodyHtml: corpoBiblioteca } = (function () {
    const chaveBiblioteca = "ficha_op_biblioteca_v1",
      categorias = {
        rituais: {
          label: "Rituais",
          um: "ritual",
          novo: "Novo ritual",
          dica: "Defina elemento, círculo, custos, efeitos e dados de cada versão.",
        },
        municoes: {
          label: "Munições",
          um: "pacote de munição",
          novo: "Novo pacote",
          dica: "Escolha uma munição compatível com sua arma e a quantidade do pacote.",
        },
        itens: {
          label: "Itens",
          um: "item",
          novo: "Novo item",
          dica: "Equipamentos, consumíveis e objetos próprios.",
        },
        armas: {
          label: "Armas",
          um: "arma",
          novo: "Nova arma",
          dica: "Armas e ataques com dano, crítico e munição.",
        },
        habs: {
          label: "Habilidades",
          um: "habilidade",
          novo: "Nova habilidade",
          dica: "Poderes, passivas e habilidades de origem ou classe.",
        },
        trilhas: {
          label: "Trilhas",
          um: "trilha",
          novo: "Nova trilha",
          dica: "Trilhas novas aparecem na lista de Trilha da classe escolhida, com as 4 habilidades por NEX.",
        },
      };
    let biblioteca = Object.fromEntries(Object.keys(categorias).map((E) => [E, []])),
      categoriaAtual = "itens",
      rascunho = {};
    function i(E, p) {
      if (!p || typeof p.n != "string" || Array.isArray(p)) return null;
      if (E === "trilhas") {
        if (
          !Object.hasOwn(trilhas.porClasse, p.classe) ||
          p.n in Object.prototype ||
          trilhas.oficial(p.n) ||
          !Array.isArray(p.hab) ||
          !p.hab.every((b) => Array.isArray(b) && b.every((q) => typeof q == "string"))
        )
          return null;
      } else if (Object.values(p).some((b) => b != null && typeof b == "object")) return null;
      return { ...p, id: typeof p.id == "string" && p.id ? p.id : util.novoId() };
    }
    function n() {
      try {
        let E = JSON.parse(localStorage.getItem(chaveBiblioteca) || "null");
        for (let p of Object.keys(biblioteca))
          Array.isArray(E?.[p]) && (biblioteca[p] = E[p].map((b) => i(p, b)).filter(Boolean));
      } catch {
        regras.avisar("Não foi possível ler a biblioteca deste navegador.");
      }
    }
    function c(E) {
      try {
        localStorage.setItem(chaveBiblioteca, JSON.stringify(E));
      } catch {
        return (regras.avisar("Biblioteca não salva. Verifique o espaço e as permissões do navegador."), !1);
      }
      return ((biblioteca = E), trilhas.atualizar(biblioteca.trilhas), !0);
    }
    const camposCategoria = {
      itens: [...editor.formularios.inv, ...editor.camposUso],
      municoes: [
        ["n", "Nome do pacote"],
        ["mun", "Munição compatível", equipamentos.municoes.slice(1)],
        ["cat", "Categoria", ["0", "I", "II", "III", "IV"]],
        ["esp", "Espaços de carga"],
        ["qm", "Quantidade por pacote", "count"],
      ],
      armas: [
        ["n", "Nome da Arma"],
        ["sk", "Perícia de Ataque", ["Luta", "Pontaria", "Ocultismo"]],
        ["agil", "Arma ágil (Luta)", ["Automático", "Sim", "Não"]],
        ["dano", "Dano (ex: 1d10+3)"],
        ["crit", "Crítico (ex: 19/x3)"],
        ["cat", "Categoria", ["0", "I", "II", "III", "IV"]],
        ["alc", "Alcance (ex: Curto)"],
        ["tipo", "Tipo de dano", Object.values(equipamentos.tiposDano)],
        ["esp", "Espaços de Carga"],
        ["cap", "Capacidade do carregador (0 = sem munição)"],
        ["mun", "Munição usada", equipamentos.municoes],
        ["desc", "Modificações & Notas", 1],
      ],
      rituais: editor.formularios.rit,
      habs: editor.formularios.hab,
    };
    function u(E) {
      return E === "municoes"
        ? { n: "", mun: equipamentos.municoes[1], cat: "0", esp: 1, qm: 20, desc: "" }
        : E === "itens"
          ? { n: "", cat: "0", esp: 1, desc: "" }
          : E === "armas"
            ? {
                n: "",
                sk: "Luta",
                dano: "1d8",
                crit: "19/x2",
                cat: "0",
                alc: "—",
                tipo: "Impacto",
                esp: 1,
                cap: 0,
                mun: "Nenhuma",
                desc: "",
              }
            : E === "rituais"
              ? {
                  n: "",
                  el: "Energia",
                  c: 1,
                  nor: "",
                  dis: "",
                  ver: "",
                  pd: 2,
                  pv: 5,
                  exec: "Padrão",
                  alc: "Toque",
                  alvo: "1 ser",
                  dur: "Instantânea",
                  desc: "",
                }
              : E === "habs"
                ? { n: "", pe: 0, tipo: "Poder", desc: "" }
                : { n: "", classe: "Ocultista", hab: personagens.marcosTrilha.map(() => ["", ""]) };
    }
    const buscarPorId = (E, p) => (biblioteca[E] || []).find((b) => b.id === p);
    function Q(E, p) {
      if (E === "municoes") return `${p.mun} • ${rolagens.inteiro(p.qm)} un. • Cat. ${p.cat} • ${p.esp} esp.`;
      if (E === "itens") {
        const info = `Cat. ${p.cat} • ${editor.resumoEspacos(p)}`;
        if (!rolagens.inteiro(p.usesMax)) return info;
        const restantes = p.usesLeft ?? p.usesMax;
        if (p.n === "Cicatrizante" && +restantes === 3 && +p.usesMax === 3) return info + " • 3 usos";
        return info + ` • ${restantes}/${p.usesMax}`;
      }
      if (E === "armas")
        return `${p.dano} • Crít ${p.crit} • ${p.sk} • Cat. ${p.cat}${rolagens.agil(p) ? " • Força ou Agilidade" : ""}`;
      if (E === "rituais") return `${p.el} • ${p.c}º círculo`;
      if (E === "habs") return `${p.tipo || "Poder"}${+p.pe ? ` • ${p.pe} PE` : ""}`;
      let b = (p.hab || []).filter((q) => q && (q[0] || q[1])).length;
      return `${p.classe} • ${b}/${personagens.marcosTrilha.length} habilidades`;
    }
    function g(E, p) {
      return E === "municoes"
        ? ""
        : E === "trilhas"
          ? (p.hab || [])
              .filter((b) => b && b[0])
              .map((b) => b[0])
              .join(" · ")
          : p.desc || "";
    }
    function m(E, p) {
      if (E === "rituais") return catalogos.detalhesRitual(p);
      if (E === "trilhas")
        return (
          catalogos.detalhes(Q(E, p)) + p.hab.map(([C, V], S) => (C || V ? catalogos.detalhes("NEX " + personagens.marcosTrilha[S] + "%", C) + catalogos.descricao(V) : "")).join("")
        );
      let b = E === "armas" ? [p.alc, p.tipo, p.esp + " esp.", p.mun, p.cap ? p.cap + " tiros" : ""] : [],
        q = E === "habs" || (E === "itens" && !rolagens.usaMunicao(p));
      return catalogos.detalhes(Q(E, p), ...b) + (q ? catalogos.descricao(p.desc) : "");
    }
    function h() {
      let E = regras.textoBusca(estado.catalogo().hbQ),
        p = biblioteca[categoriaAtual],
        b = p.filter((q) => !E || regras.textoBusca([q.n, Q(categoriaAtual, q), g(categoriaAtual, q)].join(" ")).includes(E));
      return p.length
        ? b.length
          ? b
              .map((q) =>
                catalogos.cartao({
                  name: q.n,
                  library: !0,
                  action: sessao.repositorio.temFicha ? "hbadd" : "",
                  i: q.id,
                  group: categoriaAtual,
                  detail:
                    m(categoriaAtual, q) +
                    `
    <div class="hb-btns">
      <button type="button" class="mini-btn" data-a="hbedit" data-i="${util.escapar(q.id)}" data-l="${categoriaAtual}">Editar</button>
      <button type="button" class="mini-btn danger" data-a="hbdel" data-i="${util.escapar(q.id)}" data-l="${categoriaAtual}">Excluir</button>
    </div>`,
                }),
              )
              .join("")
          : `<div class="hb-empty">Nada encontrado para "<b>${util.escapar(estado.catalogo().hbQ)}</b>".</div>`
        : "";
    }
    function A() {
      let E = categorias[categoriaAtual];
      return `<div class="hb-subs">${Object.entries(categorias)
        .map(
          ([b, q]) =>
            `<button type="button" class="mini-btn${b === categoriaAtual ? " on" : ""}" data-a="hbsub" data-l="${b}">${q.label}${biblioteca[b].length ? ` <b>${biblioteca[b].length}</b>` : ""}</button>`,
        )
        .join("")}</div>
    <div class="hb-actions">
      <button type="button" class="slot-action-card accent" data-a="hbnew" data-l="${categoriaAtual}">Criar</button>
      <div class="search-box">
        <input id="hbSearch" type="search" enterkeyhint="search" placeholder="Buscar em ${util.escapar(E.label)}…" value="${util.escapar(estado.catalogo().hbQ)}" aria-label="Buscar na biblioteca">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>
      </div>
    </div>
    ${!sessao.repositorio.temFicha && biblioteca[categoriaAtual].length ? '<p class="dlg-hint">Crie ou importe uma ficha para adicionar itens a ela.</p>' : ""}
    <div class="hb-list" id="hbList">${h()}</div>
    <div class="hb-io">
      <button type="button" class="mini-btn" data-a="hbexp">Exportar biblioteca</button>
      <button type="button" class="mini-btn" data-a="hbimp">Importar biblioteca</button>
    </div>`;
    }
    function P(E, p) {
      if (!categorias[E]) return;
      let b = p ? buscarPorId(E, p) : null;
      ((rascunho = JSON.parse(JSON.stringify(b || u(E)))), E === "armas" && (rascunho.agil ||= "Automático"));
      let q;
      if (E === "trilhas") {
        let C = Object.keys(trilhas.porClasse).filter((V) => V !== "Mundano");
        (C.includes(rascunho.classe) || (rascunho.classe = C[0]),
          (q = `<div class="form-grid-2">
      <div class="form-span-2 hb-trail-row"><span class="hb-lbl">Nome da Trilha</span><input id="f_n" value="${util.escapar(rascunho.n)}"></div>
      <div class="form-span-2 hb-trail-row"><span class="hb-lbl">Classe</span>${seletores.criar({
        key: "_hb.classe",
        val: rascunho.classe,
        options: C,
        variant: "csel-box",
        onPick: (V) => {
          rascunho.classe = V;
        },
      })}</div>
      ${personagens.marcosTrilha.map(
        (V, S) => `<div class="form-span-2 hb-trail-row"><span class="hb-lbl">Habilidade — NEX ${V}%</span>
        <input id="f_a${S}n" placeholder="Nome da habilidade" value="${util.escapar((rascunho.hab[S] || [])[0] || "")}">
        <textarea id="f_a${S}d" rows="3" placeholder="Descrição e custos (ex.: 2 PE)">${util.escapar((rascunho.hab[S] || [])[1] || "")}</textarea></div>`,
      ).join("")}
    </div>
    <p class="dlg-hint">Custos escritos como “2 PE” na descrição viram botão de uso na ficha.</p>`));
      } else
        q =
          '<div class="form-grid-2">' +
          camposCategoria[E].map(([C, V, S]) => {
            if (E === "itens" && C === "esp") return editor.campoCarga(rascunho);
            let $ = C === "n" || S === 1 || (E === "itens" && C === "cat"),
              N;
            return (
              Array.isArray(S)
                ? (N = `<div style="margin-top:4px">${seletores.criar({
                    key: "_hb." + C,
                    val: rascunho[C],
                    options: S,
                    variant: "csel-box",
                    onPick: (L) => {
                      rascunho[C] = L;
                    },
                  })}</div>`)
                : S === "count"
                  ? (N = editor.campoUso(C, C === "usesLeft" && !rascunho.usesMax ? "" : rascunho[C]))
                  : S === 1
                    ? (N = `<textarea id="f_${C}" rows="3">${util.escapar(rascunho[C])}</textarea>`)
                    : (N = `<input id="f_${C}" value="${util.escapar(rascunho[C])}">`),
              `<label class="${$ ? "form-span-2" : ""}">${V}${N}</label>`
            );
          }).join("") +
          "</div>";
      dialogos.abrir(
        (b ? "Editar " : "Criar ") + categorias[E].um,
        q,
        () => {
          let C = { ...rascunho };
          if (E === "trilhas") {
            for (
              C.n = util.buscar("#f_n").value.trim() || "Trilha sem nome", trilhas.oficial(C.n) && (C.n += " (criada)");
              biblioteca.trilhas.some(($) => $.id !== C.id && $.n === C.n);

            )
              C.n += " 2";
            C.hab = personagens.marcosTrilha.map(($, N) => [util.buscar("#f_a" + N + "n").value.trim(), util.buscar("#f_a" + N + "d").value.trim()]);
          } else
            (camposCategoria[E].forEach(([$, , N]) => {
              if (!Array.isArray(N) && !(E === "itens" && $ === "esp")) C[$] = util.buscar("#f_" + $).value;
            }),
              (C.n = String(C.n).trim() || "Sem nome"),
              E === "itens" && editor.lerUsos(C),
              E === "municoes" && (C.qm = Math.max(1, rolagens.inteiro(C.qm))),
              E === "rituais" && ((C.c = +C.c || 1), (C.el = grimorio.normalizarElemento(C.el))));
          if (E === "itens" && !editor.lerCarga(C)) return false;
          if (((C.id = C.id || util.novoId()), !i(E, C)))
            return (regras.avisar("Confira os dados da criação e o nome da trilha."), !1);
          let V = biblioteca[E].slice(),
            S = V.findIndex(($) => $.id === C.id);
          if ((S < 0 ? V.unshift(C) : (V[S] = C), !c({ ...biblioteca, [E]: V }))) return !1;
          ((categoriaAtual = E), estado.alterarCatalogo({ hbQ: "" }), setTimeout(() => abrir(), 0));
        },
        { okLabel: b ? "Salvar" : "Criar" },
      );
      if (E === "itens") editor.ativarCarga(rascunho);
    }
    return (
      dialogos.registrar({
        hbsub: (E, p) => {
          (categorias[p] && ((categoriaAtual = p), estado.alterarCatalogo({ hbQ: "" })), abrir());
          let b = util.buscar("#dlg .dlg-body");
          b && (b.scrollTop = 0);
          movimento.nexEnterList(util.buscar("#hbList"));
        },
        hbnew: (E, p) => P(p, null),
        hbedit: (E, p) => P(p, E),
        hbdel: (E, p) => {
          let b = buscarPorId(p, E);
          b &&
            dialogos.abrir(
              "Excluir " + categorias[p].um + "?",
              dialogos.confirmacao(
                `Excluir <b>${util.escapar(b.n)}</b> da biblioteca? Cópias já adicionadas às fichas não são removidas.`,
              ),
              () => {
                if (!c({ ...biblioteca, [p]: biblioteca[p].filter((q) => q.id !== E) })) return !1;
                setTimeout(() => abrir(), 0);
              },
              { size: "sm", danger: !0, okLabel: "Excluir" },
            );
        },
        hbadd: (E, p) => {
          if (!sessao.repositorio.temFicha) return;
          let b = buscarPorId(p, E);
          if (b) {
            if (["itens", "municoes", "armas"].includes(p)) {
              let q = p === "armas" ? "arm" : "inv",
                C =
                  q === "inv"
                    ? { n: b.n, cat: b.cat, esp: regras.espacosBase(b), desc: b.desc }
                    : {
                        n: b.n,
                        sk: b.sk,
                        agil: b.agil || "Automático",
                        dano: b.dano,
                        crit: b.crit,
                        cat: b.cat,
                        alc: b.alc || "—",
                        tipo: Object.keys(equipamentos.tiposDano).find((V) => equipamentos.tiposDano[V] === b.tipo) || "I",
                        esp: regras.espacosBase(b),
                        desc: b.desc,
                        mun: b.mun || "Nenhuma",
                        cap: +b.cap || 0,
                        carga: 0,
                      };
              if (p === "itens" && !regras.descontoMilitar(b)) C.bonusCarga = regras.bonusCarga(b);
              if (
                (p === "municoes"
                  ? ((C.desc = ""), (C.mun = b.mun), (C.qm = C.qmax = Math.max(1, rolagens.inteiro(b.qm))))
                  : p === "itens" &&
                    b.usesMax != null &&
                    ((C.usesMax = rolagens.inteiro(b.usesMax)),
                    (C.usesLeft = Math.min(C.usesMax, rolagens.inteiro(b.usesLeft ?? C.usesMax)))),
                !regras.validarCarga(regras.simularItem(estado.fichaAtual(), q, C)))
              ) {
                catalogos.notificar("Limite excedido");
                return;
              }
              estado.fichaAtual()[q].push(C);
            } else if (p === "rituais")
              estado.fichaAtual().rit.push(
                Object.assign(grimorio.ritual(b.n, b.el, +b.c || 1), {
                  nor: b.nor,
                  dis: b.dis,
                  ver: b.ver,
                  pd: b.pd,
                  pv: b.pv,
                  exec: b.exec,
                  alc: b.alc,
                  alvo: b.alvo,
                  dur: b.dur,
                  res: b.res || "",
                  bon: b.bon || "",
                  desc: b.desc,
                }),
              );
            else if (p === "habs") estado.fichaAtual().hab.push({ n: b.n, pe: b.pe, tipo: b.tipo, desc: b.desc });
            else
              return estado.fichaAtual().classe !== b.classe
                ? catalogos.notificar("Só para " + b.classe)
                : ((estado.fichaAtual().trilha = b.n),
                  sessao.salvar(),
                  exibicao.renderizar(),
                  catalogos.notificar(+estado.fichaAtual().nex < 10 ? "✓ Aparece no NEX 10%" : "✓ Trilha definida"));
            (sessao.salvar(), exibicao.renderizar(), util.buscar("#archive").hidden || agentes.listar(), catalogos.notificar(b.n + " · Adicionado"));
          }
        },
        hbexp: () => arquivos.exportar({ tipo: "ficha_op_biblioteca", versao: 1, ...biblioteca }, "biblioteca_ordem_paranormal.json"),
        hbimp: () =>
          campos.lerJson((E) => {
            let p = Object.keys(biblioteca);
            if (!p.some((C) => Array.isArray(E?.[C]))) return regras.avisar("Selecione um arquivo de biblioteca.");
            let b = { ...biblioteca },
              q = new Set(biblioteca.trilhas.map((C) => C.n));
            for (let C of p) {
              if (!(C in E)) continue;
              if (!Array.isArray(E[C])) return regras.avisar("Biblioteca inválida. Nada foi importado.");
              let V = (b[C] = biblioteca[C].slice()),
                S = new Map(V.map(($) => [$.id, $]));
              for (let $ of E[C]) {
                let N = i(C, $);
                if (!N) return regras.avisar("Criação inválida. Nada foi importado.");
                let L = S.get(N.id);
                if (!(L && JSON.stringify(L) === JSON.stringify(N))) {
                  if ((L && (N.id = util.novoId()), C === "trilhas")) {
                    let w = 2;
                    for (; q.has(N.n); ) N.n = $.n + " " + w++;
                    q.add(N.n);
                  }
                  (V.push(N), S.set(N.id, N));
                }
              }
            }
            c(b) && abrir();
          }),
      }),
      n(),
      trilhas.atualizar(biblioteca.trilhas),
      { hbListHtml: h, hbBodyHtml: A }
    );
  })();
  function abrir() {
    (catalogos.abrir("Central de Criação", corpoBiblioteca()), util.buscar("#dlg").classList.add("hub-dlg"));
  }

  return {
    lista, abrir,
  };
}
