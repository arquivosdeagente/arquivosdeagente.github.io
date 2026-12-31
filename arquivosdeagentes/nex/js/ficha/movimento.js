function montarMovimentoFicha({ util }) {
  const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)");
  function duracao() {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--motion-ui")) || 180;
  }
  function vibrar() {
    if (!(movimentoReduzido.matches || util.buscar("#portal.still") || !matchMedia("(pointer: coarse)").matches))
      try {
        navigator.vibrate?.(12);
      } catch {}
  }
  function nexMotionEnabled() {
    return !movimentoReduzido.matches && !document.body.classList.contains("nex-still") && !util.buscar("#portal.still");
  }

  // As transições podem ser interrompidas sem esperar para executar uma ação.
  const nexRunning = new Set();
  function nexAnimate(target, frames, settings) {
    if (!target?.animate || !nexMotionEnabled()) return;
    const animation = target.animate(frames, settings);
    nexRunning.add(animation);
    const clear = () => nexRunning.delete(animation);
    animation.finished.then(clear, clear);
    return animation;
  }
  function nexStopMotion() {
    if (!nexMotionEnabled()) {
      for (const motion of nexRunning) motion.cancel();
      for (const bar of document.querySelectorAll("#app .res-bar")) nexBars.get(bar)?.stop();
    }
  }
  movimentoReduzido.addEventListener("change", nexStopMotion);
  new MutationObserver(nexStopMotion).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  const nexPresses = new WeakMap();
  document.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || !nexMotionEnabled()) return;
    const target = event.target.closest("button, .xp-head, .preview-row, .agent-record, summary, [role=button]");
    if (!target || !target.closest(".stage, #dlg, #cpDlg") || target.matches(":disabled,[aria-disabled=true],.sec-hd > .sec-add") ||
        target.closest("#pnav,.main-tabs,.sub-tabs-sk,[inert],.org-dragging,.res-bar,.attr-node,.combat-grip,.blk-drag")) return;
    const scale = target.matches(".xp-head,.agent-record,.preview-row") ? 0.991 : 0.976;
    nexPresses.get(target)?.cancel();
    const feedback = nexAnimate(target, [
      { scale: 1 }, { scale, offset: 0.32 }, { scale: 1 }
    ], { duration: 165, easing: "ease-out", composite: "add" });
    if (feedback) nexPresses.set(target, feedback);
  }, { capture: true, passive: true });

  // A luz usa o mesmo elemento do cartão já renderizado, inclusive para rituais personalizados.
  function nexCast(index) {
    if (!nexMotionEnabled()) return;
    const card = util.buscar('.rit-card[data-oi="' + Number(index) + '"]');
    if (!card) return;
    const element = [...card.classList].find(name => name.startsWith("el-"));
    const result = util.buscar("#dlg[open] .dlg-stat");
    const emblem = card.querySelector(".rit-sigil .element-symbol");
    const header = card.querySelector(".rit-main");
    const button = card.querySelector(".rit-cast .use-grid");
    for (const surface of [header, button, result]) {
      if (!surface) continue;
      const light = document.createElement("span");
      light.setAttribute("aria-hidden", "true");
      light.className = "nex-cast-light";
      if (element) light.classList.add(element);
      surface.classList.add("nex-casting");
      surface.append(light);
      const glow = nexAnimate(light, [
        { opacity: 0, transform: "scaleX(1)" },
        { opacity: 1, transform: "scaleX(1.02)", offset: .34 },
        { opacity: 0, transform: "scaleX(1.5)" }
      ], { duration: 460, easing: "ease-out" });
      const finish = () => {
        light.remove();
        surface.classList.remove("nex-casting");
      };
      if (glow) glow.finished.then(finish, finish);
      else finish();
    }
    nexAnimate(emblem, [
      { transform: "none" },
      { transform: "scale(1.12) rotate(7deg)", offset: .38 },
      { transform: "none" }
    ], { duration: 430, easing: "ease-out" });
  }

  const nexReadMore = new WeakMap();
  function nexNoteHeight(text, expanded) {
    const zoom = util.escala(text);
    const start = text.getBoundingClientRect().height / zoom;
    nexReadMore.get(text)?.cancel();
    nexReadMore.delete(text);
    text.classList.remove("nex-reading");
    text.classList.toggle("clamp", !expanded);
    if (!nexMotionEnabled() || !text.animate) return;
    const end = text.getBoundingClientRect().height / zoom;
    if (Math.abs(start - end) < 1) return;
    // Só corte as linhas depois da saída. Na inversão, use a altura que já está na tela.
    text.classList.remove("clamp");
    text.classList.add("nex-reading");
    const motion = nexAnimate(text, [
      { height: start + "px" }, { height: end + "px" }
    ], { duration: parseFloat(getComputedStyle(text).getPropertyValue("--motion-expand")), easing: "cubic-bezier(.2,.8,.2,1)" });
    nexReadMore.set(text, motion);
    const finish = () => {
      if (nexReadMore.get(text) !== motion) return;
      text.classList.toggle("clamp", !expanded);
      text.classList.remove("nex-reading");
      nexReadMore.delete(text);
    };
    motion.finished.then(finish, finish);
  }


  // Medir antes de mudar a seleção captura inclusive uma troca ainda em andamento.
  const trocas = new WeakMap();
  function origemAba(menu) {
    if (!nexMotionEnabled()) return;
    const indicador = menu.querySelector(".mt-ind");
    const origem = indicador?.getBoundingClientRect();
    if (!origem?.width) return;
    trocas.get(menu)?.();
    return { origem, anterior: menu.querySelector(":scope > button.on") };
  }

  function animarTroca(menu, partida, painel) {
    if (!partida || !nexMotionEnabled()) return;
    const { origem, anterior } = partida;
    const indicador = menu.querySelector(".mt-ind");
    const destino = indicador.getBoundingClientRect();
    const zoom = util.escala(indicador);
    const dx = (origem.left - destino.left) / zoom;
    const dy = (origem.top - destino.top) / zoom;
    if ((!dx && !dy) || !destino.width || !destino.height) return;

    const estilo = getComputedStyle(menu);
    // Uma aba usa o tempo curto. Travessias maiores ganham até dois passos
    // extras, sempre a partir da posição visível, inclusive ao inverter.
    const passos = Math.hypot((origem.left - destino.left) / destino.width,
      (origem.top - destino.top) / destino.height);
    const curto = parseFloat(estilo.getPropertyValue("--motion-section"));
    const longo = parseFloat(estilo.getPropertyValue("--motion-panel"));
    const percurso = Math.min(1, Math.max(0, (passos - 1) / 2));
    const tempo = {
      duration: Math.round((curto + (longo - curto) * percurso) * Math.min(1, .6 + .4 * passos)),
      easing: estilo.getPropertyValue("--ease-enter").trim(),
    };
    const deslocamento = Math.min(6, 4 * passos);
    const tempoEntrada = { ...tempo, id: "nex-entrada-aba", duration: Math.min(curto, tempo.duration) };
    const raio = getComputedStyle(indicador).borderRadius;
    const esquerda = Math.min(origem.left, destino.left);
    const direita = Math.max(origem.right, destino.right);
    const topo = Math.min(origem.top, destino.top);
    const base = Math.max(origem.bottom, destino.bottom);
    const abas = Array.from(menu.querySelectorAll(":scope > button"), botao => ({
      botao, caixa: botao.getBoundingClientRect(),
    }));
    const destaque = nexAnimate(indicador, [
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: "none" },
    ], { ...tempo, id: "nex-destaque-aba" });
    if (!destaque) return;

    // A cor ativa só aparece na parte do rótulo coberta pelo indicador.
    // Os botões originais mantêm o foco, a área de toque e os nomes acessíveis.
    menu.classList.add("aba-deslizando");
    const tintas = [];
    for (const { botao, caixa } of abas) {
      // Só duplicar os rótulos no caminho do indicador.
      if (!caixa.width || caixa.right <= esquerda || caixa.left >= direita ||
          caixa.bottom <= topo || caixa.top >= base) continue;
      const tinta = document.createElement("div");
      tinta.className = "mt-tinta";
      tinta.setAttribute("aria-hidden", "true");
      if (botao.classList.contains("rotulo-aba")) tinta.classList.add("rotulo-aba");
      for (const parte of botao.childNodes) {
        if (parte.nodeType === Node.TEXT_NODE) {
          if (parte.textContent.trim()) tinta.dataset.rotulo = parte.textContent;
        } else tinta.append(parte.cloneNode(true));
      }
      botao.append(tinta);
      function recorte(posicao) {
        const lados = [posicao.top - caixa.top, caixa.right - posicao.right,
          caixa.bottom - posicao.bottom, posicao.left - caixa.left];
        return { clipPath: `inset(${lados.map(lado => lado / zoom + "px").join(" ")} round ${raio})` };
      }
      const cor = nexAnimate(tinta, [recorte(origem), recorte(destino)], tempo);
      tintas.push({ tinta, cor });
    }
    // Em duas linhas, avançar pode deslocar o indicador para a esquerda.
    // A entrada do conteúdo segue a ordem de leitura em qualquer largura.
    const atual = menu.querySelector(":scope > button.on");
    const avancou = anterior && atual
      ? anterior.compareDocumentPosition(atual) & Node.DOCUMENT_POSITION_FOLLOWING
      : dx < 0;
    const entrada = nexAnimate(painel, [
      { translate: `${avancou ? deslocamento : -deslocamento}px 0` },
      { translate: "none" },
    ], tempoEntrada);
    function concluir() {
      if (trocas.get(menu) !== concluir) return;
      trocas.delete(menu);
      destaque.cancel();
      entrada?.cancel();
      for (const { tinta, cor } of tintas) {
        cor?.cancel();
        tinta.remove();
      }
      menu.classList.remove("aba-deslizando");
    }
    trocas.set(menu, concluir);
    destaque.finished.then(concluir, concluir);
  }

  // Só o indicador percorre a distância inteira. O conteúdo se move poucos pixels.
  const transicoesAba = new WeakMap();
  function animarAba(element, offset, indicator = false, vertical = false, deltaY = 0) {
    if (!element?.animate) return;
    transicoesAba.get(element)?.cancel();
    if ((!offset && !deltaY) || !nexMotionEnabled()) return;
    const theme = getComputedStyle(document.documentElement);
    const duration = parseFloat(theme.getPropertyValue(indicator ? "--motion-panel" : "--motion-section"));
    if (!duration) return;
    const easing = theme.getPropertyValue(indicator ? "--ease-settle" : "--ease-section").trim();
    const distance = indicator ? offset : Math.sign(offset) * Math.min(6, Math.abs(offset));
    const start = { transform: `translate${vertical ? "Y" : "X"}(${distance}px)` };
    if (deltaY) start.transform = `translate(${distance}px, ${deltaY}px)`;
    const end = { transform: "none" };
    if (!indicator) {
      start.opacity = 0.88;
      end.opacity = 1;
    }
    const motion = nexAnimate(element, [start, end], {
      duration,
      easing: easing || "ease-out",
    });
    if (!motion) return;
    transicoesAba.set(element, motion);
    motion.onfinish = motion.oncancel = () => {
      if (transicoesAba.get(element) === motion) transicoesAba.delete(element);
    };
    return motion;
  }
  // O rótulo mantém o contraste à medida que o destaque passa por baixo dele.
  const nexTabFlights = new WeakMap();
  function nexTabContrast(menu, animation) {
    if (!animation || !menu) return;
    nexTabFlights.set(menu, animation);
    menu.classList.add("nex-gliding");
    const clear = () => {
      if (nexTabFlights.get(menu) !== animation) return;
      menu.classList.remove("nex-gliding");
      nexTabFlights.delete(menu);
    };
    animation.finished.then(clear, clear);
  }
  function animarIndicador(marker, previousRect, steps = 0) {
    if (!marker) return;
    // O retângulo de origem já inclui o movimento em curso. O destino
    // deve ser medido sem essa transformação em uma inversão rápida.
    transicoesAba.get(marker)?.cancel();
    const next = marker.getBoundingClientRect();
    const zoom = util.escala(marker);
    const dx = previousRect ? (previousRect.left - next.left) / zoom : steps * marker.offsetWidth;
    const dy = previousRect ? (previousRect.top - next.top) / zoom : 0;
    nexTabContrast(marker.parentElement, animarAba(marker, dx, true, false, dy));
  }
  // O preenchimento nativo revela o novo valor de imediato ao leitor de tela.
  // A máscara fica imóvel enquanto o traço vai até o segmento atual.
  function animarEtapa(progresso, inicio) {
    if (!progresso || !nexMotionEnabled() || inicio === progresso.position) return;
    nexAnimate(progresso, [
      { transform: `scaleX(${inicio / progresso.position})` },
      { transform: "scaleX(1)" },
    ], { duration: 235, easing: "cubic-bezier(.2,.8,.2,1)", id: "nex-etapa" });
  }
  // O valor real já está na tela. Um novo toque substitui o pulso anterior.
  const pulsos = new WeakMap();
  function pulsar(alvo, delta, escala, id) {
    if (!alvo || !delta || !nexMotionEnabled()) return;
    const anterior = pulsos.get(alvo);
    const inicio = anterior?.playState === "running" ? getComputedStyle(alvo).transform : "none";
    anterior?.cancel();
    const pulso = nexAnimate(alvo, [
      { transform: inicio, easing: "ease-out" },
      { transform: `translateY(${delta > 0 ? -2 : 2}px) scale(${escala})`, offset: .32, easing: "cubic-bezier(.25,.7,.3,1)" },
      { transform: "none" },
    ], { id, duration: 240 });
    if (pulso) pulsos.set(alvo, pulso);
  }
  function animarRecurso(icone, variacao) {
    const ganho = variacao > 0;
    pulsar(icone, variacao, ganho ? 1.1 : .91, ganho ? "nex-ganho" : "nex-perda");
  }
  function nexEnterList(list) {
    animarAba(list, 12, false, true);
  }
  const grausTreinamento = [
    {
      name: "Destreinado (0)",
      svg: '<svg viewBox="0 0 24 24"><path fill="#7a7a86" d="M12 2l3.2 6.8L22 12l-6.8 3.2L12 22l-3.2-6.8L2 12l6.8-3.2z"/></svg>',
    },
    {
      name: "Treinado (+5)",
      svg: '<svg viewBox="0 0 24 24"><path fill="#ff6a1a" d="M12 2.2l2.9 6.1 6.7.9-4.9 4.7 1.2 6.7L12 17.4l-5.9 3.2 1.2-6.7-4.9-4.7 6.7-.9z"/></svg>',
    },
    {
      name: "Veterano (+10 — Req. NEX 35%)",
      svg: '<svg viewBox="0 0 24 24"><path fill="#e61c2e" d="M12 1L21.5 17.5H2.5ZM12 23L2.5 6.5H21.5Z"/></svg>',
    },
    {
      name: "Expert (+15 — Req. NEX 70%)",
      svg: '<svg viewBox="0 0 24 24"><path fill="#ffd000" d="M12 1.5l2.2 4.6 5-1.2-1.2 5 4.6 2.1-4.6 2.1 1.2 5-5-1.2L12 22.5l-2.2-4.6-5 1.2 1.2-5L1.4 12l4.6-2.1-1.2-5 5 1.2z"/></svg>',
    },
  ];
  function ec(e) {
    let a = e.match(/ d="([^"]+)"/)[1],
      o = [],
      t = [],
      r = 0,
      s = 0,
      i = null,
      n = (l, u) => {
        (o.push([r, s, l, u]), t.push([(r = l), (s = u)]));
      };
    for (let [, l, u] of a.matchAll(/([MLHVZ])([^MLHVZ]*)/gi)) {
      let f = (u.match(/-?(?:\d*\.)?\d+/g) || []).map(Number),
        Q = l.toUpperCase(),
        g = l !== Q;
      if (Q === "Z") n(...i);
      else if (Q === "H") n((g ? r : 0) + f[0], s);
      else if (Q === "V") n(r, (g ? s : 0) + f[0]);
      else
        for (let m = 0; m < f.length; m += 2) {
          let h = (g ? r : 0) + f[m],
            A = (g ? s : 0) + f[m + 1];
          Q === "M" && !m ? t.push((i = [(r = h), (s = A)])) : n(h, A);
        }
    }
    return {
      radius: (l) => {
        let u = Math.cos(l),
          f = Math.sin(l),
          Q = 0;
        for (let [g, m, h, A] of o) {
          let P = h - g,
            E = A - m,
            p = u * E - f * P;
          if (Math.abs(p) < 1e-9) continue;
          let b = ((g - 12) * E - (m - 12) * P) / p,
            q = ((g - 12) * f - (m - 12) * u) / p;
          q >= -1e-6 && q <= 1 + 1e-6 && (Q = Math.max(Q, b));
        }
        return Q;
      },
      angles: t.map(([l, u]) => Math.atan2(u - 12, l - 12)),
      color: e.match(/fill="(#\w{6})"/)[1],
      path: a,
    };
  }
  const formasTreino = grausTreinamento.map((e) => ec(e.svg)),
    volta = 2 * Math.PI,
    angulos = [
      ...new Set(
        [...Array.from({ length: 48 }, (e, a) => (a * volta) / 48), ...formasTreino.flatMap((e) => e.angles)].map(
          (e) => Math.round(((e + volta) % volta) * 1e6) / 1e6,
        ),
      ),
    ].sort((e, a) => e - a),
    circulo = angulos.flatMap((e) => [12 + 5.5 * Math.cos(e), 12 + 5.5 * Math.sin(e)]),
    duracaoGiro = 350,
    pausa = 80,
    duracaoExpansao = 420,
    duracaoFinal = 100,
    parametrosGraus = [
      { count: 4, rise: 190, curve: 1.55, accent: 0 },
      { count: 5, rise: 155, curve: 1.85, accent: 0.03 },
      { count: 6, rise: 125, curve: 2.3, accent: 0.04 },
      { count: 8, rise: 140, curve: 2.05, accent: 0.14 },
    ].map(({ count: e, rise: a, curve: o, accent: t }) => ({
      rise: a,
      curve: o,
      delays: Array.from({ length: e }, (r, s) => {
        let i = s / (e - 1);
        return (duracaoExpansao - a) * (i - t * i * (1 - i));
      }),
      sectors: angulos.map((r) => {
        let s = (r / volta + 0.25) * e,
          i = Math.floor(s) % e,
          n = Math.min(1, Math.max(0, ((s % 1) - 0.32) / 0.36));
        return { index: i, next: (i + 1) % e, weight: n * n * (3 - 2 * n) };
      }),
      count: e,
    })),
    contornos = formasTreino.map((e) => ({
      points: angulos.flatMap((a) => {
        let o = e.radius(a);
        return [12 + o * Math.cos(a), 12 + o * Math.sin(a)];
      }),
      rgb: [1, 3, 5].map((a) => parseInt(e.color.slice(a, a + 2), 16)),
    })),
    animacoesGraus = new Map(),
    interpolar = (e, a, o) => e + (a - e) * o,
    suavizar = (e) => {
      let a = Math.max(0, Math.min(1, e));
      return a * a * (3 - 2 * a);
    };
  function tc(e, a) {
    return e >= 1 ? 1 : e ** a / (e ** a + (1 - e) ** a);
  }
  function Ji(e, a, o, t) {
    let r = new Array(circulo.length);
    return (
      a.sectors.forEach(({ index: s, next: i, weight: n }, c) => {
        let l = interpolar(o[s], o[i], n),
          u = t ? interpolar(t[s], t[i], n) : 0;
        for (let f = 2 * c; f < 2 * c + 2; f++) {
          let Q = e.points[f];
          r[f] = interpolar(circulo[f], Q, l) + (Q - 12) * u;
        }
      }),
      r
    );
  }
  function animarTreinamento(e, a, o, estrela) {
    let t = animacoesGraus.get(e);
    if ((t && (cancelAnimationFrame(t.id), animacoesGraus.delete(e)), a === o || movimentoReduzido.matches || util.buscar("#portal.still")))
      return;
    let s = (estrela || document.querySelector(`#sc .star-btn[data-i="${CSS.escape(e)}"]`))?.querySelector("svg"),
      i = s?.querySelector("path");
    if (!i || !contornos[a] || !contornos[o]) return;
    let n = t?.frame ?? contornos[a],
      c = contornos[o],
      l = parametrosGraus[a],
      u = parametrosGraus[o],
      f = new Array(l.count),
      Q = new Array(u.count),
      g = new Array(u.count),
      m = { frame: n, id: 0 };
    animacoesGraus.set(e, m);
    let h = performance.now(),
      A = n.angle ?? 0,
      P = 360 * (Math.floor(A / 360) + 1),
      E = Math.max(160, (duracaoGiro * (P - A)) / 360),
      p = E + pausa,
      b = p + duracaoExpansao + duracaoFinal;
    function q(C) {
      if (!s.isConnected) {
        animacoesGraus.delete(e);
        return;
      }
      let V = Math.max(0, C - h);
      if (V >= b || movimentoReduzido.matches || util.buscar("#portal.still")) {
        (i.removeAttribute("transform"),
          i.setAttribute("d", formasTreino[o].path),
          i.setAttribute("fill", formasTreino[o].color),
          animacoesGraus.delete(e));
        return;
      }
      let S = V / E,
        $ = interpolar(A, P, tc(S, u.curve)),
        N;
      if (V < E) {
        for (let y = 0; y < f.length; y++) {
          let M = 0.12 + (0.57 * y) / (f.length - 1);
          f[y] = 1 - suavizar((S - M) / 0.31);
        }
        N = Ji(n, l, f);
      } else if (V < p) N = circulo;
      else {
        for (let y = 0; y < Q.length; y++) {
          let M = V - p - u.delays[y],
            z = suavizar(M / u.rise);
          ((Q[y] = z), (g[y] = 0.05 * z * z * (1 - suavizar((M - u.rise) / duracaoFinal))));
        }
        N = Ji(c, u, Q, g);
      }
      let L = suavizar((V - E * 0.2) / (p + duracaoExpansao * 0.65 - E * 0.2)),
        w = n.rgb.map((y, M) => interpolar(y, c.rgb[M], L));
      ((m.frame = { points: N, rgb: w, angle: $ }),
        S < 1 ? i.setAttribute("transform", `rotate(${$} 12 12)`) : i.removeAttribute("transform"),
        i.setAttribute("d", "M" + N.map((y) => y.toFixed(2)).join(" ") + "Z"),
        i.setAttribute("fill", `rgb(${w.map(Math.round).join(",")})`),
        (m.id = requestAnimationFrame(q)));
    }
    q(h);
  }

  const nexBars = new WeakMap();

  return {
    movimentoReduzido, duracao, vibrar, nexMotionEnabled, nexAnimate, nexCast, nexNoteHeight, animarAba, animarIndicador, origemAba, animarTroca,
    animarEtapa, animarRecurso, nexEnterList, grausTreinamento, animarTreinamento, nexBars,
  };
}
