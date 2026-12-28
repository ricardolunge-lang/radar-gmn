importScripts("leitor.js");
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const MAPS = "https://www.google.com/maps", LIMITE = "O Google pediu uma verificação. Abra o Google Maps, resolva, espere alguns minutos e tente de novo.";
const rodar = async (aba, func, args = []) => (await chrome.scripting.executeScript({ target: { tabId: aba }, world: "MAIN", func, args }))[0]?.result;
const idOk = (x) => typeof x === "string" && /^[\w-]{3,300}$/.test(x);

/** Usa abas em segundo plano, que fecham sozinhas no fim ou se a pessoa sair da página. */
class Trabalho {
  constructor(porta) { this.porta = porta; this.abas = []; this.parou = false; porta.onDisconnect.addListener(() => { this.parou = true; this.fechar(); }); }
  diz(x) { if (!this.parou) this.porta.postMessage(x); }
  async aba() { const a = await chrome.tabs.create({ url: "about:blank", active: false }); this.abas.push(a.id); if (this.parou) this.fechar(); return a.id; }
  async fechar() { const l = this.abas; this.abas = []; if (l.length) await chrome.tabs.remove(l).catch(() => {}); }
  /** Abre um endereço e repete a leitura até ela ficar pronta. */
  async ler(aba, url, func, args, serve, max = 16) {
    if (this.parou) throw new Error("Cancelado.");
    await rodar(aba, () => { window.__brazaVelha = true; }).catch(() => {});
    await chrome.tabs.update(aba, { url, active: false });
    let r = null;
    for (let i = 0; i < max; i++) {
      await espera(i ? 700 : 1100); if (this.parou) throw new Error("Cancelado.");
      const t = await chrome.tabs.get(aba);
      r = await rodar(aba, func, args).catch(() => null);
      if (r?.bloqueado) throw new Error(LIMITE);
      if (r && !r.velha && r.pronto && (serve(r) || (t.status === "complete" && i > 8))) { await espera(350 + Math.random() * 450); return r; }
    }
    return r && !r.velha ? r : null;
  }
  async maps(aba, url) { return (await this.ler(aba, url, lerMaps, [], (r) => r.lista.length > 0))?.lista ?? []; }
  lista(aba, termo, ponto) { return this.maps(aba, `${MAPS}/search/${encodeURIComponent(termo)}${ponto ? `/@${ponto.lat.toFixed(6)},${ponto.lng.toFixed(6)},15z` : ""}?hl=pt-BR`); }
  async empresa(aba, id) { const l = await this.maps(aba, `${MAPS}/place/?q=place_id:${id}&hl=pt-BR`); return l.find((e) => e.id === id) ?? null; }
}
const cidadeDe = (e) => /(?:^|, | - )([^,]+?) - [A-Z]{2}(?:,|$)/.exec(e)?.[1]?.split(" - ").at(-1)?.trim() ?? "";

const FAZER = {
  async buscar(t, { termo }) { return (await t.lista(await t.aba(), String(termo).slice(0, 200))).slice(0, 40); },
  async analisar(t, { id }) {
    if (!idOk(id)) throw new Error("Empresa inválida.");
    const aba = await t.aba(); t.diz({ etapa: "Lendo o perfil completo…" });
    const e = await t.empresa(aba, id); if (!e) throw new Error("Não consegui abrir essa empresa no Google Maps. Tente de novo.");
    t.diz({ etapa: "Lendo as avaliações mais recentes…" });
    let recentes = e.avaliacoes ? await rodar(aba, lerRecentes).catch(() => null) : [];
    if (!recentes) { // o Maps às vezes só monta a lista com a aba à vista: mostra por alguns segundos e volta
      const [antes] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      await chrome.tabs.update(aba, { active: true }); recentes = await rodar(aba, lerRecentes).catch(() => null);
      if (antes) await chrome.tabs.update(antes.id, { active: true }).catch(() => {});
    }
    const cidade = cidadeDe(e.endereco); let consulta = null, concorrentes = [];
    if (e.categorias[0]) { t.diz({ etapa: "Comparando com os concorrentes…" }); consulta = `${e.categorias[0]}${cidade ? ` em ${cidade}` : ""}`; concorrentes = await t.lista(aba, consulta); }
    t.diz({ etapa: "Procurando as redes sociais…" });
    const b = await t.ler(aba, `https://www.google.com/search?hl=pt-BR&q=${encodeURIComponent(`${e.nome} ${cidade}`)}`, lerBusca, [e.nome], (r) => Array.isArray(r.redes), 8).catch((x) => { if (x.message === "Cancelado.") throw x; return null; });
    return { v: 2, empresa: e, recentes: recentes ?? null, concorrentes: concorrentes.slice(0, 20), consulta, redes: b?.redes ?? null };
  },
  /** Vários perfis em sequência, para o funil. */
  async lote(t, { ids }) {
    const l = (Array.isArray(ids) ? ids : []).filter(idOk).slice(0, 100), aba = await t.aba(); let n = 0;
    for (const id of l) { const e = await t.empresa(aba, id); t.diz({ parcial: { id, empresa: e }, etapa: `${++n} de ${l.length}` }); }
    return n;
  },
  /** Lugar da empresa na busca feita a partir de cada ponto. 0 = fora dos 20 primeiros. */
  async posicoes(t, { id, termo, pontos, detalhe }) {
    if (!idOk(id) || !Array.isArray(pontos) || pontos.length > 49) throw new Error("Pedido inválido.");
    const pos = Array(pontos.length).fill(0), vistas = Array(pontos.length).fill(0); let prox = 0, n = 0;
    await Promise.all([0, 1].map(async () => { const aba = await t.aba(); while (prox < pontos.length) { const i = prox++, l = await t.lista(aba, String(termo).slice(0, 100), pontos[i]); if (!l.length) throw new Error("O Google não mostrou resultados para essa busca."); vistas[i] = Math.min(20, l.length); pos[i] = l.slice(0, 20).findIndex((e) => e.id === id) + 1; t.diz({ etapa: `Medindo ponto ${++n} de ${pontos.length}…` }); } }));
    return detalhe ? { pos, vistas } : pos;
  },
};
chrome.runtime.onConnect.addListener((porta) => {
  if (porta.name !== "trabalho") return;
  const t = new Trabalho(porta); let comecou = false;
  porta.onMessage.addListener(async (m) => {
    if (comecou) return; comecou = true;
    try { const f = Object.hasOwn(FAZER, m.tipo) ? FAZER[m.tipo] : null; if (!f) throw new Error("Atualize a extensão."); const dado = await f(t, m); t.diz({ fim: true, dado }); }
    catch (e) { t.diz({ fim: true, erro: e?.message || "A leitura falhou. Tente de novo." }); }
    finally { await t.fechar(); }
  });
});
