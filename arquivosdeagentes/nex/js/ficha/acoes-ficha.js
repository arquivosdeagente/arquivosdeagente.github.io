function registrarNavegacaoFicha({
  primeiraFicha, persistencia, apiFicha,
  dialogos, util, ciclo, agentes, sessao, estado, temas, campos, modelo, regras, exibicao,
}) {
  dialogos.registrar({
    inicio: () => {
      (util.buscar("#archive").hidden && ciclo.salvar(), agentes.mostrar(), util.buscar("#archiveTitle").focus({ preventScroll: !0 }));
    },
    agentfavorite: (a) => {
      util.buscar("#dlg").close();
      agentes.organizador.favoritar(a);
    },
    agentoptions: (a) => {
      if (util.buscar("#archive").hidden) return;
      let o = sessao.repositorio.switchTo(a);
      o && (estado.selecionarFicha(o), temas.aplicar(), agentes.menu(o));
    },
    slotload: (a) => {
      let o = sessao.repositorio.switchTo(a);
      o && (estado.selecionarFicha(o), util.buscar("#dlg")?.open && util.buscar("#dlg").close(), agentes.abrirAgente());
    },
    slotnew: (a, modo) => {
      const arquivo = sessao.repositorio;
      const conta = arquivo.accountScope;
      const oferecer = a !== "starter" && !arquivo.slots.length;
      function abrir(preparar) {
        const janela = util.buscar("#dlg");
        if (janela.open) janela.close();
        if (conta !== arquivo.accountScope || (oferecer && arquivo.slots.length)) {
          agentes.mostrar();
          return;
        }
        if (!sessao.verificarLimite()) return;
        const ficha = arquivo.createSlot(a === "starter");
        estado.selecionarFicha(ficha);
        if (preparar) {
          preparar(ficha);
          sessao.salvar();
        }
        agentes.abrirAgente();
      }
      if (oferecer && modo !== "livre") primeiraFicha(abrir, conta, modo);
      else abrir();
    },
    slotdup: (a) => {
      if (!sessao.verificarLimite()) return;
      let o = sessao.repositorio.duplicateSlot(a);
      o && (util.buscar("#dlg").close(), agentes.listar(), agentes.focar(o.id));
    },
    slotimp: () => {
      campos.lerJson((a) => {
        if (Array.isArray(a?.slots)) {
          if (!sessao.verificarLimite(a.slots.length)) return;
          if ((a.slots.forEach(modelo.limitarAtributos), !a.slots.length || !a.slots.every(window.validarFicha))) {
            regras.avisar("Backup inválido. Nenhuma ficha foi importada.");
            return;
          }
          let o = Math.max(
              0,
              a.slots.findIndex((r) => r.id === a.activeId),
            ),
            t = a.slots.map((r) => ({ ...modelo.normalizarFicha(r), id: util.novoId(), ts: Date.now() }));
          (estado.selecionarFicha(sessao.repositorio.prependSlots(t, o)), sessao.repositorio.persist());
        } else {
          if ((modelo.limitarAtributos(a), !window.validarFicha?.(a))) return regras.avisar("Arquivo de ficha inválido.");
          if (!sessao.verificarLimite()) return;
          estado.selecionarFicha(sessao.repositorio.importSlot(a));
        }
        (util.buscar("#dlg")?.open && util.buscar("#dlg").close(), agentes.abrirAgente());
      });
    },
    slotdel: id => {
      const arquivo = sessao.repositorio;
      const conta = arquivo.accountScope;
      const ficha = arquivo.slots.find(item => item.id === id);
      if (!ficha || arquivo.slots.length <= 1) return;
      const janela = util.buscar("#dlg");
      async function mover(botao) {
        if (botao.disabled) return;
        botao.disabled = true;
        try {
          if (conta) {
            if (!await apiFicha.confirmarArquivo(conta)) throw Error();
          } else await persistencia.revisoesLocais(null, ficha);
          if (!botao.isConnected || !janela.open || janela.inert || arquivo.accountScope !== conta) return;
          if (!arquivo.slots.includes(ficha) || !arquivo.deleteSlot(id)) throw Error();
          estado.selecionarFicha(sessao.obterAtiva());
          janela.close();
          agentes.listar();
          agentes.focar(arquivo.activeId);
          if (conta) void apiFicha.confirmarArquivo(conta);
        } catch {
          if (botao.isConnected && janela.open) {
            botao.disabled = false;
            regras.avisar(conta ? "Sincronize a conta e verifique se o backup está ativo." : "Não foi possível gravar a cópia local. Confira o espaço do navegador.");
          }
        }
      }
      dialogos.abrir(
        "Mover para a lixeira?",
        dialogos.confirmacao("Você poderá recuperar a ficha por até 30 dias " + (conta ? "nesta conta." : "neste navegador.")),
        () => {
          void mover(janela.querySelector('[data-a="ok"]'));
          return false;
        },
        { size: "sm", danger: true, okLabel: "Mover para a lixeira" },
      );
    },
  });
}

function registrarCadastroFicha({
  dialogos, sessao, criacao, util, regras, estado, exibicao, layout, rolagens, progressao, personagens,
  atributos, seletores, campos, imagens, painel,
}) {
  dialogos.registrar({
    criar: () => {
      if (!sessao.repositorio.temFicha) return criacao.abrir();
      dialogos.abrir(
        "Criar",
        `
    <div class="criar-menu creation-options">
      <h3>${util.buscar("#archive").hidden ? "Nesta ficha" : "Na ficha: " + util.escapar(sessao.repositorio.getActive().personagem?.trim() || "Agente sem nome")}</h3>
      <button type="button" data-a="new" data-l="inv"><span><b>Item</b><small>Equipamento, carga e usos</small></span></button>
      <button type="button" data-a="new" data-l="arm"><span><b>Arma ou ataque</b><small>Dano, crítico e munição</small></span></button>
      <button type="button" data-a="new" data-l="rit"><span><b>Ritual</b><small>Conjuração e custos</small></span></button>
      <button type="button" data-a="new" data-l="hab"><span><b>Habilidade ou poder</b><small>Custo em PE e efeitos</small></span></button>
      <button type="button" data-a="new" data-l="anot"><span><b>Anotação</b><small>Texto e imagens da campanha</small></span></button>
      <h3>Biblioteca</h3>
      <button type="button" data-a="hbnew" data-l="municoes"><span><b>Munição</b><small>Pacote para uma arma</small></span></button>
      <button type="button" data-a="hbnew" data-l="trilhas"><span><b>Trilha</b><small>Habilidades por NEX</small></span></button>
      <button type="button" data-a="hbsub" data-l="itens"><span><b>Minha biblioteca</b><small>Gerenciar e reutilizar criações</small></span></button>
    </div>`,
        null,
        { closeLabel: "Fechar" },
      );
    },
    fullscreen: async () => {
      let a = document.documentElement;
      if (estado.navegacao().compactMode) estado.alterarNavegacao({ compactMode: !1 });
      else if (document.fullscreenElement || document.webkitFullscreenElement)
        await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else {
        let o = a.requestFullscreen || a.webkitRequestFullscreen;
        try {
          o ? await o.call(a) : estado.alterarNavegacao({ compactMode: !0 });
        } catch {
          estado.alterarNavegacao({ compactMode: !0 });
        }
      }
      (exibicao.atualizarTelaCheia(), layout.agendarAjuste());
    },
    dice: () =>
      dialogos.abrir(
        "Rolador Rápido de Dados",
        `
    <div class="dlg-section-title first">Dados rápidos</div>
    <div class="dice-quick">
      ${["1d20", "1d100", "1d12", "1d10", "1d8", "1d6", "1d4", "3d6"].map((a) => `<button type="button" class="dice-btn" data-a="qroll" data-i="${a}">${a}</button>`).join("")}
    </div>
    <div class="dlg-section-title">Fórmula personalizada</div>
    <div class="dice-custom">
      <input id="customDice" placeholder="ex: 2d8+4, 4d6-1" value="1d20" aria-label="Fórmula de dados">
      <button type="button" class="dice-btn go" data-a="rollcustom">Rolar</button>
    </div>
    <div id="diceInlineRes" class="dice-result" role="status" aria-atomic="true"><span class="dice-empty">Escolha um dado para rolar</span></div>
  `,
        null,
        { size: "sm" },
      ),
    qroll: (a) => {
      let o = rolagens.calcularDano(`Rolagem (${a})`, a),
        t = util.buscar("#diceInlineRes");
      t && o && (t.innerHTML = `<strong>${o.sum}</strong> <small>(${util.escapar(a)}: ${o.parts.join(" ")})</small>`);
    },
    rollcustom: () => {
      let a = util.buscar("#customDice")?.value || "1d20",
        o = rolagens.calcularDano(`Rolagem (${a})`, a),
        t = util.buscar("#diceInlineRes");
      t &&
        (t.innerHTML = o
          ? `<strong>${o.sum}</strong> <small>(${util.escapar(a)}: ${o.parts.join(" ")})</small>`
          : "Fórmula inválida");
    },
    trackability: (a) => {
      let o = progressao.chaveTrilha(estado.fichaAtual(), +a),
        t = estado.fichaAtual().trackAbilities?.[o] || {};
      dialogos.abrir(
        `Habilidade da Trilha • NEX ${a}%`,
        `
      <label>Nome da habilidade
        <input id="trackAbilityName" value="${util.escapar(t.name || "")}" placeholder="Nome conforme o livro">
      </label>
      <label style="margin-top:8px">Descrição e efeito
        <textarea id="trackAbilityDesc" rows="5" placeholder="Cadastre o efeito da habilidade da sua trilha...">${util.escapar(t.desc || "")}</textarea>
      </label>
      <small style="color:var(--muted)">O desbloqueio é automático; este cadastro permite inserir o texto da habilidade da sua edição/livro.</small>
    `,
        () => {
          ((estado.fichaAtual().trackAbilities = estado.fichaAtual().trackAbilities || {}),
            (estado.fichaAtual().trackAbilities[o] = {
              name: util.buscar("#trackAbilityName").value.trim(),
              desc: util.buscar("#trackAbilityDesc").value.trim(),
            }));
        },
      );
    },
    applyori: () => {
      let a = personagens.origens[estado.fichaAtual().origem];
      if (!a) return;
      a.sk.forEach((t) => {
        atributos.pericia(t).t < 1 && (estado.fichaAtual().sk[t] = { ...atributos.pericia(t), t: 1 });
      });
      let o = `${a.pow} (Origem: ${estado.fichaAtual().origem})`;
      (estado.fichaAtual().hab.some((t) => t.n === o) || estado.fichaAtual().hab.push({ n: o, pe: personagens.custoOrigem(estado.fichaAtual().origem), desc: a.desc }),
        sessao.salvar(),
        exibicao.renderizar());
    },
    csel: (a, o, t) => seletores.abrir(a, t),
    cselopt: (a, o, t) => {
      let r = t.matches(":focus-visible"),
        s = seletores.obter(a);
      if (!s) return seletores.fechar();
      let i = s.normOpts.find((c) => String(c.val) === String(o)),
        n = i ? i.val : o;
      if (s.multi) return seletores.alternarOpcao(a, s, n);
      if (((s.val = n), s.onPick)) {
        s.onPick(n);
        const botao = document.querySelector(`[data-csel="${a}"] .csel-btn`);
        seletores.fechar();
        if (botao) {
          const valor = i ? i.label : String(n);
          botao.querySelector(".csel-val").textContent = valor;
          if (s.label) botao.setAttribute("aria-label", s.label + " atual: " + valor);
          if (r) botao.focus({ preventScroll: true });
        }
      } else {
        seletores.fechar();
        if (!s.key) return;
        const classe = s.key === "classe";
        if (!classe || n !== estado.fichaAtual().classe) {
          campos.atualizarCampo(s.key, n);
          sessao.salvar();
          exibicao.renderizar();
        }
        if (r) document.querySelector(`#app [data-field="${CSS.escape(s.key)}"] .csel-btn`)?.focus({ preventScroll: true });
        if (classe) painel.mostrarHabilidadesClasse(estado.fichaAtual(), r);
      }
    },
    avatar: () => (estado.fichaAtual().avatar ? imagens.recortar(estado.fichaAtual().avatarSrc || estado.fichaAtual().avatar, estado.fichaAtual().avatarFit) : dialogos.executar("avatarpick")),
    avatarpick: () => imagens.selecionar((a) => imagens.recortar(a, null), 960, 0.86),
    avatarclear: () => {
      ((estado.fichaAtual().avatar = ""), (estado.fichaAtual().avatarSrc = ""), (estado.fichaAtual().avatarFit = null), util.buscar("#dlg").close(), sessao.salvar(), exibicao.renderizar());
    },
  });
}

function registrarAparenciaFicha({
  dialogos, estado, sessao, temas, util, atributos, exibicao, imagens, painel, condicoes, regras,
  movimento,
}) {
  dialogos.registrar({
    settheme: (a) => {
      ((estado.fichaAtual().theme = a), (estado.fichaAtual().customColors = null), sessao.salvar(), temas.aplicar(), dialogos.executar("cfg"));
    },
    savetheme: () => {
      let a = document.getElementById("svThemeName"),
        o = ((a && a.value) || "").trim().slice(0, 24);
      if (!o) {
        a && (a.focus(), (a.placeholder = "Dê um nome ao tema"));
        return;
      }
      let t = temas.listarSalvos(),
        r = {
          id: "st" + Date.now().toString(36),
          name: o,
          colors: temas.coresPersonalizadas(),
          bars: temas.coresBarras(),
          panelAlpha: estado.fichaAtual().panelAlpha ?? 84,
        },
        s = t.findIndex((i) => i.name.toLowerCase() === o.toLowerCase());
      (s >= 0 ? ((r.id = t[s].id), (t[s] = r)) : t.push(r), temas.salvar(t), (a.value = ""), dialogos.executar("cfg"));
    },
    applysaved: (a) => {
      let o = temas.listarSalvos().find((t) => t.id === a);
      o &&
        ((estado.fichaAtual().customColors = JSON.parse(JSON.stringify(o.colors))),
        (estado.fichaAtual().customBars = JSON.parse(JSON.stringify(o.bars))),
        o.panelAlpha != null && (estado.fichaAtual().panelAlpha = o.panelAlpha),
        sessao.salvar(),
        temas.aplicar(),
        dialogos.executar("cfg"));
    },
    delsaved: (a) => {
      let o = temas.listarSalvos().find((r) => r.id === a);
      if (!o) return;
      dialogos.abrir(
        "Excluir tema?",
        dialogos.confirmacao(`Excluir o tema “${util.escapar(o.name)}” dos temas salvos?`),
        () => (temas.salvar(temas.listarSalvos().filter((r) => r.id !== a)), dialogos.executar("cfg"), !1),
        { size: "sm", danger: !0, okLabel: "Excluir" },
      );
      let t = util.buscar('#dlg .dlg-foot [data-a="close"]');
      (t.removeAttribute("data-a"), (t.onclick = () => dialogos.executar("cfg")));
    },
    resetcolors: () => {
      ((estado.fichaAtual().customColors = null), (estado.fichaAtual().customBars = null), (estado.fichaAtual().panelAlpha = 84), sessao.salvar(), temas.aplicar(), dialogos.executar("cfg"));
    },
    togpwr: (a, _, botao) => {
      sessao.lerBonus();
      let o = atributos.limites();
      if ((estado.fichaAtual().powers || (estado.fichaAtual().powers = {}), (estado.fichaAtual().powers[a] = !estado.fichaAtual().powers[a]), estado.fichaAtual().auto)) {
        let t = atributos.limites();
        ["pv", "pe", "san"].forEach((r) => {
          (estado.fichaAtual().cur[r] == null || estado.fichaAtual().cur[r] === o[r]) && (estado.fichaAtual().cur[r] = t[r]);
        });
      }
      const ativo = estado.fichaAtual().powers[a];
      botao.classList.toggle("on", ativo);
      botao.setAttribute("aria-checked", String(ativo));
      sessao.salvar();
      exibicao.renderizar();
    },
    uploadbg: () =>
      imagens.selecionar(
        (a) => {
          ((estado.fichaAtual().bgImg = a), (estado.fichaAtual().bgStyle = "imagem"), util.buscar("#dlg").open && dialogos.executar("cfg"));
        },
        2560,
        0.86,
      ),
    defwin: () => {
      let a = painel.defesa(estado.fichaAtual(), condicoes.penalidade("def")),
        o = regras.calcularCarga(),
        t = atributos.pericia("Fortitude").t > 0,
        r = atributos.pericia("Reflexos").t > 0,
        s = t ? atributos.bonusPericia("Fortitude") : "–",
        i = r ? a + atributos.bonusPericia("Reflexos") : "–";
      dialogos.abrir(
        "Defesa",
        `
      <div class="dlg-stats">
        <div class="dlg-stat"><strong>${a}</strong><span>Defesa</span></div>
        <div class="dlg-stat${r ? "" : " is-off"}"><strong>${i}</strong><span>Esquiva</span></div>
        <div class="dlg-stat${t ? "" : " is-off"}"><strong>${s}</strong><span>Bloqueio (RD)</span></div>
      </div>
      <div class="dlg-section-title">Cálculo</div>
      <div class="dlg-rows">
        <div class="dlg-row"><b>Defesa</b><span>10 + AGI <em>${Number(estado.fichaAtual().attr.AGI) || 0}</em> + Proteção <em>${painel.bonusDefesa(estado.fichaAtual())}</em>${estado.fichaAtual().origem === "Policial" ? " + Patrulha <em>2</em>" : ""}${o.overloaded ? " − Sobrecarga <em>5</em>" : ""} − Condições <em>${condicoes.penalidade("def")}</em></span></div>
        <div class="dlg-row"><b>Esquiva</b><span>${r ? `Defesa <em>${a}</em> + Reflexos <em>${atributos.bonusPericia("Reflexos")}</em>` : "Requer treino em Reflexos."}</span></div>
        <div class="dlg-row"><b>Bloqueio</b><span>${t ? `Fortitude <em>${atributos.bonusPericia("Fortitude")}</em> de redução de dano` : "Requer treino em Fortitude."}</span></div>
      </div>
    `,
      );
    },
    anotmore: (a) => {
      let o = estado.fichaAtual().anot[+a];
      if (!o) return;
      let t = util.buscar(`.anot-card[data-oi="${+a}"]`),
        r = t?.querySelector(".anot-desc"),
        s = t?.querySelector(".anot-more");
      if (!r || !s) return;
      const expanded = !estado.notaAberta(o);
      if (expanded) estado.abrirNota(o);
      else estado.fecharNota(o);
      movimento.nexNoteHeight(r, expanded);
      s.setAttribute("aria-expanded", String(expanded));
      s.textContent = expanded ? "Ler menos" : "Ler mais";
    },
    pinanot: (a) => {
      let o = estado.fichaAtual().anot[+a];
      o && ((o.pin = !o.pin), sessao.salvar(), exibicao.renderizar());
    },
    bgpreset: (a) => {
      ((estado.fichaAtual().bgStyle = a), sessao.salvar(), temas.aplicar(), util.buscar("#dlg").open && dialogos.executar("cfg"));
    },
    clearbg: () => {
      ((estado.fichaAtual().bgImg = ""), (estado.fichaAtual().bgStyle = "gradiente"), sessao.salvar(), temas.aplicar(), util.buscar("#dlg").open && dialogos.executar("cfg"));
    },
  });
}
