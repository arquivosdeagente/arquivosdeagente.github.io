function criarGuia({ botao, icone }) {
  const partes = [
      [
        "Antes da missão",
        "Início",
        "O mestre descreve uma cena. Você diz o que seu personagem tenta fazer. Quando houver dúvida sobre o resultado, o mestre pode pedir um teste.",
        "Pergunte ao mestre qual é o NEX inicial, a patente e quais regras a mesa usa. Na primeira ficha, <b>Criar personagem</b> permite escolher entre criação guiada e livre. Depois, o botão abre uma ficha em branco.",
        "Vamos criar Helena, uma investigadora que procura o irmão desaparecido. A mesa começa com NEX 5% e patente Recruta.",
      ],
      [
        "Quem é seu agente?",
        "Agente",
        "Em <b>Jogador</b>, escreva seu nome ou apelido. Em <b>Personagem</b>, coloque o nome do agente. Pense em uma motivação e em algo que ele teme.",
        "A <b>Origem</b> representa sua vida antes do paranormal. Escolha uma e confira as perícias e o poder que ela concede. Você vai usá-los nas próximas etapas.",
        "Helena escolhe Investigador. Sua origem concede Investigação, Percepção e o poder Faro para Pistas.",
      ],
      [
        "Classe, NEX e trilha",
        "Agente",
        "NEX é o nível de exposição paranormal. A ficha começa em <b>Sem classe</b>, com <b>0%</b>. Se a aventura começa em 0%, confirme com o mestre se deve usar Mundano.",
        "Para jogar como agente, escolha <b>Combatente</b> para lutar, <b>Especialista</b> para resolver problemas ou <b>Ocultista</b> para usar rituais. Depois ajuste o NEX. Nessas classes, escolha uma <b>Trilha</b> a partir de 10%.",
        "Helena escolhe Especialista. O NEX passa para 5%. Por enquanto, ela fica sem trilha.",
      ],
      [
        "Distribua os atributos",
        "Agente",
        "Toque nos números para editar. <b>AGI</b> mede agilidade e precisão, <b>FOR</b> mede força, <b>INT</b> ajuda a investigar, <b>PRE</b> representa presença e <b>VIG</b> mede resistência física.",
        "Na criação padrão de um agente de NEX 5%, comece com 1 em cada atributo e distribua mais 4 pontos. O limite inicial é 3. Você pode reduzir um atributo a 0 para ganhar mais 1 ponto.",
        "Helena investe 2 pontos em INT, 1 em AGI e 1 em PRE. Fica com INT 3, AGI 2, PRE 2, FOR 1 e VIG 1.",
      ],
      [
        "Escolha as perícias",
        "Perícias",
        "Abra <b>Todas as perícias</b>. Confira os treinos da origem e da classe. Toque na estrela da linha para mudar o grau. Treinado soma 5, Veterano soma 10 e Expert soma 15. Respeite os graus liberados pelo seu NEX.",
        "Na criação padrão, Especialista escolhe 7 + INT perícias. Combatente escolhe Luta ou Pontaria, Fortitude ou Reflexos e mais 1 + INT. Ocultista recebe Ocultismo e Vontade e escolhe mais 3 + INT.",
        "Além das duas perícias da origem, Helena escolhe 10 pela classe. Ela inclui Tecnologia e Medicina. Confira o total antes de preencher bônus extras.",
      ],
      [
        "Confira seus recursos",
        "Agente",
        "<b>Vida (PV)</b> indica quanto dano você suporta. <b>Sanidade (SAN)</b> acompanha o desgaste mental. <b>Esforço (PE)</b> é gasto em habilidades e rituais.",
        "Confira os máximos depois de definir classe, NEX e atributos. Com o cálculo automático ativo, a ficha recalcula esses valores. Durante a sessão, use os controles das barras para ajustar o valor atual.",
        "Se Helena tem 5 PE e gasta 1 PE para procurar pistas, deve ficar com 4. Confira a barra antes de descontar o custo manualmente.",
      ],
      [
        "Equipe seu agente",
        "Combate",
        "No celular, abra <b>Rituais &amp; Ações</b> e depois <b>Combate</b>. Ajuste a patente ao lado de Carga. Se ainda não entrou na Ordem, selecione <b>Nenhum</b>. Só a carga conta. As demais patentes limitam os itens por categoria.",
        "Em <b>Armas</b> e <b>Inventário</b>, toque em <b>Catálogo</b>. A seta mostra os detalhes. Toque no nome para adicionar. Confira a proficiência, a munição, os espaços ocupados, a Defesa e os limites de categoria.",
        "Helena leva uma lanterna tática e uma faca. Antes de sair, ela confere se a carga cabe na mochila e se sabe usar a arma.",
      ],
      [
        "Poderes e rituais",
        "Habilidades e Rituais",
        "Em <b>Habilidades</b>, confira os poderes de origem, classe e trilha. Abra <b>Catálogo</b> para ver os requisitos. Só adicione poderes quando uma regra permitir a escolha.",
        "Se você conhece rituais, abra <b>Rituais → Grimório</b>. Filtre por círculo ou elemento e toque no nome para adicionar. Confira o custo em PE, a execução, o alcance e os componentes necessários.",
        "Helena confere Faro para Pistas. Como não aprendeu nenhum ritual, deixa o Grimório de lado.",
      ],
      [
        "Faça seu primeiro teste",
        "Perícias",
        "Quando o mestre pedir um teste, toque nos dados abaixo do nome da perícia. Role um d20 por ponto do atributo e use o maior resultado. Com atributo 0, role dois d20 e use o menor.",
        "Some o bônus da perícia ao dado escolhido. Se o total alcançar a dificuldade (DT), você consegue. A ficha já inclui o bônus na rolagem.",
        "Para investigar uma porta, Helena rola 3d20 com INT 3. Saem 4, 12 e 8. Com Investigação treinada, o total é 12 + 5 = 17. Ela supera a DT 15 e encontra uma marca na fechadura.",
      ],
      [
        "Revise e guarde a ficha",
        "Anotações",
        "Em <b>Anotações → Adicionar</b>, dê um título à nota, escreva e toque em <b>Salvar</b>. Registre pistas, contatos e objetivos. Use <b>Fixar</b> para destacar a pista mais importante.",
        "Revise origem, classe, NEX, atributos, treinos, recursos e carga. A ficha fica em <b>Minhas Fichas</b>. Como visitante, você salva no navegador e pode ter um backup privado por código na nuvem. Guarde uma cópia antes de limpar os dados do site.",
        "Helena fixa a nota “Quem tem a chave?” e combina com o grupo como seguir a pista. Agora crie seu próprio agente.",
      ],
    ],
    chaveParte = "nex.guia.parte";
  let parteAtual = 0;
  try {
    const salva = Number(sessionStorage.getItem(chaveParte));
    if (Number.isInteger(salva) && partes[salva]) parteAtual = salva;
  } catch {}

  function mostrarIndice() {
    const atalhos = partes.map(([titulo], indice) => {
      const numero = String(indice + 1).padStart(2, "0");
      const rotulo = indice === 0 && parteAtual ? "Recomeçar" : titulo;
      return botao("guia:" + indice, `<b>${numero}</b>${rotulo}` + icone("arrow"));
    });
    return `<div class="guia indice">${atalhos.join("")}</div>`;
  }

  function mostrarGuia(destino) {
    if (destino === "indice") return mostrarIndice();
    const solicitada = Number(destino);
    const indice = Number.isInteger(solicitada) && partes[solicitada] ? solicitada : parteAtual;
    const passo = indice === parteAtual ? "" : indice < parteAtual ? "voltar" : "avancar";
    if (indice !== parteAtual) {
      parteAtual = indice;
      try { sessionStorage.setItem(chaveParte, String(indice)); } catch {}
    }
    const [titulo, etapa, instrucao, dica, exemplo] = partes[indice];
    const progresso = partes.map((_, posicao) => posicao <= indice ? "<i class=feito></i>" : "<i></i>").join("");
    const proxima = indice === partes.length - 1
      ? botao("new", "Criar personagem", "primary")
      : botao("guia:" + (indice + 1), "Próxima" + icone("arrow"), "primary");
    return `<div class="guia"${passo ? ` data-passo="${passo}"` : ""}>
    <div class="guia-topo"><strong>Parte ${indice + 1} de ${partes.length}</strong>${botao("guia:indice", icone("menu") + "Índice")}</div>
    <div class="guia-progresso" aria-hidden="true">${progresso}</div>
    <small>${etapa}</small><h3>${titulo}</h3>
    <p>${instrucao}</p><p>${dica}</p>
    <aside><strong>Na prática</strong>${exemplo}</aside>
    <div class="guia-nav">${indice ? botao("guia:" + (indice - 1), "Anterior") : ""}
    ${proxima}</div>
  </div>`;
  }
  return { mostrarGuia };
}
