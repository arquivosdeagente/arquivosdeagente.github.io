// O endereço absoluto só é resolvido quando uma arte é usada.
function montarFundosFicha({ estado, util }) {
  function arte(nome, base, dim, miniatura, retrato, paisagem) {
    const imagem = caminho => () => "url('" + new URL(caminho, document.baseURI).href + "')";
    return { nome, base, dim, mini: "url('" + miniatura + "')", img: imagem(retrato), imgL: imagem(paisagem) };
  }
  const urlSvg = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const gruposFundos = [
    ["Elementos (arte)", ["el_morte", "el_sangue", "el_conhecimento", "el_energia"]],
    ["Sub-elementos (arte)", ["intencao", "contemplacao", "floresta", "cinzas"]],
    ["Cores e efeitos", ["nevoa", "sangue", "ouro", "aurora", "meianoite", "eter", "circulo", "grade"]],
  ];
  const fundos = {
    nevoa: {
      nome: "Carmesim",
      base: "#0d0508",
      img: "radial-gradient(ellipse at 20% 15%, rgba(190,30,60,.38), transparent 55%), radial-gradient(ellipse at 85% 85%, rgba(120,15,40,.45), transparent 60%), radial-gradient(ellipse at 55% 50%, rgba(60,10,25,.5), transparent 70%)",
    },
    sangue: {
      nome: "Vermelho",
      base: "#120406",
      img: "linear-gradient(180deg, rgba(110,10,20,.55) 0%, rgba(40,4,8,.2) 45%, rgba(90,8,16,.5) 100%), radial-gradient(circle at 50% 0%, rgba(200,30,40,.3), transparent 60%)",
    },
    meianoite: {
      nome: "Azul",
      base: "#070707",
      img: "radial-gradient(ellipse at 80% 10%, rgba(50,90,200,.35), transparent 55%), radial-gradient(ellipse at 10% 90%, rgba(20,40,110,.45), transparent 60%)",
    },
    floresta: arte("Transmissão (Arte)", "#060606", 0.25, "fundos/floresta-mini-AVSGZ6J3.webp",
      "fundos/fundo-08.webp", "fundos/fundo-07.webp"),
    eter: {
      nome: "Roxo",
      base: "#080808",
      img: "radial-gradient(ellipse at 70% 20%, rgba(140,60,220,.4), transparent 55%), radial-gradient(ellipse at 15% 85%, rgba(80,30,150,.45), transparent 60%)",
    },
    cinzas: arte("Assombração (Arte)", "#060606", 0.25, "nex/imagens/mini-cinzas.webp",
      "fundos/fundo-02.webp", "fundos/fundo-01.webp"),
    ouro: {
      nome: "Dourado",
      base: "#0d0804",
      img: "radial-gradient(ellipse at 25% 15%, rgba(210,150,40,.34), transparent 55%), radial-gradient(ellipse at 85% 85%, rgba(150,80,15,.42), transparent 60%)",
    },
    aurora: {
      nome: "Aurora Paranormal",
      base: "#070707",
      img: "radial-gradient(ellipse at 10% 20%, rgba(0,200,170,.26), transparent 50%), radial-gradient(ellipse at 90% 30%, rgba(150,60,220,.32), transparent 50%), radial-gradient(ellipse at 50% 100%, rgba(220,40,100,.3), transparent 55%)",
    },
    circulo: {
      nome: "Círculo Ritual",
      base: "#080808",
      img: () =>
        urlSvg(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><g fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="2"><circle cx="400" cy="400" r="330"/><circle cx="400" cy="400" r="300"/><circle cx="400" cy="400" r="190"/><polygon points="400,70 662,592 138,592 400,70" transform="rotate(180 400 400)"/><polygon points="400,70 662,592 138,592"/><circle cx="400" cy="400" r="40"/></g></svg>',
        ) + ", radial-gradient(circle at 50% 50%, rgba(160,30,60,.3), transparent 65%)",
    },
    grade: {
      nome: "Grade Arcana",
      base: "#060606",
      img: "repeating-linear-gradient(0deg, rgba(255,255,255,.045) 0 1px, transparent 1px 38px), repeating-linear-gradient(90deg, rgba(255,255,255,.045) 0 1px, transparent 1px 38px), radial-gradient(circle at 50% 40%, rgba(90,60,200,.3), transparent 65%)",
    },
    intencao: arte("Intenção (Arte)", "#060606", 0.25, "fundos/intencao-mini-2PCZJP3D.webp",
      "fundos/fundo-10.webp", "fundos/fundo-09.webp"),
    contemplacao: arte("Contemplação (Arte)", "#060606", 0.25, "nex/imagens/mini-contemplacao.webp",
      "fundos/fundo-04.webp", "fundos/fundo-03.webp"),
    el_energia: arte("Energia (Arte)", "#0d0d0d", 0.3, "fundos/el_energia-mini-26ALGJHD.webp",
      "nex/imagens/energia.webp", "fundos/fundo-05.webp"),
    el_morte: arte("Morte (Arte)", "#0b0b0b", 0.3, "fundos/el_morte-mini-YRO6XERJ.webp",
      "nex/imagens/morte.webp", "fundos/fundo-06.webp"),
    el_sangue: arte("Sangue (Arte)", "#12030a", 0.3, "fundos/el_sangue-mini-3I5NKKYA.webp",
      "nex/imagens/sangue.webp", "nex/imagens/sangue-paisagem.webp"),
    el_conhecimento: arte("Conhecimento (Arte)", "#120c05", 0.3, "fundos/el_conhecimento-mini-UMV4EC5Q.webp",
      "nex/imagens/conhecimento.webp", "nex/imagens/conhecimento-paisagem.webp"),
  };

  function botaoFundo(chave) {
    const fundo = fundos[chave];
    if (!fundo) return "";
    const ativo = estado.fichaAtual().bgStyle === chave;
    const miniatura = fundo.mini ?? (typeof fundo.img === "function" ? fundo.img() : fundo.img);
    const titulo = fundo.nome.replace(/ \(.*\)$/, "");
    return `<button type="button" class="bg-sw ${ativo ? "on" : ""}" data-a="bgpreset" data-i="${chave}" title="${fundo.nome}" style="background-color:${fundo.base};background-image:${util.escapar(miniatura)}"><span>${titulo}</span></button>`;
  }

  function aplicarImagem(raiz, fundo) {
    const imagem = fundo.imgL && !nexRetrato() && innerWidth > innerHeight ? fundo.imgL : fundo.img;
    const valor = typeof imagem === "function" ? imagem() : imagem;
    if (raiz.style.getPropertyValue("--custom-bg") !== valor) raiz.style.setProperty("--custom-bg", valor);
  }

  function ajustarOrientacao() {
    const fundo = fundos[estado.fichaAtual().bgStyle];
    if (fundo?.imgL) aplicarImagem(document.documentElement, fundo);
  }

  function aplicarFundo(raiz) {
    const { bgStyle, bgImg, bgDim } = estado.fichaAtual();
    const estilo = raiz.style;
    const preset = Object.hasOwn(fundos, bgStyle) ? fundos[bgStyle] : null;
    const abismo = bgStyle === "abismo";
    estilo.setProperty("--bg-fit", bgStyle === "circulo" ? "contain" : "cover");
    if (preset || abismo || bgStyle === "solido") {
      if (preset || abismo) estilo.setProperty("--bg", abismo ? "#050505" : preset.base);
      estilo.setProperty("--glow-1", abismo ? "rgba(255,255,255,0.03)" : "transparent");
      estilo.setProperty("--glow-2", "transparent");
      estilo.setProperty("--glow-3", "transparent");
    }
    if (preset) {
      aplicarImagem(raiz, preset);
      estilo.setProperty("--bg-dim", String(preset.dim || 0));
    } else if (bgStyle === "imagem" && String(bgImg).startsWith("data:image/")) {
      const opacidade = Number.isFinite(bgDim) ? Math.min(85, Math.max(0, bgDim)) : 35;
      estilo.setProperty("--custom-bg", `url('${bgImg}')`);
      estilo.setProperty("--bg-dim", String(opacidade / 100));
    } else {
      estilo.setProperty("--custom-bg", "none");
      estilo.setProperty("--bg-dim", "0");
    }
  }

  return { gruposFundos, botaoFundo, aplicarFundo, ajustarOrientacao };
}
