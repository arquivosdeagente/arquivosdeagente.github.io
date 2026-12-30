function registrarCoresFicha({ temas, estado, seletores, util, sessao, dialogos }) {
  let selecao = null;
  function hexParaHsv(e) {
    let a = temas.rgb(e),
      o = a[0] / 255,
      t = a[1] / 255,
      r = a[2] / 255,
      s = Math.max(o, t, r),
      i = Math.min(o, t, r),
      n = s - i,
      c = 0;
    return (
      n &&
        (s === o ? (c = ((t - r) / n) % 6) : s === t ? (c = (r - o) / n + 2) : (c = (o - t) / n + 4),
        (c *= 60),
        c < 0 && (c += 360)),
      { h: c, s: s ? n / s : 0, v: s }
    );
  }
  function hsvParaHex(e, a, o) {
    e = ((e % 360) + 360) % 360;
    let t = o * a,
      r = t * (1 - Math.abs(((e / 60) % 2) - 1)),
      s = o - t,
      i = 0,
      n = 0,
      c = 0;
    e < 60
      ? ((i = t), (n = r))
      : e < 120
        ? ((i = r), (n = t))
        : e < 180
          ? ((n = t), (c = r))
          : e < 240
            ? ((n = r), (c = t))
            : e < 300
              ? ((i = r), (c = t))
              : ((i = t), (c = r));
    let l = (u) =>
      Math.round((u + s) * 255)
        .toString(16)
        .padStart(2, "0");
    return "#" + l(i) + l(n) + l(c);
  }
  function listarRecentes() {
    try {
      let e = JSON.parse(localStorage.getItem("opRecentColors") || "[]");
      return Array.isArray(e)
        ? e
            .filter(function (a) {
              return /^#[0-9a-f]{6}$/i.test(a);
            })
            .slice(0, 11)
        : [];
    } catch {
      return [];
    }
  }
  function registrarRecente(e) {
    try {
      let a = listarRecentes().filter(function (o) {
        return o.toLowerCase() !== e.toLowerCase();
      });
      (a.unshift(e), localStorage.setItem("opRecentColors", JSON.stringify(a.slice(0, 11))));
    } catch {}
  }
  const { barrasPadrao } = temas;
  function lerCor(e, a) {
    return e === "cbar" ? (estado.fichaAtual().customBars || barrasPadrao)[a] || barrasPadrao[a] : temas.paletaAtual()[a];
  }
  function aplicarCor(e) {
    if (selecao.attr === "cbar") {
      (estado.fichaAtual().customBars || (estado.fichaAtual().customBars = Object.assign({}, barrasPadrao)), (estado.fichaAtual().customBars[selecao.key] = e));
      let t = selecao.key === "pv" ? "#prevPv" : selecao.key === "san" ? "#prevSan" : "#prevPe",
        r = document.querySelector(t);
      r && (r.style.background = e);
    } else (estado.fichaAtual().customColors || (estado.fichaAtual().customColors = temas.coresPersonalizadas()), (estado.fichaAtual().customColors[selecao.key] = e));
    let a = document.querySelector('[data-hex="' + selecao.key + '"]');
    a && (a.textContent = e);
    let o = document.querySelector('[data-sw="' + selecao.attr + ":" + selecao.key + '"]');
    (o && (o.style.background = e), temas.aplicar());
  }
  function gerarVariacoes(e, a, o) {
    let t = (s) => hsvParaHex(e, Math.max(0, a * (1 - s)), Math.min(1, o + (1 - o) * s)),
      r = (s) => hsvParaHex(e, a, o * (1 - s));
    return [
      ["Claro 2", t(0.55)],
      ["Claro 1", t(0.28)],
      ["Escuro 1", r(0.28)],
      ["Escuro 2", r(0.55)],
      ["Complementar", hsvParaHex(e + 180, a, o)],
      ["Análoga −", hsvParaHex(e - 30, a, o)],
      ["Análoga +", hsvParaHex(e + 30, a, o)],
      ["Tríade −", hsvParaHex(e - 120, a, o)],
      ["Tríade +", hsvParaHex(e + 120, a, o)],
      ["Suave", hsvParaHex(e, a * 0.45, Math.min(1, o * 0.95 + 0.1))],
    ];
  }
  function botaoCor(e, a) {
    return (
      '<button type="button" class="cpk-sw" data-a="cpset" data-i="' +
      a +
      '" style="background:' +
      a +
      '" title="' +
      a +
      '"><i>' +
      e +
      "</i></button>"
    );
  }
  function montarSeletor() {
    let e = [350, 0, 22, 42, 95, 150, 175, 198, 220, 265, 305],
      a = [
        [0.3, 1],
        [0.52, 0.96],
        [0.74, 0.9],
        [0.9, 0.78],
        [0.95, 0.62],
        [0.9, 0.45],
        [0.85, 0.3],
      ],
      o = "";
    a.forEach(function (n) {
      e.forEach(function (c) {
        let l = hsvParaHex(c, n[0], n[1]);
        o +=
          '<button type="button" class="cpk-pal-sw" data-a="cpset" data-i="' +
          l +
          '" style="background:' +
          l +
          '" title="' +
          l +
          '"></button>';
      });
    });
    for (let n = 0; n < 11; n++) {
      let c = hsvParaHex(0, 0, 1 - n / 10);
      o +=
        '<button type="button" class="cpk-pal-sw" data-a="cpset" data-i="' +
        c +
        '" style="background:' +
        c +
        '" title="' +
        c +
        '"></button>';
    }
    let t = listarRecentes()
      .map(function (n) {
        return (
          '<button type="button" class="cpk-pal-sw" data-a="cpset" data-i="' +
          n +
          '" style="background:' +
          n +
          '" title="' +
          n +
          '"></button>'
        );
      })
      .join("");
    (seletores.fechar(),
      (util.buscar("#cpDlg").innerHTML =
        '<h3>Selecionar Cor</h3><div class="cpk-sub">' +
        util.escapar(selecao.label) +
        '</div><div class="cpk-cmp"><div id="cpkOld"><span>Atual</span></div><div id="cpkNew"><span>Nova</span></div></div><div class="cpk-sv" id="cpkSv"><div class="cpk-handle" id="cpkHandle"></div></div><input type="range" class="cpk-hue" id="cpkHue" min="0" max="360" step="1"><div class="cpk-row"><label>HEX</label><input type="text" id="cpkHex" maxlength="7" spellcheck="false" autocomplete="off"><code class="cpk-rgb" id="cpkRgb"></code></div><div class="color-group-lbl">Variações da cor</div><div class="cpk-var" id="cpkVar"></div><div class="color-group-lbl">Paleta</div><div class="cpk-pal">' +
        o +
        "</div>" +
        (t ? `<div class="color-group-lbl">Cores recentes</div><div class="cpk-themes">${t}</div>` : "") +
        '<div class="cpk-foot"><button type="button" class="mini-btn" data-a="cpcancel">Cancelar</button><button type="button" class="mini-btn cpk-ok" data-a="cpok">Aplicar</button></div>'));
    let r = util.buscar("#cpkSv"),
      s = function (n) {
        let c = r.getBoundingClientRect();
        ((selecao.s = Math.min(1, Math.max(0, (n.clientX - c.left) / c.width))),
          (selecao.v = 1 - Math.min(1, Math.max(0, (n.clientY - c.top) / c.height))),
          atualizarCor(!1, !1));
      };
    (r.addEventListener("pointerdown", function (n) {
      (n.preventDefault(), r.setPointerCapture(n.pointerId), (selecao.drag = !0), s(n));
    }),
      r.addEventListener("pointermove", function (n) {
        selecao.drag && s(n);
      }));
    let i = function () {
      selecao && selecao.drag && ((selecao.drag = !1), atualizarCor(!1, !0));
    };
    (r.addEventListener("pointerup", i),
      r.addEventListener("pointercancel", i),
      util.buscar("#cpkHue").addEventListener("input", function (n) {
        ((selecao.h = +n.target.value), atualizarCor(!1, !1));
      }),
      util.buscar("#cpkHue").addEventListener("change", function () {
        atualizarCor(!1, !0);
      }),
      util.buscar("#cpkHex").addEventListener("input", function (n) {
        let c = n.target.value.trim();
        if ((c[0] !== "#" && (c = "#" + c), /^#[0-9a-fA-F]{6}$/.test(c))) {
          let l = hexParaHsv(c);
          ((selecao.h = l.h), (selecao.s = l.s), (selecao.v = l.v), atualizarCor(!0, !0));
        }
      }));
  }
  function atualizarCor(e, a) {
    selecao.hex = hsvParaHex(selecao.h, selecao.s, selecao.v);
    atualizarControles(e);
    if (a) atualizarPrevia();
  }
  function atualizarControles(e) {
    let a = selecao.hex,
      o = temas.rgb(a),
      t = util.buscar("#cpkSv");
    if (!t) return;
    t.style.setProperty("--hue", hsvParaHex(selecao.h, 1, 1));
    let r = util.buscar("#cpkHandle");
    ((r.style.left = selecao.s * 100 + "%"), (r.style.top = (1 - selecao.v) * 100 + "%"), (r.style.background = a));
    let s = util.buscar("#cpkNew");
    ((s.style.background = a),
      (s.style.color = temas.contraste(a)),
      e || (util.buscar("#cpkHex").value = a),
      (util.buscar("#cpkRgb").textContent = "RGB " + o[0] + ", " + o[1] + ", " + o[2]));
  }
  function atualizarPrevia() {
    if (!selecao) return;
    let e = util.buscar("#cpkOld");
    ((e.style.background = selecao.orig),
      (e.style.color = temas.contraste(selecao.orig)),
      (util.buscar("#cpkHue").value = Math.round(selecao.h)),
      (util.buscar("#cpkVar").innerHTML = gerarVariacoes(selecao.h, selecao.s, selecao.v)
        .map(function (a) {
          return botaoCor(a[0], a[1]);
        })
        .join("")),
      aplicarCor(selecao.hex));
  }
  function exibirCor(e) {
    (atualizarControles(e), atualizarPrevia());
  }
  document.addEventListener(
    "close",
    function (e) {
      if (!e.target || e.target.id !== "cpDlg" || !selecao) return;
      let a = selecao;
      ((selecao = null),
        a.ok ||
          ((estado.fichaAtual().customColors = a.snapC ? JSON.parse(a.snapC) : void 0),
          (estado.fichaAtual().customBars = a.snapB ? JSON.parse(a.snapB) : void 0),
          a.snapC || delete estado.fichaAtual().customColors,
          a.snapB || delete estado.fichaAtual().customBars,
          sessao.salvar(),
          temas.aplicar()),
        util.buscar("#dlg") && util.buscar("#dlg").open && dialogos.executar("cfg"));
    },
    !0,
  );
  dialogos.registrar({
    cpick: (e, a) => {
      let o = String(e).split(":"),
        t = o[0],
        r = o[1],
        s = lerCor(t, r) || "#888888",
        i = hexParaHsv(s);
      ((selecao = {
        attr: t,
        key: r,
        label: a || "",
        h: i.h,
        s: i.s,
        v: i.v,
        hex: s,
        orig: s,
        ok: !1,
        drag: !1,
        snapC: estado.fichaAtual().customColors ? JSON.stringify(estado.fichaAtual().customColors) : "",
        snapB: estado.fichaAtual().customBars ? JSON.stringify(estado.fichaAtual().customBars) : "",
      }),
        montarSeletor(),
        util.buscar("#cpDlg").showModal(),
        exibirCor(!1));
    },
    cpset: (e) => {
      if (!selecao) return;
      let a = hexParaHsv(e);
      ((selecao.h = a.h), (selecao.s = a.s), (selecao.v = a.v), atualizarCor(!1, !0));
    },
    cpok: () => {
      selecao && (aplicarCor(selecao.hex), registrarRecente(selecao.hex), (selecao.ok = !0), sessao.salvar(), util.buscar("#cpDlg").close());
    },
    cpcancel: () => {
      util.buscar("#cpDlg").close();
    },
  });
}
