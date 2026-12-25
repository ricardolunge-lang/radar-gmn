const SISTEMA = "https://radar-gmn.vercel.app", tela = document.getElementById("t");
const el = (t, txt, p = {}) => Object.assign(document.createElement(t), { textContent: txt ?? "" }, p);
const botao = (txt, url, leve) => el("button", txt, { type: "button", className: leve ? "leve" : "", onclick: () => { chrome.tabs.create({ url }); window.close(); } });
// o código 0x…:0x… do endereço vira o mesmo código de empresa que o Google usa
function empresaDe(url) {
  const d = /!19s(ChIJ[\w-]+)/.exec(url); if (d) return d[1];
  const m = [...url.matchAll(/!1s0x([0-9a-f]+):0x([0-9a-f]+)/gi)].at(-1); if (!m) return null;
  const le = (h) => { const p = h.padStart(16, "0"); return Array.from({ length: 8 }, (_, i) => parseInt(p.substr(14 - i * 2, 2), 16)); };
  return btoa(String.fromCharCode(10, 18, 9, ...le(m[1]), 17, ...le(m[2]))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
(async () => {
  const [aba] = await chrome.tabs.query({ active: true, currentWindow: true });
  let u = null; try { u = new URL(aba.url); } catch { /* aba sem endereço */ }
  const google = u && /(^|\.)google\.com(\.br)?$/.test(u.hostname), n = [];
  const id = google && /\/maps\/place\//.test(u.pathname) ? empresaDe(aba.url) : null;
  const termo = google ? (/\/maps\/search\/([^/@?]+)/.exec(u.pathname)?.[1] ?? u.searchParams.get("q")) : null;
  let t = ""; try { t = termo ? decodeURIComponent(termo.replace(/\+/g, " ")) : ""; } catch { /* termo estranho */ }
  if (id) { const nome = aba.title?.replace(/ [–-] Google Maps$/, "") ?? "Esta empresa"; n.push(el("h1", nome), el("p", "A leitura é automática e leva cerca de meio minuto."), botao("Analisar esta empresa", `${SISTEMA}/?id=${encodeURIComponent(id)}`)); }
  else if (t) n.push(el("h1", t), el("p", "O que você quer fazer com esta pesquisa?"), botao("Captar todas as empresas", `${SISTEMA}/captacao?buscar=${encodeURIComponent(t)}`), botao("É uma empresa só: analisar", `${SISTEMA}/?busca=${encodeURIComponent(t)}`, true));
  else n.push(el("p", "Abra uma empresa ou uma pesquisa no Google Maps, ou trabalhe direto no sistema."), botao("Abrir o sistema", SISTEMA));
  tela.replaceChildren(...n); tela.querySelector("button")?.focus();
})();
