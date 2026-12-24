import test from "node:test";
import assert from "node:assert/strict";
import { itensPerfil, notaArea, notaGeral, ehRede, prioridades } from "../lib/analise";
import { barrado, itensSite, validarUrl, type Coleta } from "../lib/site";
import { codificar, decodificar, itensDoCliente, montarDados } from "../lib/link";
import { SITE, SUGESTAO } from "../lib/textos";
import { converterPerfil, CONCORRENTES_DEMO, lerLinkMaps, PERFIL_DEMO } from "../lib/lugar";

const col = (html: string, robots: string | null = null): Coleta => ({ inicial: { url: "https://x.com.br/", html, ms: 300 }, extras: [], robots, sitemap: true });
const st = (l: { id: string; status: string }[], id: string) => l.find((i) => i.id === id)?.status;

test("robots.txt", () => {
  assert.equal(barrado("User-agent: *\nDisallow: /", "GPTBot"), true);
  assert.equal(barrado("User-agent: *\nDisallow: /admin", "GPTBot"), false);
  assert.equal(barrado("User-agent: GPTBot\nUser-agent: ClaudeBot\nDisallow: /\n\nUser-agent: *\nDisallow:", "ClaudeBot"), true);
  assert.equal(barrado("User-agent: GPTBot\nDisallow: /\nUser-agent: *\nAllow: /", "Googlebot"), false);
});
test("site bom", () => {
  const t = "Clínica de estética em Barra Velha com depoimentos, 10 anos de mercado, garantia e equipe. Perguntas frequentes. ".repeat(30);
  const l = itensSite(col(`<html><head><title>Clínica de estética em Barra Velha | X</title><meta name="viewport" content="width=device-width"><meta name="description" content="${"a".repeat(130)}"><script type="application/ld+json">{"@graph":[{"@type":"BeautySalon"}]}</script></head><body><meta property="og:image" content="x"><script>gtag('x')</script><h1>Oi</h1><h2>a</h2><h2>b</h2><h2>c</h2><h2>d</h2><p>Quem somos. Segunda a sexta. Política de privacidade</p><img src="a" alt="b"><p>${t}</p><a href="https://wa.me/5547900000000">zap</a><p>(47) 90000-0000 Rua Exemplo, 100</p><a href="https://instagram.com/x">i</a></body></html>`), PERFIL_DEMO);
  assert.deepEqual(l.filter((i) => i.status !== "ok").map((i) => i.id), []);
  assert.equal(notaArea(l, "site"), 100);
});
test("site vazio (JavaScript) não acusa o que não viu", () => {
  const l = itensSite(col('<html><head><title>X</title></head><body><div id="root"></div></body></html>'), PERFIL_DEMO);
  assert.equal(st(l, "sem-js"), "ruim"); assert.equal(st(l, "contato"), "conferir"); assert.equal(st(l, "dados-iguais"), "conferir");
});
test("perfil sem site: site e IA ficam sem nota", () => {
  const l = itensPerfil(PERFIL_DEMO, CONCORRENTES_DEMO);
  assert.equal(notaArea(l, "site"), null); assert.equal(notaGeral(l), notaArea(l, "perfil"));
  assert.equal(st(l, "qtd-avaliacoes"), "ruim"); assert.equal(st(l, "descricao"), "conferir");
  assert.ok(prioridades(l).every((i) => i.status !== "conferir"));
});
test("redes e links", () => {
  assert.equal(ehRede("https://www.instagram.com/x"), true); assert.equal(ehRede("https://padaria.com.br"), false); assert.equal(ehRede("https://naoinstagram.com"), false);
  assert.deepEqual(lerLinkMaps("https://www.google.com/maps/place/Padaria+S%C3%A3o+Jos%C3%A9/@-26.6,-48.6,17z/data=!3d-26.63!4d-48.68"), { texto: "Padaria São José", lat: -26.63, lng: -48.68 });
});
test("converte resposta do Google", () => {
  const p = converterPerfil({ id: "a", displayName: { text: "A" }, addressComponents: [{ longText: "Barra Velha", types: ["administrative_area_level_2"] }], reviews: [{ publishTime: "2026-01-01T00:00:00Z" }, { publishTime: "2026-12-01T00:00:00Z" }] });
  assert.equal(p.cidade, "Barra Velha"); assert.equal(p.ultimaAvaliacao, "2026-12-01T00:00:00Z");
});
test("não busca endereço interno", async () => {
  for (const u of ["http://127.0.0.1/", "http://169.254.169.254/", "http://[::1]/", "http://10.0.0.1/", "file:///etc/passwd", "http://[::ffff:7f00:1]/"]) await assert.rejects(validarUrl(new URL(u)), u);
});

test("todo item tem sugestão, e o link do cliente vai e volta igual", async () => {
  const l = [...itensPerfil({ ...PERFIL_DEMO, aberto: false }, CONCORRENTES_DEMO), ...itensSite(col("<html><body>" + "texto ".repeat(80) + "</body></html>"), PERFIL_DEMO)].map((i) => (i.manual ? { ...i, status: "ruim" as const } : i));
  for (const id of [...l.map((i) => i.id), ...Object.keys(SITE)]) assert.ok(SUGESTAO[id], id);
  const d = montarDados({ demo: true, perfil: PERFIL_DEMO, siteAnalisado: "x", avisoSite: null, itens: l, concorrentes: CONCORRENTES_DEMO, consulta: "x" }, l, { nome: "Braza Labz", contato: "" });
  const cod = await codificar(d), volta = itensDoCliente(await decodificar(cod));
  console.log("tamanho do link", cod.length);
  assert.equal(notaGeral(volta), notaGeral(l));
  assert.deepEqual(prioridades(volta).map((i) => i.cliente.titulo).sort(), prioridades(l).map((i) => i.cliente.titulo).sort());
  await assert.rejects(decodificar("abc"));
});
