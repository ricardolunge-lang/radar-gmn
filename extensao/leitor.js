// Lê os dados que o próprio Google Maps entrega junto com a página da empresa ou da pesquisa.
// Roda dentro da página (world: MAIN), então precisa ser uma função fechada.
function lerMaps() {
  const pega = (o, ...c) => c.reduce((x, k) => (x === null || x === undefined ? undefined : x[k]), o);
  const txt = (x, n) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, n) : "");
  const arr = (x) => (Array.isArray(x) ? x : []);
  if (/\/sorry\//.test(location.pathname)) return { bloqueado: true };
  const achados = [];
  (function andar(o, d) {
    if (d > 6) return;
    if (typeof o === "string") {
      if (o.length < 1500 || !o.startsWith(")]}'")) return;
      let j; try { j = JSON.parse(o.slice(4)); } catch { return; }
      (function dentro(x, e) { if (e > 6 || !Array.isArray(x)) return; if (typeof x[11] === "string" && typeof x[10] === "string" && x[10].startsWith("0x")) { achados.push(x); return; } x.forEach((y) => dentro(y, e + 1)); })(j, 0);
    } else if (o && typeof o === "object") for (const k in o) andar(o[k], d + 1);
  })(window.APP_INITIALIZATION_STATE, 0);
  const seg = (x) => { const n = Number(x); return n > 1e14 ? Math.round(n / 1e6) : n > 1e11 ? Math.round(n / 1e3) : n > 1e8 ? n : 0; };
  const avaliacao = (r) => { r = pega(r, 0); return { em: seg(pega(r, 1, 2)), estrelas: Number(pega(r, 2, 0, 0)) || 0, texto: txt(pega(r, 2, 15, 0, 0), 220), respondida: Boolean(pega(r, 3, 1)) }; };
  const ler = (P) => {
    // serviços: grupos com categoria e pares [nome, descrição]
    const servicos = [];
    (function f(x, d) { if (d > 9 || !Array.isArray(x)) return; if (x.length <= 3 && typeof x[0] === "string" && x[0] && typeof x[1] === "string") { servicos.push([txt(x[0], 120), txt(x[1], 300)]); return; } x.forEach((y) => f(y, d + 1)); })(P[125], 0);
    const posts = arr(pega(P, 122, 1)).map((p) => [seg(pega(p, 2, 0)), txt(pega(p, 1, 0, 0, 0), 160)]).filter((p) => p[0] || p[1]);
    const dias = arr(pega(P, 203, 0));
    return {
      id: txt(P[78], 300), nome: txt(P[11], 200), categorias: arr(P[13]).filter((c) => typeof c === "string").slice(0, 12), endereco: txt(P[39] || String(P[18] || "").replace(`${P[11]} - `, ""), 300), telefone: txt(pega(P, 178, 0, 0), 40), site: txt(pega(P, 7, 0), 1000),
      nota: Number(pega(P, 4, 7)) || null, avaliacoes: Number(pega(P, 4, 8)) || 0, lat: pega(P, 9, 2) ?? null, lng: pega(P, 9, 3) ?? null, dono: Boolean(pega(P, 57, 2)), fotos: Number(pega(P, 37, 1)) || arr(pega(P, 37, 0)).length,
      descricao: txt(pega(P, 154, 0, 0), 800), servicos: servicos.slice(0, 80), posts: posts.slice(0, 10), logo: typeof P[157] === "string", horario: dias.length > 0,
      feriado: (() => { const f = dias.map((d) => pega(d, 6)).filter(Boolean); return f.length ? !f.some((x) => /pode afetar|podem ser diferentes/i.test(txt(x[0], 200))) : null; })(),
      hist: arr(pega(P, 175, 3)).slice(0, 5).map(Number), reviews: arr(pega(P, 175, 9, 0, 0)).map(avaliacao).filter((r) => r.em), temas: arr(pega(P, 153, 0)).map((t) => [txt(pega(t, 1), 40), Number(pega(t, 3, 4)) || 0]).filter((t) => t[0] && t[1]).slice(0, 10), atributos: arr(pega(P, 100, 1)).reduce((s, g) => s + arr(pega(g, 2)).length, 0),
      fechado: /(permanentemente|temporariamente) fechado|fechado (permanentemente|temporariamente)/i.test(txt(pega(P, 88, 0), 80)) || (achados.length === 1 && /\n(Permanentemente|Temporariamente) fechado/i.test(document.querySelector("[role=main]")?.innerText ?? "")),
    };
  };
  const vistos = new Set(), lista = achados.map(ler).filter((e) => e.id && !vistos.has(e.id) && vistos.add(e.id));
  return { velha: Boolean(window.__brazaVelha), pronto: Boolean(window.APP_INITIALIZATION_STATE) && document.readyState !== "loading", url: location.href, lista };
}

// Ordena as avaliações pelas mais recentes e lê até 30. Devolve null se a página não deixar.
async function lerRecentes() {
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const ate = async (f, n = 9) => { for (let i = 0; i < n; i++) { const x = f(); if (x) return x; await espera(900); } return null; };
  const rot = (e) => `${e.getAttribute("aria-label") ?? ""} ${e.innerText ?? ""}`;
  const aba = await ate(() => [...document.querySelectorAll("[role=tab]")].find((e) => /Avaliações/.test(rot(e)))); if (!aba) return null; aba.click();
  const ordem = await ate(() => [...document.querySelectorAll("[role=main] button")].find((b) => /Classificar avaliações|Ordenar/i.test(rot(b)))); if (!ordem) return null; ordem.click();
  const novo = await ate(() => [...document.querySelectorAll("[role=menuitemradio]")].find((e) => /recentes/i.test(e.innerText)), 5); if (!novo) return null; novo.click();
  await espera(2200);
  const lista = () => [...document.querySelectorAll("div[data-review-id][aria-label]")].filter((e) => !e.parentElement.closest("div[data-review-id][aria-label]"));
  let sc = lista().at(-1); while (sc && !(sc.scrollHeight > sc.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
  for (let i = 0; i < 3 && sc && lista().length < 30; i++) { sc.scrollTop = sc.scrollHeight; await espera(1300); }
  const dias = (t) => { const m = /(\d+|um|uma) (minuto|hora|dia|semana|mês|mes|ano)\w* atrás/i.exec(t); if (!m) return null; const n = /^um/i.test(m[1]) ? 1 : Number(m[1]); return Math.round(n * { minuto: 0, hora: 0, dia: 1, semana: 7, "mês": 30, mes: 30, ano: 365 }[m[2].toLowerCase()]); };
  const r = lista().slice(0, 30).map((e) => { const [dela, dono] = e.innerText.split("Resposta do proprietário"); return { dias: dias(dela), estrelas: Number(/(\d) estrela/.exec([...e.querySelectorAll("[aria-label]")].map((x) => x.getAttribute("aria-label")).join(" "))?.[1] ?? 0), respondida: dono !== undefined }; }).filter((x) => x.dias !== null);
  return r.length ? r : null;
}
// Painel da empresa na Busca do Google: links das redes sociais. null = o painel não é desta empresa.
function lerBusca(nome) {
  if (/\/sorry\//.test(location.pathname)) return { bloqueado: true };
  const s = (x) => (x ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const t = s(document.querySelector('[data-attrid="title"]')?.innerText), n = s(nome);
  if (document.readyState === "loading") return { pronto: false };
  if (!t || !(n.includes(t) || t.includes(n))) return { pronto: document.readyState === "complete", redes: null };
  return { pronto: true, redes: [...new Set([...document.querySelectorAll('[data-attrid*="social media presence"] a[href^="http"]')].map((a) => { try { return new URL(a.href).hostname.replace(/^www\./, ""); } catch { return ""; } }).filter(Boolean))].slice(0, 8) };
}
