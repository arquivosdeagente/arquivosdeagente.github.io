// Protocolo de sincronização. Mantenha os nomes dos campos do RPC e a chave de sessão.
function montarSincronizacaoConta(apiFicha, armazenamento) {
  const chaveConfirmacao = "nex:arquivo-confirmado:v1";
  const limiteParcial = 5_500_000;

  function iguais(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const chaves = Object.keys(a);
    return chaves.length === Object.keys(b).length &&
      chaves.every(chave => Object.hasOwn(b, chave) && iguais(a[chave], b[chave]));
  }

  function diferenca(anterior, atual) {
    const { slots: antigos, ...metaAnterior } = anterior;
    const { slots, ...meta } = atual;
    const porId = new Map(antigos.map(ficha => [ficha.id, ficha]));
    const order = slots.map(ficha => ficha.id);
    const updates = Object.create(null);

    for (const ficha of slots) {
      const original = porId.get(ficha.id) || {};
      const remove = Object.keys(original).filter(chave => !Object.hasOwn(ficha, chave));
      const set = Object.fromEntries(Object.entries(ficha).filter(([chave, valor]) => !iguais(original[chave], valor)));
      if (remove.length || Object.keys(set).length) updates[ficha.id] = { set, remove };
    }
    // A ordem também representa exclusões. Mesmo sem campos novos, o servidor precisa recebê-la.
    if (!Object.keys(updates).length && iguais(meta, metaAnterior) && iguais(order, antigos.map(ficha => ficha.id)))
      return null;
    return { meta, order, updates };
  }

  async function enviarArquivoConta(consultar, versao, anterior, atual) {
    const enviar = (payload, parcial) => consultar("live", {
      expected_version: versao, payload, parcial, resumos: apiFicha.resumosMesa?.(atual.slots) ?? {},
    });
    const enviarCompleto = () => enviar(atual, false);
    if (!versao || !anterior) return enviarCompleto();
    const mudancas = diferenca(anterior, atual);
    if (!mudancas) return { version: versao };
    const alteraTodos = mudancas.order.every(id => {
      const campos = mudancas.updates[id]?.set;
      return campos?.id === id || campos?.jogador != null;
    });
    if (alteraTodos || JSON.stringify(mudancas).length > limiteParcial) return enviarCompleto();
    try {
      return await enviar(mudancas, true);
    } catch (erro) {
      // Bancos anteriores à atualização parcial ainda aceitam o documento completo.
      if (!["PGRST202", "42883"].includes(erro?.code)) throw erro;
      return enviarCompleto();
    }
  }

  function guardarConfirmacao(owner, version, document) {
    try {
      const cache = armazenamento ?? sessionStorage;
      if (owner && version && document) cache.setItem(chaveConfirmacao, JSON.stringify({ owner, version, document }));
      else cache.removeItem(chaveConfirmacao);
    } catch {} // O armazenamento da sessão pode estar bloqueado.
  }

  function arquivoValido(documento) {
    return Array.isArray(documento?.slots) && documento.slots.length > 0 &&
      documento.slots.every(ficha => typeof ficha?.id === "string" && ficha.id.length > 0);
  }

  async function consultarVersao(consultar, conta, versao) {
    if (versao > 0) {
      try {
        const resposta = await consultar("cached_read", { known_version: versao, owner_id: conta });
        // Só reutilizar a cópia confirmada ou aceitar um arquivo completo.
        if (resposta?.unchanged === true && resposta.version === versao) return resposta;
        if (!resposta?.unchanged && Number.isInteger(resposta?.version) &&
            resposta.version >= versao && arquivoValido(resposta.document)) return resposta;
      } catch (erro) {
        if (!["PGRST202", "42883"].includes(erro?.code)) throw erro;
      }
    }
    return consultar("read");
  }

  // Não decidir pelo relógio dos dispositivos. A versão da conta arbitra a gravação.
  function copiasDivergentes(local, remoto) {
    const naConta = new Map(remoto.slots.map(f => [f.id, f]));
    const conteudo = ({ ts, ...dados }) => dados;
    return local.slots.filter(f => {
      const outra = naConta.get(f.id);
      return !outra || !iguais(conteudo(f), conteudo(outra));
    });
  }

  async function lerArquivoConta(consultar, conta) {
    let salvo;
    try {
      salvo = JSON.parse((armazenamento ?? sessionStorage).getItem(chaveConfirmacao));
    } catch {}
    const usarCache = salvo?.owner === conta && Number.isInteger(salvo.version) && salvo.version > 0 &&
      arquivoValido(salvo.document);
    const resposta = await consultarVersao(consultar, conta, usarCache ? salvo.version : 0);
    if (usarCache && resposta?.unchanged === true && resposta.version === salvo.version) return salvo;
    // Somente a versão inicial permite criar um arquivo sem documento no servidor.
    if (resposta?.version === 0 && resposta.document === null) return resposta;
    if (!Number.isInteger(resposta?.version) || resposta.version < 0 || !Array.isArray(resposta.document?.slots))
      throw Error("Não foi possível confirmar as fichas da conta.");
    return resposta;
  }

  return { enviarArquivoConta, guardarConfirmacao, lerArquivoConta, consultarVersao, copiasDivergentes, iguais };
}
