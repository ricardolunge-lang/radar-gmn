// Roda dentro da página do Google Maps que está aberta e lê só o que aparece na tela.
// Precisa ser uma função fechada: o Chrome a copia para a página.
function lerMaps() {
  const limpo = (s) => (s || "").replace(/[\u200e\u200f\ue000-\uf8ff]/g, "").replace(/[ \u00a0\u202f]+/g, " ").trim();
  const inteiro = (s) => Number((s || "").replace(/\D/g, "")) || 0;
  const nota = (s) => { const m = /(\d)[,.](\d)/.exec(s || ""); return m ? Number(`${m[1]}.${m[2]}`) : null; };
  // o código 0x…:0x… do link vira o mesmo Place ID usado pelo Google
  const placeId = (url) => {
    const direto = /!19s(ChIJ[\w-]+)/.exec(url); if (direto) return direto[1];
    const m = /!1s0x([0-9a-f]+):0x([0-9a-f]+)/i.exec(url); if (!m) return null;
    const le = (h) => { const p = h.padStart(16, "0"); return Array.from({ length: 8 }, (_, i) => parseInt(p.substr(14 - i * 2, 2), 16)); };
    return btoa(String.fromCharCode(0x0a, 0x12, 0x09, ...le(m[1]), 0x11, ...le(m[2]))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  const termo = () => { const m = /\/maps\/search\/([^/@?]+)/.exec(location.pathname); try { return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : null; } catch { return null; } };
  const lista = [...document.querySelectorAll('[role=feed] a[href*="/maps/place/"]')].map((a) => {
    const c = a.parentElement, r = limpo([...c.querySelectorAll("[aria-label]")].map((e) => e.getAttribute("aria-label")).find((x) => /estrela/.test(x)));
    return { id: placeId(a.href), nome: limpo(a.getAttribute("aria-label")).replace(/ · .*visitado.*$/i, ""), url: a.href, nota: nota(r), avaliacoes: inteiro(r.replace(/^.*estrelas?/, "")), site: Boolean(c.querySelector('a[aria-label^="Acessar o site"]')) };
  }).filter((x, i, l) => x.id && l.findIndex((y) => y.id === x.id) === i).slice(0, 60);

  const main = [...document.querySelectorAll("[role=main][aria-label]")].find((m) => [...m.querySelectorAll("h1")].some((h) => limpo(h.innerText) && limpo(h.innerText) === limpo(m.getAttribute("aria-label"))));
  const id = placeId(location.href);
  const idioma = (document.documentElement.lang || "pt").toLowerCase().startsWith("pt");
  if (!main || !id || !/\/maps\/place\//.test(location.pathname)) return { tipo: lista.length ? "lista" : "nada", idioma, termo: termo(), lista };

  const q = (s) => main.querySelector(s), rot = (s) => limpo(q(s)?.getAttribute("aria-label")), txt = main.innerText;
  const rotulos = [...main.querySelectorAll("[aria-label]")].map((e) => limpo(e.getAttribute("aria-label")));
  const visao = main.querySelectorAll("[role=tab]").length === 0 || main.querySelector('[role=tab][aria-selected="true"]') === main.querySelector("[role=tab]");
  const cat = limpo(q('button[jsaction*="category"]')?.innerText);
  const av = rotulos.find((x) => /^[\d.]+ (avaliaç|comentário)/.test(x)), est = rotulos.find((x) => /^\d[,.]\d estrelas?$/.test(x));
  const endereco = rot('[data-item-id="address"]').replace(/^Endereço:\s*/, ""), tel = rot('[data-item-id^="phone:tel:"]').replace(/^Telefone:\s*/, "");
  const site = q('a[data-item-id="authority"]')?.href || null;
  const horas = rotulos.filter((x) => /^(segunda|terça|quarta|quinta|sexta|sábado|domingo)/.test(x)), feriado = horas.filter((x) => /^[^,]+\([^)]+\)/.test(x));
  const reviews = [...main.querySelectorAll("div[data-review-id][aria-label]")].filter((e) => !e.parentElement.closest("div[data-review-id][aria-label]")).map((e) => e.innerText);
  const recente = (t) => { const s = t.split("Resposta do proprietário")[0]; return /(\d+|um|uma) (minutos?|horas?|dias?|semanas?) atrás/.test(s) || /\b(um mês|[23] meses) atrás/.test(s); };
  const abas = [...main.querySelectorAll("[role=tab]")].map((e) => limpo(e.innerText));
  const co = /!3d(-?[\d.]+)!4d(-?[\d.]+)/.exec(location.href);
  // "Lugares também pesquisados": nome, depois "4,4(136)"
  const l = txt.split("\n").map(limpo).filter(Boolean), ini = l.indexOf("Lugares também pesquisados"), parecidos = [];
  if (ini > 0) for (let i = ini + 1; i < l.length && parecidos.length < 8; i++) { const m = /^(\d[,.]\d)\s*\(([\d.]+)\)$/.exec(l[i]); if (m) parecidos.push({ id: `p${i}`, nome: l[i - 1], nota: nota(m[1]), avaliacoes: inteiro(m[2]) }); if (l[i] === "Resultados da web") break; }
  return {
    tipo: "empresa", idioma, visao, termo: termo(), lista,
    perfil: {
      id, nome: limpo(main.getAttribute("aria-label")), categoria: cat, endereco, telefone: tel || null, site,
      nota: est ? nota(est) : null, avaliacoes: inteiro(av), temHorario: horas.length > 0 || /\n(Aberto|Fechado|Abre|Fecha em breve)/.test(txt), aberto: !/Permanentemente fechado|Temporariamente fechado|Fechado temporariamente|Fechado permanentemente/i.test(txt),
      lat: co ? Number(co[1]) : null, lng: co ? Number(co[2]) : null,
      reivindicar: Boolean(q('[data-item-id="merchant"]')) || /\n(Reivindicar esta empresa|Reivindique esta empresa|É proprietário desta empresa)/i.test(txt),
      reviews: reviews.length, respondidas: reviews.filter((t) => t.includes("Resposta do proprietário")).length, recente: reviews.some(recente),
      feriado: feriado.length ? !feriado.some((x) => /podem ser diferentes/.test(x)) : null,
      servicos: abas.some((x) => /Serviços|Produtos|Cardápio|Menu/i.test(x)) || Boolean(q('[data-item-id="services"],[data-item-id="menu"]')) || null,
    },
    parecidos,
  };
}
