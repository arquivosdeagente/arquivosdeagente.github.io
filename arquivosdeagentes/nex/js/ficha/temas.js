function montarTemasFicha({ estado, layout, fundos }) {
  const padrao = "preto",
    paletas = {
      preto: {
        label: "Preto",
        swatch: "#111111",
        vars: {
          "--bg": "#000000",
          "--panel": "rgba(16, 16, 16, 0.86)",
          "--dlg-bg": "#111111",
          "--text": "#f4f4f4",
          "--accent": "#aaaaaa",
          "--accent-hi": "#f4f4f4",
          "--accent-soft": "rgba(255, 255, 255, 0.10)",
          "--accent-bar": "linear-gradient(180deg, #777777 0%, #aaaaaa 50%, #666666 100%)",
          "--glow-1": "rgba(255, 255, 255, 0.045)",
          "--glow-2": "rgba(255, 255, 255, 0.025)",
          "--glow-3": "transparent",
          "--avatar-bg": "#303030",
          "--tab-active-bg": "#f4f4f4",
          "--tab-active-fg": "#101010",
        },
      },
      rosa_isthela: {
        label: "Rosa",
        swatch: "#fab5d4",
        vars: {
          "--bg": "#050505",
          "--panel": "rgba(16,16,16,0.86)",
          "--dlg-bg": "#111111",
          "--text": "#f4f4f4",
          "--accent": "#fab5d4",
          "--accent-hi": "#ffd6e8",
          "--accent-soft": "rgba(250,181,212,0.28)",
          "--accent-bar": "linear-gradient(180deg,#a8587d 0%,#fab5d4 50%,#7d3b59 100%)",
          "--glow-1": "rgba(250,181,212,0.34)",
          "--glow-2": "rgba(214,122,165,0.40)",
          "--glow-3": "rgba(64,24,45,0.48)",
          "--avatar-bg": "#7a3857",
          "--tab-active-bg": "#fab5d4",
          "--tab-active-fg": "#1a0a12",
        },
      },
      carmesim: {
        label: "Carmesim",
        swatch: "#9e1d3c",
        vars: {
          "--bg": "#050505",
          "--panel": "rgba(16,16,16,0.86)",
          "--dlg-bg": "#111111",
          "--text": "#f4f4f4",
          "--accent": "#9e1d3c",
          "--accent-hi": "#ff9eb5",
          "--accent-soft": "rgba(158,29,60,0.28)",
          "--accent-bar": "linear-gradient(180deg,#6e1329 0%,#9e1d3c 50%,#5e1023 100%)",
          "--glow-1": "rgba(124,20,56,0.34)",
          "--glow-2": "rgba(118,16,52,0.42)",
          "--glow-3": "rgba(27,27,27,0.45)",
          "--avatar-bg": "#5c1122",
          "--tab-active-bg": "#ffffff",
          "--tab-active-fg": "#101010",
        },
      },
      sangue: {
        label: "Sangue",
        swatch: "#c41826",
        vars: {
          "--bg": "#050505",
          "--panel": "rgba(16,16,16,0.86)",
          "--dlg-bg": "#111111",
          "--text": "#f4f4f4",
          "--accent": "#c41826",
          "--accent-hi": "#ff7582",
          "--accent-soft": "rgba(196,24,38,0.28)",
          "--accent-bar": "linear-gradient(180deg,#7a0c15 0%,#c41826 50%,#59080f 100%)",
          "--glow-1": "rgba(180,22,36,0.38)",
          "--glow-2": "rgba(130,14,24,0.44)",
          "--glow-3": "rgba(60,10,16,0.48)",
          "--avatar-bg": "#700d16",
          "--tab-active-bg": "#ff3b4b",
          "--tab-active-fg": "#ffffff",
        },
      },
      energia: {
        label: "Energia",
        swatch: "#8f2de2",
        vars: {
          "--bg": "#050505",
          "--panel": "rgba(16,16,16,0.86)",
          "--dlg-bg": "#111111",
          "--text": "#f4f4f4",
          "--accent": "#8f2de2",
          "--accent-hi": "#cf9eff",
          "--accent-soft": "rgba(143,45,226,0.28)",
          "--accent-bar": "linear-gradient(180deg,#52148a 0%,#8f2de2 50%,#3a0d63 100%)",
          "--glow-1": "rgba(143,45,226,0.36)",
          "--glow-2": "rgba(95,28,175,0.42)",
          "--glow-3": "rgba(28,28,28,0.48)",
          "--avatar-bg": "#4d1482",
          "--tab-active-bg": "#b975ff",
          "--tab-active-fg": "#0d0d0d",
        },
      },
      conhecimento: {
        label: "Conhecimento",
        swatch: "#d4941c",
        vars: {
          "--bg": "#050505",
          "--panel": "rgba(16,16,16,0.86)",
          "--dlg-bg": "#111111",
          "--text": "#f4f4f4",
          "--accent": "#d4941c",
          "--accent-hi": "#ffd67a",
          "--accent-soft": "rgba(212,148,28,0.28)",
          "--accent-bar": "linear-gradient(180deg,#85590a 0%,#d4941c 50%,#5e3e06 100%)",
          "--glow-1": "rgba(212,148,28,0.32)",
          "--glow-2": "rgba(156,104,16,0.38)",
          "--glow-3": "rgba(58,42,14,0.45)",
          "--avatar-bg": "#754e09",
          "--tab-active-bg": "#f2b749",
          "--tab-active-fg": "#171005",
        },
      },
      morte: {
        label: "Morte",
        swatch: "#7d828c",
        vars: {
          "--bg": "#050505",
          "--panel": "rgba(16,16,16,0.86)",
          "--dlg-bg": "#111111",
          "--text": "#f4f4f4",
          "--accent": "#7d828c",
          "--accent-hi": "#d2d6de",
          "--accent-soft": "rgba(125,130,140,0.26)",
          "--accent-bar": "linear-gradient(180deg,#404040 0%,#7d828c 50%,#2a2a2a 100%)",
          "--glow-1": "rgba(130,135,145,0.22)",
          "--glow-2": "rgba(85,88,96,0.28)",
          "--glow-3": "rgba(33,33,33,0.45)",
          "--avatar-bg": "#343434",
          "--tab-active-bg": "#e2e5eb",
          "--tab-active-fg": "#0d0d0d",
        },
      },
      medo: {
        label: "Medo",
        swatch: "#57b8d9",
        vars: {
          "--bg": "#050505",
          "--panel": "rgba(16,16,16,0.86)",
          "--dlg-bg": "#111111",
          "--text": "#f4f4f4",
          "--accent": "#57b8d9",
          "--accent-hi": "#aee8fc",
          "--accent-soft": "rgba(87,184,217,0.26)",
          "--accent-bar": "linear-gradient(180deg,#296a82 0%,#57b8d9 50%,#1b4959 100%)",
          "--glow-1": "rgba(87,184,217,0.28)",
          "--glow-2": "rgba(52,126,156,0.34)",
          "--glow-3": "rgba(38,38,38,0.46)",
          "--avatar-bg": "#22586e",
          "--tab-active-bg": "#8cd9f5",
          "--tab-active-fg": "#101010",
        },
      },
      tenebris: {
        label: "Roxo",
        swatch: "#5d47b8",
        vars: {
          "--bg": "#050505",
          "--panel": "rgba(16,16,16,0.86)",
          "--dlg-bg": "#111111",
          "--text": "#f4f4f4",
          "--accent": "#5d47b8",
          "--accent-hi": "#b5a6ff",
          "--accent-soft": "rgba(93,71,184,0.3)",
          "--accent-bar": "linear-gradient(180deg,#33256b 0%,#5d47b8 50%,#1f1f1f 100%)",
          "--glow-1": "rgba(93,71,184,0.34)",
          "--glow-2": "rgba(46,35,105,0.42)",
          "--glow-3": "rgba(20,20,20,0.5)",
          "--avatar-bg": "#2f2363",
          "--tab-active-bg": "#9c8aff",
          "--tab-active-fg": "#0c0c0c",
        },
      },
      toxico: {
        label: "Transmissão",
        swatch: "#1fb886",
        vars: {
          "--bg": "#040807",
          "--panel": "rgba(14,14,14,0.87)",
          "--dlg-bg": "#101010",
          "--text": "#f4f4f4",
          "--accent": "#1fb886",
          "--accent-hi": "#7ff0c8",
          "--accent-soft": "rgba(31,184,134,0.28)",
          "--accent-bar": "linear-gradient(180deg,#0c4a36 0%,#1fb886 50%,#0c4a36 100%)",
          "--glow-1": "rgba(31,184,134,0.32)",
          "--glow-2": "rgba(12,74,54,0.45)",
          "--glow-3": "rgba(12,74,54,0.3)",
          "--avatar-bg": "#0c4a36",
          "--tab-active-bg": "#7ff0c8",
          "--tab-active-fg": "#0c0806",
        },
      },
      cobre: {
        label: "Contemplação",
        swatch: "#a8642f",
        vars: {
          "--bg": "#080504",
          "--panel": "rgba(14,14,14,0.87)",
          "--dlg-bg": "#101010",
          "--text": "#f4f4f4",
          "--accent": "#a8642f",
          "--accent-hi": "#dda06a",
          "--accent-soft": "rgba(168,100,47,0.28)",
          "--accent-bar": "linear-gradient(180deg,#4a2410 0%,#a8642f 50%,#4a2410 100%)",
          "--glow-1": "rgba(168,100,47,0.32)",
          "--glow-2": "rgba(74,36,16,0.45)",
          "--glow-3": "rgba(74,36,16,0.3)",
          "--avatar-bg": "#4a2410",
          "--tab-active-bg": "#dda06a",
          "--tab-active-fg": "#0c0806",
        },
      },
      intencao: {
        label: "Intenção",
        swatch: "#d3202e",
        vars: {
          "--bg": "#080304",
          "--panel": "rgba(14,14,14,0.87)",
          "--dlg-bg": "#101010",
          "--text": "#f4f4f4",
          "--accent": "#d3202e",
          "--accent-hi": "#ff8a6b",
          "--accent-soft": "rgba(211,32,46,0.28)",
          "--accent-bar": "linear-gradient(180deg,#5c0b12 0%,#d3202e 50%,#5c0b12 100%)",
          "--glow-1": "rgba(211,32,46,0.32)",
          "--glow-2": "rgba(92,11,18,0.45)",
          "--glow-3": "rgba(92,11,18,0.3)",
          "--avatar-bg": "#5c0b12",
          "--tab-active-bg": "#ff8a6b",
          "--tab-active-fg": "#0c0806",
        },
      },
      assombracao: {
        label: "Assombração",
        swatch: "#8aa3b4",
        vars: {
          "--bg": "#060708",
          "--panel": "rgba(14,14,14,0.87)",
          "--dlg-bg": "#101010",
          "--text": "#f4f4f4",
          "--accent": "#8aa3b4",
          "--accent-hi": "#cfe0ea",
          "--accent-soft": "rgba(138,163,180,0.28)",
          "--accent-bar": "linear-gradient(180deg,#2c3442 0%,#8aa3b4 50%,#2c3442 100%)",
          "--glow-1": "rgba(138,163,180,0.32)",
          "--glow-2": "rgba(44,52,66,0.45)",
          "--glow-3": "rgba(44,52,66,0.3)",
          "--avatar-bg": "#2c3442",
          "--tab-active-bg": "#cfe0ea",
          "--tab-active-fg": "#0c0806",
        },
      },
    },
    gruposCores = [
      ["Elementos", ["morte", "sangue", "conhecimento", "energia", "medo"]],
      ["Sub-elementos", ["intencao", "cobre", "toxico", "assombracao"]],
      ["Cores", ["preto", "carmesim", "tenebris", "rosa_isthela"]],
    ];
  function corClara(e) {
    try {
      let a = String(e || "")
        .trim()
        .replace(/^#/, "");
      if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(a)) return !1;
      a.length === 3 &&
        (a = a
          .split("")
          .map((s) => s + s)
          .join(""));
      let o = parseInt(a.slice(0, 2), 16),
        t = parseInt(a.slice(2, 4), 16),
        r = parseInt(a.slice(4, 6), 16);
      return 0.2126 * o + 0.7152 * t + 0.0722 * r >= 130;
    } catch {
      return !1;
    }
  }
  function contrasteHexagono(e) {
    let a = String(e || "").replace(/^#/, "");
    if (!/^(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(a)) return "#fff";
    let o = a.length === 3 ? a.replace(/./g, "$&$&") : a,
      [t, r, s] = o.match(/../g).map((i) => {
        let n = parseInt(i, 16) / 255;
        return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * t + 0.7152 * r + 0.0722 * s > 0.17912878475 ? "#000" : "#fff";
  }

  function rgb(e) {
    let a = String(e || "")
        .replace("#", "")
        .trim(),
      o =
        a.length === 3
          ? a
              .split("")
              .map((r) => r + r)
              .join("")
          : a,
      t = parseInt(o, 16);
    return Number.isNaN(t) ? [158, 29, 60] : [(t >> 16) & 255, (t >> 8) & 255, t & 255];
  }
  function gerarCoresBarras(e) {
    let [a, o, t] = rgb(e).map((g) => g / 255),
      r = Math.max(a, o, t),
      s = Math.min(a, o, t),
      i = r - s,
      n = 0,
      c = (r + s) / 2,
      l = i === 0 ? 0 : i / (1 - Math.abs(2 * c - 1));
    i &&
      (r === a ? (n = ((o - t) / i) % 6) : r === o ? (n = (t - a) / i + 2) : (n = (a - o) / i + 4),
      (n *= 60),
      n < 0 && (n += 360));
    let u = l < 0.15,
      f = u ? l * 100 : Math.max(l * 100, 48),
      Q = (g, m) => {
        let h = (n + g + 360) % 360,
          A = Math.min(70, f) / 100,
          P = Math.max(30, Math.min(58, 44 + m)) / 100,
          E = (1 - Math.abs(2 * P - 1)) * A,
          p = E * (1 - Math.abs(((h / 60) % 2) - 1)),
          b = P - E / 2,
          [q, C, V] =
            h < 60
              ? [E, p, 0]
              : h < 120
                ? [p, E, 0]
                : h < 180
                  ? [0, E, p]
                  : h < 240
                    ? [0, p, E]
                    : h < 300
                      ? [p, 0, E]
                      : [E, 0, p];
        return (
          "#" +
          [q, C, V]
            .map((S) =>
              Math.round((S + b) * 255)
                .toString(16)
                .padStart(2, "0"),
            )
            .join("")
        );
      };
    return { pv: Q(0, 0), san: Q(u ? 0 : -20, u ? -10 : -6), pe: Q(u ? 0 : 20, u ? 12 : 8) };
  }
  const barrasPadrao = { pv: "#b02433", san: "#862699", pe: "#db7612" },
    temasComBarrasPadrao = [padrao, "morte", "sangue", "conhecimento", "energia", "medo", "carmesim", "tenebris", "rosa_isthela"];
  function paletaBarras(e, a, o) {
    return !o && temasComBarrasPadrao.indexOf(e) >= 0 ? barrasPadrao : gerarCoresBarras(a);
  }
  // Limita só a cor exibida. O brilho branco do degradê chega a 12%.
  function corBarraLegivel(cor) {
    const canais = rgb(cor);
    const pesos = [0.2126, 0.7152, 0.0722];
    for (let passo = 100; passo >= 0; passo--) {
      const tom = canais.map(c => Math.floor(c * passo / 100));
      const luminancia = tom.reduce((soma, c, i) => {
        const claro = Math.ceil(c * 0.88 + 255 * 0.12) / 255;
        return soma + pesos[i] * ((claro + 0.055) / 1.055) ** 2.4;
      }, 0);
      if (1.05 / (luminancia + 0.05) >= 4.6)
        return "#" + tom.map(c => c.toString(16).padStart(2, "0")).join("");
    }
    return "#000000";
  }
  function ajustarCor(e, a) {
    let [o, t, r] = rgb(e),
      s = (i) => Math.max(0, Math.min(255, Math.round(i + a)));
    return "#" + [s(o), s(t), s(r)].map((i) => i.toString(16).padStart(2, "0")).join("");
  }
  function contraste(e) {
    let [a, o, t] = rgb(e);
    return (0.299 * a + 0.587 * o + 0.114 * t) / 255 > 0.58 ? "#101010" : "#ffffff";
  }
  function coresPersonalizadas() {
    let e = paletaAtual();
    return (delete e.line, e);
  }
  const chaveTemas = "opSavedThemes";
  function listarSalvos() {
    try {
      let e = JSON.parse(localStorage.getItem(chaveTemas) || "[]");
      return Array.isArray(e) ? e : [];
    } catch {
      return [];
    }
  }
  function salvar(e) {
    try {
      localStorage.setItem(chaveTemas, JSON.stringify(e));
    } catch {}
  }
  function coresBarras() {
    let e = paletaAtual(),
      a = paletaBarras(estado.fichaAtual().theme, e.accent, estado.fichaAtual().customColors),
      o = estado.fichaAtual().customBars || {};
    return { pv: o.pv || a.pv, san: o.san || a.san, pe: o.pe || a.pe };
  }
  function paletaAtual(e = estado.fichaAtual()) {
    let a = paletas[e.theme] || paletas[padrao],
      o = e.customColors && !(e.customColors.bg && corClara(e.customColors.bg)) ? e.customColors : {};
    return {
      accent: o.accent || a.vars["--accent"],
      accentHi: o.accentHi || a.vars["--accent-hi"],
      bg: o.bg || a.vars["--bg"],
      panelBase: o.panelBase || a.vars["--dlg-bg"],
      text: o.text || a.vars["--text"] || "#f5f2f7",
      tabBg: o.tabBg || a.vars["--tab-active-bg"],
      tabFg: o.tabFg || contraste(o.tabBg || a.vars["--tab-active-bg"]),
      plate: o.plate || a.vars["--dlg-bg"],
      line: o.line || o.tabBg || a.vars["--tab-active-bg"],
      muted: o.muted || a.vars["--muted"] || "#a6a6a6",
      border: o.border || "#ffffff",
      avatar: o.avatar || ajustarCor(o.accent || a.vars["--accent"], -45),
      hexLine: o.hexLine || "#ffffff",
      hexFill: o.hexFill || "#121212",
    };
  }
  function aplicarPaleta(raiz, paleta) {
    Object.entries(paleta.vars).forEach(([s, i]) => raiz.style.setProperty(s, i));
    let opacidade = Math.max(0.25, Math.min(1, Number(estado.fichaAtual().panelAlpha ?? 84) / 100));
    if (estado.fichaAtual().customColors) {
      let s = paletaAtual(),
        [i, n, c] = rgb(s.accent),
        [l, u, f] = rgb(s.panelBase);
      (raiz.style.setProperty("--accent", s.accent),
        raiz.style.setProperty("--accent-hi", s.accentHi),
        raiz.style.setProperty("--accent-soft", `rgba(${i},${n},${c},0.28)`),
        raiz.style.setProperty(
          "--accent-bar",
          `linear-gradient(180deg,${ajustarCor(s.accent, -35)} 0%,${s.accent} 50%,${ajustarCor(s.accent, -45)} 100%)`,
        ),
        raiz.style.setProperty("--glow-1", `rgba(${i},${n},${c},0.34)`),
        raiz.style.setProperty("--glow-2", `rgba(${i},${n},${c},0.42)`),
        raiz.style.setProperty("--bg", s.bg),
        raiz.style.setProperty("--dlg-bg", s.panelBase),
        raiz.style.setProperty("--panel", `rgba(${l},${u},${f},${opacidade})`),
        raiz.style.setProperty("--avatar-bg", ajustarCor(s.accent, -45)),
        raiz.style.setProperty("--text", s.text),
        raiz.style.setProperty("--tab-active-bg", s.tabBg),
        raiz.style.setProperty("--tab-active-fg", contraste(s.tabBg)));
    } else if (estado.fichaAtual().panelAlpha != null && estado.fichaAtual().panelAlpha !== 84) {
      let [s, i, n] = rgb(paleta.vars["--dlg-bg"]);
      raiz.style.setProperty("--panel", `rgba(${s},${i},${n},${opacidade})`);
    }
    let cores = estado.fichaAtual().customColors || {},
      variaveis = {
        "--plate": cores.plate,
        "--strip-line": cores.line,
        "--muted": cores.muted,
        "--hex-line": cores.hexLine,
        "--hex-fill": cores.hexFill,
        "--hex-text": contrasteHexagono(cores.hexFill),
      };
    if (
      (cores.tabFg && raiz.style.setProperty("--tab-active-fg", cores.tabFg),
      cores.avatar && raiz.style.setProperty("--avatar-bg", cores.avatar),
      cores.border)
    ) {
      let s = rgb(cores.border).join(",");
      ((variaveis["--line"] = `rgba(${s},0.18)`), (variaveis["--line-soft"] = `rgba(${s},0.09)`));
    } else variaveis["--line"] = variaveis["--line-soft"] = null;
    for (let [s, i] of Object.entries(variaveis)) i ? raiz.style.setProperty(s, i) : raiz.style.removeProperty(s);
  }
  function aplicarBarras(raiz, paleta) {
    let personalizadas = estado.fichaAtual().customBars || {},
      destaque = estado.fichaAtual().customColors ? paletaAtual().accent : paleta.vars["--accent"] || paletas[padrao].vars["--accent"],
      cores = paletaBarras(estado.fichaAtual().theme, destaque, estado.fichaAtual().customColors);
    for (let s of ["pv", "san", "pe"]) {
      let i = corBarraLegivel(personalizadas[s] || cores[s]);
      (raiz.style.setProperty(`--bar-${s}-1`, ajustarCor(i, -32)), raiz.style.setProperty(`--bar-${s}-2`, i));
    }
  }

  function aplicar() {
    const raiz = document.documentElement;
    const ficha = estado.fichaAtual();
    const paleta = paletas[ficha.theme] || paletas[padrao];
    raiz.toggleAttribute("data-paleta-personalizada", paleta !== paletas[padrao] || !!ficha.customColors);
    layout.atualizarColunas(ficha.layoutMode || "auto");
    aplicarPaleta(raiz, paleta);
    aplicarBarras(raiz, paleta);
    fundos.aplicarFundo(raiz);
    const navegador = document.querySelector('meta[name="theme-color"]');
    if (navegador) navegador.content = raiz.style.getPropertyValue("--bg") || paletas[padrao].vars["--bg"];
  }

  return {
    padrao, paletas, gruposCores, corClara, rgb, paletaBarras, corBarraLegivel, ajustarCor, contraste,
    barrasPadrao, coresPersonalizadas, listarSalvos, salvar, coresBarras, paletaAtual, aplicar,
  };
}
