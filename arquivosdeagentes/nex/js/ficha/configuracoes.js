function registrarConfiguracoesFicha({
  dialogos, util, movimento, sessao, temas, layout, fundos, estado, atributos, exibicao, modelo,
}) {
  const abasConfig = ["cores", "tela", "regras"];
  function indicador(indice) {
    if (indice < 0) return "";
    return `<i class="mt-ind" aria-hidden="true" style="grid-column:${indice + 1} / span 1"></i>`;
  }
  // A rolagem e o tamanho da fonte podem mudar a altura da linha.
  // O destaque das configurações se desloca apenas na horizontal.
  function deslizar(seletor, origem) {
    const marcador = util.buscar(seletor);
    if (origem && marcador) {
      movimento.animarIndicador(marcador, { left: origem.left, top: marcador.getBoundingClientRect().top });
    }
  }
  const preferenciasTela = { tab: "cores", palette: false, nomeTema: "" };
  document.addEventListener(
    "toggle",
    (e) => {
      e.target.matches?.("#dlg .cfg-fold") && (preferenciasTela.palette = e.target.open);
    },
    !0,
  );
  dialogos.registrar({
    cfgtab: (a) => {
      if (preferenciasTela.tab === a) return;
      const origem = util.buscar("#dlg .cfg-tabs .mt-ind")?.getBoundingClientRect();
      const sentido = Math.sign(abasConfig.indexOf(a) - abasConfig.indexOf(preferenciasTela.tab));
      preferenciasTela.tab = a;
      dialogos.executar("cfg");
      util.buscar("#dlg .dlg-body").scrollTop = 0;
      deslizar("#dlg .cfg-tabs .mt-ind", origem);
      for (const item of document.querySelectorAll("#dlg[open] .cfg-nav ~ *")) movimento.animarAba(item, 12 * sentido);
    },
    cfg: () => {
      if (!sessao.previa) preferenciasTela.nomeTema = "";
      else preferenciasTela.nomeTema = util.buscar("#svThemeName")?.value ?? preferenciasTela.nomeTema;
      (sessao.iniciarPrevia(), sessao.lerBonus());
      let a = temas.paletaAtual(),
        o = estado.fichaAtual().customBars || temas.coresBarras(),
        t = estado.fichaAtual().powers || {},
        r = estado.fichaAtual().bonusRes || { pv: 0, pe: 0, san: 0 },
        s = preferenciasTela.tab || "cores",
        i = (f, Q, g, m) => `
      <button type="button" class="cp-item" data-a="cpick" data-i="${f.replace("data-", "")}:${Q}" data-l="${util.escapar(g)}" style="margin:0">
        <span class="cp-sw" data-sw="${f.replace("data-", "")}:${Q}" style="background:${m}"></span>
        <div class="cp-meta"><span>${g}</span><code data-hex="${Q}">${m}</code></div>
        <span class="cp-edit">&#9998;</span>
      </button>`,
        n = (f, Q, g) =>
          `<div class="seg" data-grupo="${f}">${indicador(g.findIndex(([valor]) => valor === Q))}${g.map(([m, h]) => `<button type="button" class="seg-btn ${Q === m ? "on" : ""}" data-a="cfgset" aria-pressed="${Q === m}" data-i="${f}" data-l="${m}">${h}</button>`).join("")}</div>`,
        c = (f, Q, g) => `
      <button type="button" role="switch" aria-checked="${!!t[f]}" class="chk-pill ${t[f] ? "on" : ""}" data-a="togpwr" data-i="${f}">
        <span class="chk-txt"><b>${Q}</b><small>${g}</small></span>
        <i class="sw" aria-hidden="true"></i>
      </button>`,
        l = (f, Q, g, m, h, A) => `
      <div class="cfg-slider">
        <div><span>${g}</span><strong id="${Q}">${A}%</strong></div>
        <input type="range" class="op-range" aria-label="${util.escapar(g)}" id="${f}" min="${m}" max="${h}" value="${A}">
      </div>`,
        u = "";
      (s === "cores"
        ? (u = `
        <div class="cfg-card">
          <div class="cfg-card-hdr">
            <div class="cfg-sec-title">Tema</div>
            <span class="cfg-cur">${estado.fichaAtual().customColors ? "Personalizado" : temas.paletas[estado.fichaAtual().theme]?.label || temas.paletas[temas.padrao].label}</span>
          </div>
          <div class="theme-grid">
            ${temas.gruposCores.map(
            ([f, Q]) =>
              `<b class="theme-grp">${f}</b>` +
              Q.map((g) => {
                let m = temas.paletas[g];
                return `
              <button type="button" class="theme-pill ${estado.fichaAtual().theme === g && !estado.fichaAtual().customColors ? "on" : ""}" style="--sw:${m.swatch}" data-a="settheme" aria-pressed="${estado.fichaAtual().theme === g && !estado.fichaAtual().customColors}" data-i="${g}">
                <span class="theme-swatch"></span>
                <span>${util.escapar(m.label)}</span>
              </button>`;
              }).join(""),
          ).join("")}
          </div>
        </div>

        <div class="cfg-card">
          <div class="cfg-card-hdr"><div class="cfg-sec-title">Meus temas</div></div>
          <div class="sv-theme-new">
            <input type="text" id="svThemeName" aria-label="Nome do tema" value="${util.escapar(preferenciasTela.nomeTema)}" maxlength="24" placeholder="Nome do tema atual" autocomplete="off">
            <button type="button" class="mini-btn primary" data-a="savetheme">Salvar tema</button>
          </div>
          <div class="sv-theme-list">
            ${
            temas.listarSalvos().length
              ? temas.listarSalvos()
                  .map(
                    (f) => `
              <div class="sv-theme-row">
                <button type="button" class="theme-pill sv-theme-pill" style="--sw:${util.escapar(f.colors.accent)}" data-a="applysaved" data-i="${util.escapar(f.id)}">
                  <span class="theme-swatch"></span>
                  <span>${util.escapar(f.name)}</span>
                </button>
                <button type="button" class="mini-btn danger sv-theme-del" data-a="delsaved" data-i="${util.escapar(f.id)}" aria-label="Excluir tema">&times;</button>
              </div>`,
                  )
                  .join("")
              : ""
          }
          </div>
        </div>

        <details class="cfg-card cfg-fold" ${preferenciasTela.palette ? "open" : ""}>
          <summary>
            <span class="cfg-sec-title">Cores personalizadas</span>
            <span class="cfg-chev">&#8964;</span>
          </summary>
          <div class="cfg-fold-body">
            <div class="color-group-lbl">Interface</div>
            <div class="color-custom-grid">
              ${i("data-cp", "accent", "Destaque", a.accent)}
              ${i("data-cp", "accentHi", "Brilho & Bordas", a.accentHi)}
              ${i("data-cp", "tabBg", "Abas Ativas", a.tabBg)}
              ${i("data-cp", "tabFg", "Texto da Aba Ativa", a.tabFg)}
            </div>
            <div class="color-group-lbl">Faixa das Abas</div>
            <div class="color-custom-grid">
              ${i("data-cp", "plate", "Cor da Faixa", a.plate)}
              ${i("data-cp", "line", "Traço da Faixa", a.line)}
            </div>
            <div class="color-group-lbl">Detalhes</div>
            <div class="color-custom-grid">
              ${i("data-cp", "muted", "Texto Secundário", a.muted)}
              ${i("data-cp", "border", "Bordas e Linhas", a.border)}
              ${i("data-cp", "avatar", "Retrato", a.avatar)}
              ${i("data-cp", "hexLine", "Contorno dos Atributos", a.hexLine)}
              ${i("data-cp", "hexFill", "Fundo dos Atributos", a.hexFill)}
            </div>
            <div class="color-group-lbl">Superfícies</div>
            <div class="color-custom-grid">
              ${i("data-cp", "bg", "Fundo da Tela", a.bg)}
              ${i("data-cp", "panelBase", "Painéis", a.panelBase)}
              ${i("data-cp", "text", "Texto", a.text)}
            </div>
            <div class="color-group-lbl">Barras</div>
            <div class="color-custom-grid">
              ${i("data-cbar", "pv", "Vida", o.pv)}
              ${i("data-cbar", "san", "Sanidade", o.san)}
              ${i("data-cbar", "pe", "Esforço", o.pe)}
            </div>
            <button type="button" class="mini-btn cfg-wide" data-a="resetcolors">Restaurar cores padrão</button>
          </div>
        </details>
      `)
        : s === "tela"
          ? (u = `
        <div class="cfg-card">
          <div class="cfg-card-hdr"><div class="cfg-sec-title">Leitura</div></div>
          <p class="cfg-hint">Este navegador salva as opções de leitura automaticamente.</p>
          <div class="cfg-field">
            <div class="cfg-lbl">Tamanho do texto</div>
            ${n("textSize", window.nexTxt(), [
            ["1", "Normal"],
            ["1.15", "Grande"],
            ["1.3", "Maior"],
          ])}
          </div>
          ${window.nexLeitura("ficha")}
        </div>
        <div class="cfg-card">
          <div class="cfg-card-hdr"><div class="cfg-sec-title">Exibição da ficha</div></div>
          <div class="cfg-field">
            <div class="cfg-lbl">Layout da ficha</div>
            ${n("layoutMode", estado.fichaAtual().layoutMode || "auto", [
            ["auto", "Automático"],
            ["paisagem", "Paisagem"],
            ["retrato", "Retrato"],
          ])}
          </div>
          <div class="cfg-escala">
            <div class="cfg-slider">
              <div><label for="escalaPaisagem">Escala em paisagem</label><strong id="escalaValor"></strong></div>
              <div class="cfg-ajuste">
                <button type="button" class="mini-btn" id="escalaMenos" aria-label="Diminuir escala">−</button>
                <input id="escalaPaisagem" class="op-range" type="range" min="${layout.escalaPaisagem.min}"
                  max="${layout.escalaPaisagem.max}" step="${layout.escalaPaisagem.passo}"
                  value="${layout.escalaPaisagem.valor}" aria-describedby="escalaAjuda">
                <button type="button" class="mini-btn" id="escalaMais" aria-label="Aumentar escala">+</button>
              </div>
            </div>
            <div class="cfg-escalas" role="group" aria-label="Escalas rápidas">
              <button type="button" class="mini-btn" id="escalaAuto" data-escala="100">Automática</button>
              <button type="button" class="mini-btn" data-escala="125">125%</button>
              <button type="button" class="mini-btn" data-escala="150">150%</button>
            </div>
            <p id="escalaAjuda" class="cfg-hint">100% ajusta a ficha à tela. Para ler textos maiores, experimente 125% ou 150%. Cada coluna rola separadamente.</p>
          </div>
          ${l("palpha", "palphaVal", "Opacidade dos painéis", 30, 100, estado.fichaAtual().panelAlpha ?? 84)}
        </div>

        <div class="cfg-card">
          <div class="cfg-card-hdr"><div class="cfg-sec-title">Plano de fundo</div></div>
          <div class="bg-presets">
            <b class="theme-grp">Básico</b>
            <button type="button" class="bg-sw ${estado.fichaAtual().bgStyle === "gradiente" || !estado.fichaAtual().bgStyle ? "on" : ""}" data-a="bgpreset" data-i="gradiente" title="Padrão (segue a cor do tema)" style="background:radial-gradient(circle at 12% 18%, var(--glow-1) 0%, transparent 60%), radial-gradient(circle at 90% 78%, var(--glow-2) 0%, transparent 60%), var(--bg)"><span>Padrão</span></button>
            ${estado.fichaAtual().bgImg ? `<button type="button" class="bg-sw bg-personalizado ${estado.fichaAtual().bgStyle === "imagem" ? "on" : ""}" data-a="bgpreset" data-i="imagem"><span>Minha imagem</span></button>` : ""}
            ${fundos.gruposFundos.map(([f, Q]) => `<b class="theme-grp">${f}</b>` + Q.map(fundos.botaoFundo).join("")).join("")}
          </div>
          <div class="cfg-row">
            <button type="button" class="mini-btn" style="flex:1;height:36px" data-a="uploadbg">${estado.fichaAtual().bgImg ? "Trocar imagem" : "Enviar imagem"}</button>
            ${estado.fichaAtual().bgImg ? '<button type="button" class="mini-btn danger" style="height:36px" data-a="clearbg">Remover</button>' : ""}
          </div>
          ${estado.fichaAtual().bgImg && estado.fichaAtual().bgStyle === "imagem" ? l("bgd", "bgdVal", "Escurecimento da imagem", 0, 85, estado.fichaAtual().bgDim ?? 35) : ""}
        </div>
      `)
          : (u = `
        <div class="cfg-card">
          <div class="cfg-card-hdr"><div class="cfg-sec-title">Recursos</div></div>
          <div class="cfg-field">
            <div class="cfg-lbl">Limites de ${estado.fichaAtual().noSan ? "PV, PE e PD" : "PV, PE e SAN"}<small>${estado.fichaAtual().auto ? "Usa classe, trilha, origem e atributos." : "Você edita os máximos livremente."}</small></div>
            ${n("calc", estado.fichaAtual().auto ? "auto" : "manual", [
            ["auto", "Automático"],
            ["manual", "Manual"],
          ])}
          </div>
          <div class="cfg-field">
            <div class="cfg-lbl">Sobrevivendo ao Horror<small>${estado.fichaAtual().noSan ? "A ficha mostra Determinação (PD) no lugar de Sanidade." : "A ficha usa Sanidade (SAN)."}</small></div>
            ${n("san", estado.fichaAtual().noSan ? "pd" : "san", [
            ["san", "Padrão"],
            ["pd", "Determinação"],
          ])}
          </div>
        </div>
        <div class="cfg-card">
          <div class="cfg-card-hdr"><div class="cfg-sec-title">Bônus</div></div>
          <div class="cfg-field">
            <p class="cfg-hint">Ative um bônus aqui se o poder ainda não estiver na ficha.</p>
            ${c("sangueFerro", "Sangue de Ferro", "+2 PV por nível/NEX")}
            ${c("potencialAprimorado", "Potencial Aprimorado", "+1 PE por nível/NEX")}
          </div>
          <div class="cfg-field" style="margin-bottom:0">
            <div class="cfg-lbl">Bônus permanentes<small>Itens, maldições, idade…</small></div>
            <div class="bonus-3">
              <div><small>PV</small><input id="bpv" type="number" aria-label="Bônus de vida" value="${r.pv || 0}"></div>
              <div><small>PE</small><input id="bpe" type="number" aria-label="Bônus de esforço" value="${r.pe || 0}"></div>
              <div><small>${estado.fichaAtual().noSan ? "PD" : "SAN"}</small><input id="bsan" type="number" aria-label="${estado.fichaAtual().noSan ? "Bônus de determinação" : "Bônus de sanidade"}" value="${r.san || 0}"></div>
            </div>
          </div>
        </div>

        <div class="cfg-card">
          <div class="cfg-card-hdr"><div class="cfg-sec-title">Zerar valores atuais</div></div>
          <div class="zero-grid">
            <button type="button" class="mini-btn zero-pv" data-a="zero" data-i="pv">PV</button>
            <button type="button" class="mini-btn zero-san" data-a="zero" data-i="san">${estado.fichaAtual().noSan ? "PD" : "SAN"}</button>
            <button type="button" class="mini-btn zero-pe" data-a="zero" data-i="pe">PE</button>
            <button type="button" class="mini-btn danger zero-all" data-a="zero" data-i="all">Zerar os três</button>
          </div>
        </div>
        <div class="cfg-card cfg-reset">
          <p class="cfg-hint">Restaurar apaga os dados deste personagem e mantém as outras fichas.</p>
          <button type="button" class="mini-btn danger cfg-wide" data-a="wipe">Restaurar ficha inicial</button>
        </div>
      `),
        dialogos.abrir(
          "Configurações",
          `
      <div class="cfg-nav">
        <div class="cfg-tabs" role="group" aria-label="Seções das configurações">
          ${indicador(abasConfig.indexOf(s))}
          <button type="button" class="cfg-tab-btn ${s === "cores" ? "on" : ""}" data-a="cfgtab" aria-pressed="${s === "cores"}" data-i="cores">Cores</button>
          <button type="button" class="cfg-tab-btn ${s === "tela" ? "on" : ""}" data-a="cfgtab" aria-pressed="${s === "tela"}" data-i="tela">Tela</button>
          <button type="button" class="cfg-tab-btn ${s === "regras" ? "on" : ""}" data-a="cfgtab" aria-pressed="${s === "regras"}" data-i="regras">Regras</button>
        </div>
      </div>
      ${u}
    `,
          () => {
            (sessao.lerBonus(), (estado.fichaAtual().max = { ...atributos.limites() }), sessao.encerrarPrevia(!0));
          },
        ));
      for (const fundo of document.querySelectorAll("#dlg .bg-sw")) {
        fundo.setAttribute("aria-pressed", String(fundo.classList.contains("on")));
      }
      const escala = util.buscar("#escalaPaisagem");
      if (escala) {
        const valor = util.buscar("#escalaValor");
        const menos = util.buscar("#escalaMenos");
        const mais = util.buscar("#escalaMais");
        const atalhos = escala.closest(".cfg-escala").querySelectorAll("[data-escala]");
        const atualizar = () => {
          const percentual = escala.valueAsNumber;
          layout.escalaPaisagem.aplicar(percentual);
          valor.textContent = percentual + "%";
          escala.setAttribute("aria-valuetext", percentual === 100 ? "100%, automática" : valor.textContent);
          menos.disabled = percentual <= Number(escala.min);
          mais.disabled = percentual >= Number(escala.max);
          for (const botao of atalhos) botao.setAttribute("aria-pressed", String(botao.dataset.escala === escala.value));
        };
        escala.oninput = atualizar;
        menos.onclick = () => { escala.stepDown(); atualizar(); };
        mais.onclick = () => { escala.stepUp(); atualizar(); };
        for (const botao of atalhos) {
          botao.onclick = () => {
            escala.value = botao.dataset.escala;
            atualizar();
          };
        }
        atualizar();
      }
      const abas = util.buscar("#dlg .cfg-tabs");
      abas.onkeydown = evento => {
        const itens = [...abas.querySelectorAll("button")];
        const atual = itens.indexOf(evento.target);
        const indice = { ArrowRight: atual + 1, ArrowLeft: atual - 1, Home: 0, End: itens.length - 1 }[evento.key];
        if (indice === undefined) return;
        evento.preventDefault();
        const destino = itens[(indice + itens.length) % itens.length];
        destino.focus({ preventScroll: true });
        destino.click();
      };
    },
    cfgset: (a, o) => {
      const seletor = `#dlg .seg[data-grupo="${a}"] .mt-ind`;
      const origem = util.buscar(seletor)?.getBoundingClientRect();
      (sessao.lerBonus(),
        a === "textSize"
          ? window.nexTxt(o)
          : a === "layoutMode"
            ? (estado.fichaAtual().layoutMode = o)
            : a === "calc"
              ? (o === "manual" && estado.fichaAtual().auto && (estado.fichaAtual().max = { ...atributos.limites() }), (estado.fichaAtual().auto = o !== "manual"))
              : a === "san" && (estado.fichaAtual().noSan = o === "pd"),
        sessao.salvar(),
        exibicao.renderizar(),
        dialogos.executar("cfg"));
      deslizar(seletor, origem);
    },
    wipe: () =>
      dialogos.abrir(
        "Restaurar ficha inicial?",
        dialogos.confirmacao(
          "Os dados deste personagem serão apagados e restaurados ao padrão inicial. As outras fichas permanecerão intactas.",
        ),
        () => {
          let a = estado.fichaAtual().id;
          (sessao.encerrarPrevia(!0), estado.selecionarFicha(modelo.fichaBase(!1)), (estado.fichaAtual().id = a));
        },
        { size: "sm", danger: !0, okLabel: "Restaurar" },
      ),
  });
}
