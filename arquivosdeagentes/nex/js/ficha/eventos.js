function registrarEventosFicha({
  dialogos, estado, sessao, util, modelo, regras, arquivos, exibicao, movimento, seletores,
  ciclo, campos, temas,
}) {
  (function () {
    dialogos.registrar({
      bak: () => {
        let a = JSON.stringify(estado.fichaAtual());
        dialogos.abrir(
          "Backup da ficha",
          `
    <div class="backup-files">
      <button type="button" class="slot-action-card" data-a="bakdl">Baixar ficha</button>
      <button type="button" class="slot-action-card" data-a="bakall">Baixar todas (${sessao.repositorio.slots.length})</button>
    </div>
    <label>JSON da ficha · Cole outro conteúdo para restaurar.
      <textarea id="bk" rows="8">${util.escapar(a)}</textarea>
    </label>
  `,
          () => {
            try {
              let r = JSON.parse(util.buscar("#bk").value);
              if ((modelo.limitarAtributos(r), !window.validarFicha?.(r)))
                return (regras.avisar("Ficha inválida. Nenhum dado foi alterado."), !1);
              let s = modelo.normalizarFicha(r),
                i = estado.fichaAtual();
              return (
                (s.id = i.id),
                dialogos.abrir(
                  "Substituir ficha?",
                  dialogos.confirmacao(
                    `A ficha “${util.escapar(i.personagem || "Agente sem nome")}” será substituída por “${util.escapar(s.personagem || "Agente sem nome")}”. Esta ação é permanente.`,
                  ),
                  () => {
                    if (estado.fichaAtual() !== i) return !1;
                    estado.selecionarFicha(s);
                  },
                  { size: "sm", danger: !0, okLabel: "Substituir ficha" },
                ),
                !1
              );
            } catch {
              return (regras.avisar("JSON inválido. A ficha foi mantida."), !1);
            }
          },
          { okLabel: "Revisar restauração" },
        );
        let o = util.buscar("#bk"),
          t = util.buscar("#dlg [data-a=ok]");
        ((t.disabled = !0),
          (o.oninput = () => {
            t.disabled = !o.value.trim() || o.value === a;
          }));
      },
      bakdl: () => {
        arquivos.exportar(estado.fichaAtual(), `ficha_${arquivos.nomeArquivo(estado.fichaAtual().personagem)}.json`);
      },
      bakall: () => {
        sessao.repositorio.slots.length &&
          arquivos.exportar({ activeId: sessao.repositorio.activeId, slots: sessao.repositorio.slots }, `arquivo_agentes_ordem_${sessao.repositorio.slots.length}_slots.json`);
      },
    });
  })();
  dialogos.registrar({
    all: () => exibicao.filtrarPericias(false),
    only: () => exibicao.filtrarPericias(true),
    tab: exibicao.mudarAba,
  });
  registrarPressaoRecursos(dialogos);
  (function () {
    let botaoTreinoIgnorado = null;
    (document.addEventListener("pointerdown", (s) => {
      let i = s.target.closest(".sk-dots");
      botaoTreinoIgnorado = i && !i.contains(document.elementFromPoint(s.clientX, s.clientY)) ? i : null;
    }),
      document.addEventListener("click", (s) => {
        let i = s.target.closest("[data-a]");
        if (i && dialogos.temAcao(i.dataset.a)) {
          if ((i === botaoTreinoIgnorado && s.detail > 0) || (i.matches(".preview-item") && (i.disabled || s.detail > 1)))
            return;
          ([
            "psec",
            "tab",
            "train",
            "inc",
            "dec",
            "qroll",
            "rollcustom",
            "agentoptions",
            "fullscreen",
          ].includes(i.dataset.a) && movimento.vibrar(),
            dialogos.executar(i.dataset.a, i.dataset.i, i.dataset.l, i));
          return;
        }
        !s.target.closest(".csel") && !s.target.closest("#cselMenu") && seletores.fechar();
      }),
      document.addEventListener("keydown", (s) => {
        if (s.target.matches?.('[data-a="defwin"]') && ["Enter", " "].includes(s.key)) {
          (s.preventDefault(), s.repeat || s.target.click());
          return;
        }
        if (seletores.aberto) {
          let i = document.querySelector(`[data-csel="${seletores.aberto}"] .csel-btn`),
            n = seletores.menu();
          if (s.key === "Escape" || s.key === "Tab") {
            (s.key === "Escape" && s.preventDefault(), seletores.fechar(), i?.focus({ preventScroll: !0 }));
            return;
          }
          if (
            ["ArrowUp", "ArrowDown", "Home", "End"].includes(s.key) &&
            (i === s.target || n.contains(s.target))
          ) {
            let c = Array.from(n.querySelectorAll(".csel-opt"));
            if (!c.length) return;
            s.preventDefault();
            let l = c.indexOf(n.contains(s.target) ? s.target : n.querySelector(".sel")),
              u =
                s.key === "Home"
                  ? 0
                  : s.key === "End"
                    ? c.length - 1
                    : (l + (s.key === "ArrowUp" ? -1 : 1) + c.length) % c.length;
            (c[u].focus({ preventScroll: !0 }), c[u].scrollIntoView({ block: "nearest" }));
            return;
          }
        }
        s.key === "Escape"
          ? seletores.fechar()
          : (s.ctrlKey || s.metaKey) && s.key.toLowerCase() === "s" && (s.preventDefault(), ciclo.salvar());
      }),
      window.addEventListener(
        "scroll",
        (s) => {
          if (seletores.aberto == null || s.target === util.buscar("#cselMenu")) return;
          // A rolagem que revelou o botão pode disparar o evento depois do clique.
          const seletor = seletores.obter(seletores.aberto);
          if (s.target.classList?.contains("dlg-body") && s.target.scrollTop === seletor?.rolagemJanela) return;
          if (s.target === util.buscar("#archive") && s.target.scrollTop === seletor?.rolagemArquivo) return;
          if (s.target === util.buscar("#portal") && s.target.scrollTop === seletor?.multi?.rolagemPortal) return;
          seletores.fechar();
        },
        { capture: !0, passive: !0 },
      ),
      document.addEventListener("fullscreenchange", exibicao.atualizarTelaCheia),
      document.addEventListener("webkitfullscreenchange", exibicao.atualizarTelaCheia));
    // A mudança de um campo pode acontecer entre o toque e o clique no botão vizinho.
    let toqueNaFicha = false;
    let pendente;
    function concluirToque() {
      toqueNaFicha = false;
      if (pendente) requestAnimationFrame(pendente);
      pendente = null;
    }
    document.addEventListener("pointerdown", evento => {
      if (evento.isPrimary) toqueNaFicha = !!evento.target.closest("#app");
    }, true);
    for (const tipo of ["pointerup", "pointercancel"]) {
      document.addEventListener(tipo, evento => {
        if (evento.isPrimary) concluirToque();
      }, true);
    }
    window.addEventListener("blur", concluirToque);
    document.addEventListener("change", ({ target: campo }) => {
      const chave = campo.dataset.k;
      if (!chave) return;
      campos.atualizarCampo(chave, campo.value);
      sessao.salvar();
      if (chave === "personagem" || chave === "jogador") return;

      const ficha = estado.fichaAtual();
      function atualizar() {
        if (ficha !== estado.fichaAtual() || !campo.isConnected || !util.buscar("#archive").hidden) return;
        if (chave.startsWith("cur.")) exibicao.atualizarRecursos(chave.slice(4));
        else exibicao.renderizar();
      }
      if (toqueNaFicha) pendente = atualizar;
      else requestAnimationFrame(atualizar);
    });
    document.addEventListener("input", (s) => {
      let i = s.target;
      if (
        (i.dataset.k?.startsWith("attr.") && (i.dataset.digits = Math.min(4, i.value.length)),
        i.id === "bgd")
      ) {
        estado.fichaAtual().bgDim = Number(i.value);
        let n = util.buscar("#bgdVal");
        (n && (n.textContent = estado.fichaAtual().bgDim + "%"), temas.aplicar());
      } else if (i.id === "palpha") {
        estado.fichaAtual().panelAlpha = Number(i.value);
        let n = util.buscar("#palphaVal");
        (n && (n.textContent = estado.fichaAtual().panelAlpha + "%"), temas.aplicar());
      } else if (i.dataset.cp) {
        (estado.fichaAtual().customColors || (estado.fichaAtual().customColors = temas.coresPersonalizadas()), (estado.fichaAtual().customColors[i.dataset.cp] = i.value));
        let n = document.querySelector(`[data-hex="${i.dataset.cp}"]`);
        (n && (n.textContent = i.value), sessao.salvar(), temas.aplicar());
      } else if (i.dataset.cbar) {
        (estado.fichaAtual().customBars || (estado.fichaAtual().customBars = temas.coresBarras()), (estado.fichaAtual().customBars[i.dataset.cbar] = i.value));
        let n = document.querySelector(`[data-hex="${i.dataset.cbar}"]`);
        n && (n.textContent = i.value);
        let c = i.dataset.cbar === "pv" ? "#prevPv" : i.dataset.cbar === "san" ? "#prevSan" : "#prevPe",
          l = util.buscar(c);
        (l && (l.style.background = i.value), sessao.salvar(), temas.aplicar());
      }
    });
  })();
}

function registrarPressaoRecursos(dialogos) {
  let pressao;
  let ignorarCliqueAte = 0;

  function cancelar() {
    if (!pressao) return;
    clearTimeout(pressao.timer);
    pressao.botao.classList.remove("holding");
    pressao = null;
  }

  function confirmar() {
    const { botao } = pressao;
    cancelar();
    if (!botao.isConnected) return;
    const { i: chave, a: acao } = botao.dataset;
    ignorarCliqueAte = performance.now() + 500;
    navigator.vibrate?.(40);
    dialogos.executar(acao === "inc" ? "restaurarRecurso" : "zero", chave);
    const barra = document.querySelector(`#app .res-bar[data-k="${chave}"]`);
    if (!barra) return;
    const novoBotao = barra.querySelector(`.res-step[data-a="${acao}"]`);
    barra.classList.add("zeroed");
    novoBotao?.classList.add("done");
    setTimeout(() => {
      barra.classList.remove("zeroed");
      novoBotao?.classList.remove("done");
    }, 500);
  }

  document.addEventListener("pointerdown", evento => {
    cancelar();
    ignorarCliqueAte = 0;
    const botao = evento.target.closest("#app .res-bar[data-k] .res-step");
    if (!botao || evento.button !== 0 || !evento.isPrimary) return;
    botao.classList.add("holding");
    pressao = { botao, x: evento.clientX, y: evento.clientY, timer: setTimeout(confirmar, 600) };
  });
  document.addEventListener("pointermove", evento => {
    if (pressao && Math.hypot(evento.clientX - pressao.x, evento.clientY - pressao.y) > 10) cancelar();
  });
  document.addEventListener("pointerup", cancelar);
  document.addEventListener("pointercancel", cancelar);
  window.addEventListener("blur", cancelar);
  document.addEventListener("click", evento => {
    if (performance.now() >= ignorarCliqueAte || !evento.detail) return;
    evento.stopPropagation();
    evento.preventDefault();
  }, true);
  document.addEventListener("contextmenu", evento => {
    if (evento.target.closest(".res-bar")) evento.preventDefault();
  });
}
