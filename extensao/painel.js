const SISTEMA = "https://radar-gmn.vercel.app";
const tela = document.getElementById("t");
const el = (t, txt, p = {}) => Object.assign(document.createElement(t), { textContent: txt ?? "" }, p);
const mostrar = (...n) => tela.replaceChildren(...n);
const num = (n) => (n === null ? "sem nota" : n.toFixed(1).replace(".", ","));

async function codificar(o) {
  const z = new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const b = new Uint8Array(await new Response(z).arrayBuffer());
  return btoa(Array.from(b, (x) => String.fromCharCode(x)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function listar(r, aba) {
  const ul = el("ul");
  for (const [i, x] of r.lista.entries()) {
    const b = el("button", null, { type: "button" });
    b.append(el("b", `${i + 1}. ${x.nome}`), el("small", `Nota ${num(x.nota)}, ${x.avaliacoes} avaliações, ${x.site ? "com site" : "sem site"}`));
    b.onclick = async () => { await chrome.storage.session.set({ busca: { termo: r.termo, lista: r.lista } }); await chrome.tabs.update(aba.id, { url: x.url }); mostrar(el("p", "Abrindo o perfil. Quando ele carregar, clique de novo no ícone da extensão.")); };
    const li = el("li"); li.append(b); ul.append(li);
  }
  const todas = el("button", `Guardar ${r.lista.length} em Captação`, { type: "button", className: "leve" });
  todas.onclick = async () => { todas.disabled = true; chrome.tabs.create({ url: `${SISTEMA}/captacao#l=${await codificar({ v: 1, nicho: r.termo ?? "", lista: r.lista.map((x) => ({ ...x, url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.nome)}&query_place_id=${x.id}` })) })}` }); };
  mostrar(el("h1", r.termo ? `Busca: ${r.termo}` : "Empresas na lista"), el("p", "Escolha uma para analisar. Role a lista do Maps para carregar mais."), todas, ul);
}
async function empresa(r) {
  const p = r.perfil, dl = el("dl");
  const linha = (a, b) => dl.append(el("dt", a), el("dd", b));
  linha("Categoria", p.categoria || "não apareceu"); linha("Nota", `${num(p.nota)}, ${p.avaliacoes} avaliações`); linha("Site", p.site ? new URL(p.site).hostname : "não tem"); linha("Telefone", p.telefone || "não tem");
  const b = el("button", "Abrir análise completa", { type: "button" });
  b.onclick = async () => {
    b.disabled = true;
    // se a empresa veio de uma busca, manda a lista para mostrar a posição e os concorrentes
    let termo = r.lista.length ? r.termo : null, lista = r.lista;
    if (!lista.some((x) => x.id === p.id)) { const s = (await chrome.storage.session.get("busca")).busca; if (s?.lista.some((x) => x.id === p.id)) ({ termo, lista } = s); else lista = []; }
    const conc = lista.length ? lista.slice(0, 20).map(({ id, nome, nota, avaliacoes }) => ({ id, nome, nota, avaliacoes })) : r.parecidos;
    chrome.tabs.create({ url: `${SISTEMA}/#x=${await codificar({ v: 1, perfil: p, concorrentes: conc, consulta: lista.length ? termo : null })}` });
  };
  const n = [el("h1", p.nome), dl];
  if (!r.visao) n.push(el("p", "Volte para a aba Visão geral do perfil e clique de novo no ícone, para a leitura sair completa.", { className: "aviso" }));
  mostrar(...n, b);
  b.focus();
}
(async () => {
  const [aba] = await chrome.tabs.query({ active: true, currentWindow: true });
  let u; try { u = new URL(aba.url); } catch { u = null; }
  const google = u && /(^|\.)google\.com(\.br)?$/.test(u.hostname);
  if (!google || !u.pathname.startsWith("/maps")) {
    const q = google ? u.searchParams.get("q") : null;
    const b = el("button", q ? `Procurar "${q}" no Maps` : "Abrir o Google Maps", { type: "button" });
    b.onclick = () => chrome.tabs.create({ url: q ? `https://www.google.com/maps/search/${encodeURIComponent(q)}?hl=pt-BR` : "https://www.google.com/maps?hl=pt-BR" });
    return mostrar(el("p", "Abra uma empresa no Google Maps e clique de novo no ícone."), b);
  }
  try {
    const [{ result: r }] = await chrome.scripting.executeScript({ target: { tabId: aba.id }, func: lerMaps });
    if (!r.idioma) { const b = el("button", "Abrir em português", { type: "button" }); b.onclick = () => { u.searchParams.set("hl", "pt-BR"); chrome.tabs.update(aba.id, { url: u.href }); window.close(); }; return mostrar(el("p", "A leitura só funciona com o Google Maps em português."), b); }
    if (r.tipo === "empresa") return empresa(r);
    if (r.tipo === "lista") return listar(r, aba);
    mostrar(el("p", "Não achei uma empresa aberta. Pesquise no Maps, espere carregar e clique de novo no ícone."));
  } catch (e) { mostrar(el("p", "Não consegui ler esta página. Atualize o Maps e tente de novo.", { className: "aviso" })); console.error(e); }
})();
