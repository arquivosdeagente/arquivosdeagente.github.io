function montarImagensFicha({ dialogos, estado, util, sessao, exibicao, regras }) {
  function comprimirImagem(tela, qualidade, limite) {
    let t = "image/webp",
      r = tela.toDataURL(t, qualidade);
    if (!r.startsWith("data:image/webp")) {
      let l = tela.getContext("2d").getImageData(0, 0, tela.width, tela.height).data;
      t = "image/jpeg";
      for (let u = 3; u < l.length; u += 4)
        if (l[u] !== 255) {
          t = "image/png";
          break;
        }
      r = tela.toDataURL(t, qualidade);
    }
    if ((t !== "image/png" && r.length > limite && (r = tela.toDataURL(t, 0.68)), r.length <= limite)) return r;
    let s = Math.max(0.65, Math.sqrt(limite / r.length)),
      i = document.createElement("canvas");
    ((i.width = Math.max(1, Math.round(tela.width * s))), (i.height = Math.max(1, Math.round(tela.height * s))));
    let n = i.getContext("2d");
    ((n.imageSmoothingQuality = "high"), n.drawImage(tela, 0, 0, i.width, i.height));
    let c = i.toDataURL(t, 0.7);
    return c.length < r.length ? c : r;
  }
  function recortar(e, a) {
    if (!String(e).startsWith("data:image/")) return;
    let o = new Image();
    ((o.onload = () => {
      let s = Math.min(o.width, o.height),
        i = s / Math.max(o.width, o.height),
        n = 4,
        c = { z: 1, x: 0, y: 0, ...(a || {}) };
      dialogos.abrir(
        "Ajustar foto",
        `
      <p class="dlg-hint">Arraste para posicionar. Use o controle, a rolagem do mouse ou dois dedos para mudar o tamanho.</p>
      <canvas class="av-crop" id="avCrop" width="840" height="840" tabindex="0" aria-label="Prévia da foto. Use as setas para mover."></canvas>
      <div class="cfg-slider">
        <div><span>Tamanho</span><strong id="avZoomVal"></strong></div>
        <input type="range" class="op-range" id="avZoom" min="${Math.ceil(i * 100)}" max="${n * 100}" value="${Math.round(c.z * 100)}" aria-label="Tamanho da foto">
      </div>
      <div class="av-tools">
        <button type="button" class="mini-btn" id="avAll">Imagem inteira</button>
        <button type="button" class="mini-btn" id="avFill">Preencher</button>
        <button type="button" class="mini-btn" data-a="avatarpick">Trocar imagem</button>
        <button type="button" class="mini-btn danger" data-a="avatarclear">Remover</button>
      </div>
    `,
        () => {
          let P = document.createElement("canvas");
          ((P.width = P.height = 384),
            Q(P),
            (estado.fichaAtual().avatar = comprimirImagem(P, 0.88, 36e3)),
            (estado.fichaAtual().avatarSrc = e),
            (estado.fichaAtual().avatarFit = { z: c.z, x: c.x, y: c.y }));
        },
        { size: "sm" },
      );
      let l = util.buscar("#avCrop"),
        u = util.buscar("#avZoom"),
        f = util.buscar("#avZoomVal");
      function Q(P) {
        let E = P.width,
          p = (o.width / s) * c.z,
          b = (o.height / s) * c.z,
          q = Math.abs(p - 1) / 2,
          C = Math.abs(b - 1) / 2;
        ((c.x = Math.max(-q, Math.min(q, c.x))), (c.y = Math.max(-C, Math.min(C, c.y))));
        let V = P.getContext("2d");
        (V.clearRect(0, 0, E, E),
          (V.imageSmoothingQuality = "high"),
          V.drawImage(o, (0.5 - p / 2 + c.x) * E, (0.5 - b / 2 + c.y) * E, p * E, b * E));
      }
      let g = () => {
          (Q(l), (u.value = Math.round(c.z * 100)), (f.textContent = u.value + "%"));
        },
        m = (P, E = 0, p = 0) => {
          let b = Math.max(i, Math.min(n, P)),
            q = b / c.z;
          ((c.x = E - (E - c.x) * q), (c.y = p - (p - c.y) * q), (c.z = b), g());
        },
        h = (P, E) => {
          let p = l.getBoundingClientRect();
          return [(P - p.left) / p.width - 0.5, (E - p.top) / p.height - 0.5];
        },
        A = new Map();
      ((l.onpointerdown = (P) => {
        (l.setPointerCapture(P.pointerId), A.set(P.pointerId, h(P.clientX, P.clientY)));
      }),
        (l.onpointermove = (P) => {
          let E = A.get(P.pointerId);
          if (!E) return;
          let p = h(P.clientX, P.clientY),
            b = [...A].find(([q]) => q !== P.pointerId)?.[1];
          if ((A.set(P.pointerId, p), b)) {
            let q = Math.hypot(E[0] - b[0], E[1] - b[1]),
              C = Math.hypot(p[0] - b[0], p[1] - b[1]);
            ((c.x += (p[0] - E[0]) / 2),
              (c.y += (p[1] - E[1]) / 2),
              q > 0 && m((c.z * C) / q, (p[0] + b[0]) / 2, (p[1] + b[1]) / 2));
          } else ((c.x += p[0] - E[0]), (c.y += p[1] - E[1]), g());
        }),
        (l.onpointerup = l.onpointercancel = (P) => A.delete(P.pointerId)),
        l.addEventListener(
          "wheel",
          (P) => {
            (P.preventDefault(), m(c.z * Math.exp(-P.deltaY * 0.0015), ...h(P.clientX, P.clientY)));
          },
          { passive: !1 },
        ),
        (l.onkeydown = (P) => {
          let E = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[P.key];
          E && (P.preventDefault(), (c.x += E[0] * 0.02), (c.y += E[1] * 0.02), g());
        }),
        (u.oninput = () => m(u.value / 100)),
        (util.buscar("#avAll").onclick = () => {
          ((c.x = c.y = 0), m(i));
        }),
        (util.buscar("#avFill").onclick = () => {
          ((c.x = c.y = 0), m(1));
        }),
        g());
    }),
      (o.src = e));
  }
  function selecionar(e, a = 240, o = 0.84) {
    let t = util.buscar("#file");
    t.value = "";
    let r = estado.fichaAtual();
    ((t.onchange = async () => {
      let s;
      try {
        if (!t.files?.[0] || ((s = await createImageBitmap(t.files[0])), r !== estado.fichaAtual())) return;
        let i = Math.min(1, a / Math.max(s.width, s.height)),
          n = document.createElement("canvas");
        ((n.width = Math.max(1, Math.round(s.width * i))),
          (n.height = Math.max(1, Math.round(s.height * i))));
        let c = n.getContext("2d");
        ((c.imageSmoothingEnabled = !0),
          (c.imageSmoothingQuality = "high"),
          c.drawImage(s, 0, 0, n.width, n.height));
        let l = comprimirImagem(n, o, a > 800 ? 32e4 : 1e5);
        if (!l.startsWith("data:image/")) throw new Error("Imagem inválida");
        // O guia guarda a foto no rascunho até o jogador abrir a ficha.
        if (e(l) !== false) {
          sessao.salvar();
          exibicao.renderizar();
        }
      } catch {
        r === estado.fichaAtual() && regras.avisar("Não foi possível carregar a imagem. Tente um arquivo PNG, JPEG ou WebP.");
      } finally {
        s?.close();
      }
    }),
      t.click());
  }

  return {
    recortar, selecionar,
  };
}
