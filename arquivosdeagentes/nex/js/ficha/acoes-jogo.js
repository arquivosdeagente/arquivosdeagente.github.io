function registrarCombateFicha({
  dialogos, condicoes, estado, util, sessao, exibicao, rolagens, personagens, atributos, movimento,
  painel,
}) {
  function limparCondicao(ficha, chave) {
    if (chave === "pv") ficha.morrendoPts = 0;
    if (chave === "san") ficha.insanoPts = 0;
  }
  function salvarRecursos(...chaves) {
    sessao.salvar();
    exibicao.atualizarRecursos(...chaves);
  }
  function ajustarRecurso(chave, passo) {
    const ficha = estado.fichaAtual();
    if (chave === "pe" && passo < 0 && painel.peCena(ficha)) {
      painel.gastarPE(1, ficha);
    } else {
      const valor = ficha.cur[chave];
      const atual = valor == null || valor === "" ? atributos.limites(ficha)[chave] : Number(valor);
      const novo = passo > 0 ? Math.min(999, atual + 1) : Math.max(0, atual - 1);
      ficha.cur[chave] = novo;
      if ((passo > 0 && novo > 0) || (atual > 0 && novo === 0)) limparCondicao(ficha, chave);
    }
    salvarRecursos(chave);
  }
  function restaurarRecurso(chave) {
    const ficha = estado.fichaAtual();
    ficha.cur[chave] = Math.max(atributos.limites(ficha)[chave], Number(ficha.cur[chave]) || 0);
    limparCondicao(ficha, chave);
    salvarRecursos(chave);
  }
  function zerarRecurso(alvo, _, botao) {
    const ficha = estado.fichaAtual();
    const chaves = alvo === "all" ? ["pv", "san", "pe"] : [alvo];
    for (const chave of chaves) {
      if (chave === "pe" && painel.peCena(ficha)) ficha.scenePE = 0;
      ficha.cur[chave] = 0;
      limparCondicao(ficha, chave);
    }
    salvarRecursos(...chaves);
    if (!botao) return;
    botao.dataset.lbl ||= botao.textContent;
    botao.textContent = "✔ Zerado";
    botao.classList.add("done");
    setTimeout(() => {
      if (!botao.isConnected) return;
      botao.textContent = botao.dataset.lbl;
      botao.classList.remove("done");
    }, 1200);
  }

  dialogos.registrar({
    condwin: () =>
      dialogos.abrir(
        "Condições",
        `<p class="dlg-hint">Toque em uma condição para aplicá-la ou removê-la da ficha.</p><div class="cond-grid">${Object.entries(
          condicoes.lista,
        )
          .map(
            ([a, o]) =>
              `<button type="button" class="cond-opt${(estado.fichaAtual().conditions || []).includes(a) ? " on" : ""}" data-a="condadd" data-i="${a}"><b>${a}</b><small>${o.t}</small></button>`,
          )
          .join("")}</div>`,
      ),
    condadd: (a) => {
      let o = estado.fichaAtual().conditions || [];
      (o.includes(a) ? ((o = o.filter((t) => t !== a)), condicoes.lista[a].next && o.push(condicoes.lista[a].next)) : (o = [...o, a]),
        (estado.fichaAtual().conditions = [...new Set(o)]),
        util.buscar("#dlg").close(),
        sessao.salvar(),
        exibicao.renderizar());
    },
    conddel: (a) => {
      ((estado.fichaAtual().conditions = (estado.fichaAtual().conditions || []).filter((o) => o !== a)), sessao.salvar(), exibicao.renderizar());
    },
    attr: (a) => rolagens.teste(personagens.posicoesAtributos[a][0], (Number(estado.fichaAtual().attr[a]) || 0) - condicoes.penalidadeDados(a), 0),
    skill: (a) => rolagens.teste(a, dialogos.dadosPericia(a, estado.fichaAtual()), atributos.bonusPericia(a)),
    train: (nome, _, estrela) => {
      const pericia = atributos.pericia(nome);
      estado.fichaAtual().sk[nome] = { ...pericia, t: pericia.t >= 3 ? 0 : pericia.t + 1 };
      sessao.salvar();
      exibicao.atualizarTreino(nome, estrela);
      movimento.animarTreinamento(nome, pericia.t, atributos.pericia(nome).t);
    },
    inc: chave => ajustarRecurso(chave, 1),
    dec: chave => ajustarRecurso(chave, -1),
    restaurarRecurso,
    zero: zerarRecurso,
    conddot: (condicao, valor) => {
      const ficha = estado.fichaAtual();
      const ponto = Number(valor) || 1;
      const vida = condicao === "morrendo";
      const chave = vida ? "morrendoPts" : "insanoPts";
      const total = Number(ficha[chave]) === ponto ? ponto - 1 : ponto;
      ficha[chave] = Math.max(0, Math.min(3, total));
      salvarRecursos(vida ? "pv" : "san");
    },
  });
}

function registrarHabilidadesFicha({
  dialogos, estado, exibicao, sessao, tipos, painel, util, editor, inventario, oficina, catalogos,
  atributos, personagens, grimorio, rolagens, regras,
}) {
  dialogos.registrar({
    fe: (a) => {
      (estado.alterarFiltros({ fe: estado.filtros().fe === a ? "" : a }), exibicao.renderizar(["right"]));
    },
    fc: (a) => {
      (estado.alterarFiltros({ fc: estado.filtros().fc === +a ? 0 : +a }), exibicao.renderizar(["right"]));
    },
    fclr: () => {
      (estado.alterarFiltros({ fe: "" }), estado.alterarFiltros({ fc: 0 }), exibicao.renderizar(["right"]));
    },
    hfil: (a) => {
      (estado.alterarFiltros({ hf: a }), exibicao.renderizar(["right"]));
    },
    hsep: () => {
      ((estado.fichaAtual().habMerge = []), (estado.fichaAtual().habMix = []), sessao.salvar(), exibicao.renderizar(["right"]));
    },
    premonition: () => {
      estado.fichaAtual().origem === "Profetizado" &&
        (estado.fichaAtual().scenePE == null ? (estado.fichaAtual().scenePE = 2) : delete estado.fichaAtual().scenePE, sessao.salvar(), exibicao.atualizarRecursos("pe"));
    },
    hcast: (a) => {
      let o = estado.fichaAtual().hab[+a];
      if (!o) return;
      let t = tipos.custoHabilidade(o),
        r = painel.peDisponivel(estado.fichaAtual());
      if (t) {
        if (r < t) {
          let s = document.querySelector(`.use-btn[data-a="hcast"][data-i="${+a}"]`);
          s && (s.classList.remove("shake"), s.offsetWidth, s.classList.add("shake"));
          return;
        }
        (painel.gastarPE(t, estado.fichaAtual()), sessao.salvar(), exibicao.atualizarRecursos("pe"));
      }
    },
    new: (a, o) => {
      (util.buscar("#archive").hidden || dialogos.executar("slotload", sessao.repositorio.activeId), editor.editar(o, null));
    },
    edit: (a, o) => {
      if ((o === "anot" && estado.fichaAtual().anot[a]) || (o === "inv" && inventario.itemPersonalizado(estado.fichaAtual().inv[a]))) editor.editar(o, +a);
    },
    melhorias: (a, o) => oficina.abrir(o, +a),
    lib: (a) => {
      (estado.alterarCatalogo({ aprender: a === "aprender" }),
        estado.alterarCatalogo({ libQ: "" }),
        estado.alterarCatalogo({ libC: 0 }),
        estado.alterarCatalogo({ libE: "" }),
        catalogos.abrir(estado.catalogo().aprender ? "Aprender Ritual" : "Grimório de Rituais", catalogos.rituais()));
    },
    libel: (a) => {
      (estado.alterarCatalogo({ libE: estado.catalogo().libE === a ? "" : a }), catalogos.filtrar("libel", estado.catalogo().libE, "#libList", catalogos.listaRituais));
    },
    libtab: (a) => {
      (estado.alterarCatalogo({ libC: +a || 0 }), catalogos.filtrar("libtab", estado.catalogo().libC, "#libList", catalogos.listaRituais));
    },
    versatilidade: catalogos.versatilidade,
    versEscolher: (a) => {
      let o = atributos.limites();
      catalogos.escolherVersatilidade(estado.fichaAtual(), +a) && (atributos.atualizarRecursos(o), dialogos.fechar(util.buscar("#dlg")), sessao.salvar(), exibicao.renderizar());
    },
    pwrlib: () => {
      (estado.alterarCatalogo({ pwQ: "", parQ: "" }), estado.alterarCatalogo({ ppMode: "all" }), catalogos.abrir("Catálogo de Poderes", catalogos.abrirPoderes()));
    },
    ppmode: (a) => {
      catalogos.categoriasPoderes.some((o) => o[0] === a) && (estado.alterarCatalogo({ ppMode: a }), catalogos.filtrar("ppmode", estado.catalogo().ppMode, "#ppList", catalogos.listaPoderes));
    },
    paradd: (a) => {
      let o = personagens.poderesParanormais[+a];
      if (!o) return;
      if (o[0] === "Aprender Ritual") return dialogos.executar("lib", "aprender");
      let t = atributos.limites();
      (estado.fichaAtual().hab.push({ n: o[0], desc: "Poder de " + o[1] + ". " + o[4], pe: o[3] || 0, tipo: "Paranormal" }),
        atributos.atualizarRecursos(t),
        dialogos.fechar(util.buscar("#dlg")),
        sessao.salvar(),
        exibicao.renderizar());
    },
    pwradd: (a) => {
      let o = personagens.poderesDisponiveis(estado.fichaAtual().classe)[+a];
      if (!o) return;
      let t = atributos.limites();
      (estado.fichaAtual().hab.push({ n: o[0], desc: o[1], pe: o[2] || 0, tipo: "Poder" }), atributos.atualizarRecursos(t), dialogos.fechar(util.buscar("#dlg")), sessao.salvar(), exibicao.renderizar());
    },
    add: (a) => {
      let o = grimorio.lista[+a];
      if (o) {
        if (estado.catalogo().aprender) {
          let t = estado.fichaAtual();
          if (o.c > grimorio.circuloMaximo(t.nex) || t.rit.some((s) => s.n === o.n && s.el === o.el)) return;
          let r = personagens.poderesParanormais.find((s) => s[0] === "Aprender Ritual");
          (t.hab.push({
            n: "Aprender Ritual · " + o.n + " (" + o.el + ")",
            desc: "Poder de " + o.el + ". " + r[4],
            pe: r[3],
            tipo: "Paranormal",
          }),
            estado.alterarCatalogo({ aprender: !1 }));
        }
        (estado.fichaAtual().rit.push({ ...o }), dialogos.fechar(util.buscar("#dlg")), sessao.salvar(), exibicao.renderizar());
      }
    },
    rroll: (a, o) => rolagens.rolarDano(estado.fichaAtual().rit[+a].n, estado.fichaAtual().rit[+a][o]),
    tecfx: (a) => {
      (estado.definirTecnologia(a, ((estado.tecnologiaAtual()[a] || 0) + 1) % (regras.limitesTecnologia[a] + 1)), exibicao.renderizar(["right"], { parcial: true }));
    },
    tecuse: () => {
      let a = Object.values(estado.tecnologiaAtual()).reduce((r, s) => r + s, 0),
        o = regras.custoAniquilador() * a,
        t = painel.peDisponivel(estado.fichaAtual());
      if (a) {
        if (t < o) {
          regras.avisar(`PE insuficiente: precisa de ${o}, você tem ${t}.`);
          return;
        }
        (painel.gastarPE(o, estado.fichaAtual()), estado.limparTecnologia(), sessao.salvar(), exibicao.atualizarRecursos("pe"));
      }
    },
  });
}

function registrarMunicaoFicha({
  dialogos, estado, sessao, exibicao, painel, regras, grimorio, rolagens, movimento, atributos,
  personagens, condicoes,
}) {
  dialogos.registrar({
    favarm: (a) => {
      let o = estado.fichaAtual().arm[a].n;
      ((estado.fichaAtual().favArm = estado.fichaAtual().favArm === o ? "" : o), sessao.salvar(), exibicao.renderizar());
    },
    conj: (a, o, t) => {
      let r = estado.fichaAtual().rit[+a],
        s = +t.dataset.pe,
        i = painel.peDisponivel(estado.fichaAtual());
      if (i < s) {
        regras.avisar(`PE insuficiente para ${r.n}: precisa de ${s}, você tem ${i}.`);
        return;
      }
      (painel.gastarPE(s, estado.fichaAtual()),
        sessao.salvar(),
        exibicao.atualizarRecursos("pe"),
        r[o] &&
          !(r.n === "Lâmina do Medo" && r.desc === grimorio.lista.find((n) => n.n === r.n)?.desc) &&
          rolagens.rolarDano(r.n, r[o], 1, "", `−${s} PE · Restam ${i - s} PE`));
      movimento.nexCast(a);
    },
    cast: (a, o) => {
      let t = +a,
        r = +o || 0,
        s = painel.peDisponivel(estado.fichaAtual()),
        i = estado.fichaAtual().cur.san ?? atributos.limites().san;
      if (Number.isFinite(t)) {
        if (s < t) {
          regras.avisar(`PE insuficiente: precisa de ${t}, você tem ${s}.`);
          return;
        }
        if (i < r) {
          regras.avisar(`Sanidade insuficiente: precisa de ${r}, você tem ${i}.`);
          return;
        }
        (painel.gastarPE(t, estado.fichaAtual()), r && (estado.fichaAtual().cur.san = i - r), sessao.salvar(), exibicao.atualizarRecursos("pe", "san"));
      }
    },
    weaponattr: (a, o) => {
      let t = estado.fichaAtual().arm[+a];
      !t ||
        !rolagens.agil(t) ||
        !["FOR", "AGI"].includes(o) ||
        ((t.atributoArma = o),
        sessao.salvar(),
        exibicao.renderizar(),
        queueMicrotask(() =>
          document
            .querySelector(`.wp-card[data-oi="${+a}"] .attack-pick .csel-btn`)
            ?.focus({ preventScroll: !0 }),
        ));
    },
    bayonet: (a) => {
      let o = estado.fichaAtual().arm[+a];
      !o || !rolagens.baioneta(o) || ((o.fixada = !o.fixada), sessao.salvar(), exibicao.renderizar());
    },
    atk: (a) => {
      let o = estado.fichaAtual().arm[+a],
        t = rolagens.dadosAtaque(o);
      rolagens.teste(
        `${o.n} · Ataque / ${personagens.nomesAtributos[t.attr]}`,
        (Number(estado.fichaAtual().attr[t.attr]) || 0) - condicoes.penalidadeDados(t.attr, o.sk),
        atributos.bonusPericia(o.sk) + t.hit,
      );
    },
    dano: (a) => {
      let o = estado.fichaAtual().arm[+a],
        t = rolagens.dadosAtaque(o);
      rolagens.rolarDano(o.n + " · Dano", t.dice, 1, t.extra);
    },
    crit: (a) => {
      let o = estado.fichaAtual().arm[+a],
        t = rolagens.dadosAtaque(o);
      rolagens.rolarDano(o.n + " · Crítico ×" + t.mult, t.dice, t.mult, t.extra);
    },
  });
}

function registrarConsultasFicha({
  dialogos, estado, catalogos, util, movimento, equipamentos, regras, sessao, exibicao, rolagens,
}) {
  dialogos.registrar({
    cat: (e, a) => {
      (estado.alterarCatalogo({ catQ: "" }), estado.alterarCatalogo({ catSub: "" }), catalogos.abrirEquipamentos(a || "all"));
    },
    cattab: (e, a) => {
      if (a === estado.catalogo().catG) return;
      (catalogos.abrirEquipamentos(a),
        (util.buscar("#dlg .dlg-body").scrollTop = 0),
        movimento.nexEnterList(util.buscar("#catList")),
        util.buscar("#dlg [data-a=cattab][aria-pressed=true]")?.focus({ preventScroll: !0 }));
    },
    catsub: (e, a) => {
      (estado.alterarCatalogo({ catSub: a || "" }), catalogos.filtrar("catsub", estado.catalogo().catSub, "#catList", catalogos.listarEquipamentos));
    },
    catadd: (e, a, o) => {
      const r = regras.itemCatalogo(a, +e);
      if (!r) return false;
      const t = a === "arm" ? "arm" : "inv";
      if (!regras.validarCarga(regras.simularItem(estado.fichaAtual(), t, r))) return !1;
      if ((estado.fichaAtual()[t].push(r), sessao.salvar(), exibicao.renderizar(), o)) {
        let s = estado.fichaAtual()[t].filter((i) => i.n === r.n).length;
        (o.closest(".preview-card").classList.add("on"),
          (o.querySelector(".preview-count").textContent = "×" + s),
          regras.foraDaOrdem() || catalogos.notificar(`${r.n} · ${s} na ficha`));
      }
      return !0;
    },
    catmun: (e) => {
      let a = equipamentos.armas[+e][8],
        o = equipamentos.itens.mun.findIndex((r) => r[0] === a),
        t = estado.catalogo().catG;
      o < 0 || (dialogos.executar("catadd", o, "mun") !== !1 && catalogos.abrirEquipamentos(t));
    },
    consumeItem: (e) => rolagens.salvarAlteracao(rolagens.consumir(estado.fichaAtual().inv[+e])),
    reload: (e) => rolagens.salvarAlteracao(rolagens.recarregar(estado.fichaAtual().arm[+e])),
    usar: (e) => rolagens.salvarAlteracao(rolagens.disparar(estado.fichaAtual().arm[+e], 1)),
    rajada: (e) => {
      let a = estado.fichaAtual().arm[+e];
      if (!a || !rolagens.aceitaMelhoria("auto", a) || !rolagens.disparar(a, 10)) return;
      (sessao.salvar(), exibicao.renderizar(["right"]));
      let o = rolagens.dadosAtaque(a),
        t = o.dice.replace(/(\d*)d(\d+)/i, (r, s, i) => Number(s || 1) + 2 + "d" + i);
      rolagens.rolarDano(a.n + " · Rajada", t, 1, o.extra);
    },
  });
}
