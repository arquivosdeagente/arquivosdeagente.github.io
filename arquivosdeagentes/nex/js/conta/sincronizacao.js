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

  async function lerArquivoConta(consultar, conta) {
    let salvo;
    try {
      salvo = JSON.parse((armazenamento ?? sessionStorage).getItem(chaveConfirmacao));
    } catch {}
    if (salvo?.owner === conta && Number.isInteger(salvo.version) && salvo.version > 0 &&
        Array.isArray(salvo.document?.slots) && salvo.document.slots.length) {
      try {
        const resposta = await consultar("cached_read", { known_version: salvo.version, owner_id: conta });
        if (!resposta.unchanged) return resposta;
        if (resposta.version === salvo.version) return salvo;
      } catch (erro) {
        if (erro?.code !== "PGRST202") throw erro;
      }
    }
    return consultar("read");
  }

  return { enviarArquivoConta, guardarConfirmacao, lerArquivoConta };
}
