import test from "node:test";
import assert from "node:assert/strict";
import { itensPerfil, notaArea, notaGeral, ehRede, prioridades } from "../lib/analise";
import { barrado, itensSite, validarUrl, type Coleta } from "../lib/site";
import { codificar, decodificar, itensDoCliente, montarDados } from "../lib/link";
import { PASSOS } from "../lib/passos";
import { pontos } from "../lib/grade";
import { juntar, marcasSalvas, quadroValido } from "../lib/quadro";
import { contar, mesAntes, resumoMes, robo, vazia } from "../lib/cliques";
import { gerarTermos, lerPlanilha, NICHOS } from "../lib/demanda";
import { porteDe, sugerir } from "../lib/precos";
import { propostaValida, simular } from "../lib/proposta";
import { completar, fatosDaLeitura, lerEndereco, lerExterno } from "../lib/externo";
import { abordagem, chance, ganchoDe, juntarLeads, leadValido } from "../lib/leads";
import { EXTRA, SITE, SUGESTAO } from "../lib/textos";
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
  const l = itensSite(col(`<html><head><title>Clínica de estética em Barra Velha | X</title><meta name="viewport" content="width=device-width"><meta name="description" content="${"a".repeat(130)}"><script type="application/ld+json">{"@graph":[{"@type":"BeautySalon"}]}</script></head><body><meta property="og:image" content="x"><script>gtag('x')</script><h1>Oi</h1><h2>a</h2><h2>b</h2><h2>c</h2><h2>d</h2><p>Quem somos. Segunda a sexta. Política de privacidade</p><img src="a" alt="b"><p>${t}</p><a href="https://wa.me/5547900000000">zap</a><p>(47) 90000-0000 Rua Exemplo, 100</p><a href="https://instagram.com/x">i</a><a href="/botox">a</a><a href="/limpeza">b</a><a href="/laser">c</a></body></html>`), PERFIL_DEMO);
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
  const l = [...itensPerfil({ ...PERFIL_DEMO, aberto: false, semDono: true }, CONCORRENTES_DEMO), ...itensSite(col("<html><body>" + "texto ".repeat(80) + "</body></html>"), PERFIL_DEMO)].map((i) => (i.manual ? { ...i, status: "ruim" as const } : i));
  for (const id of [...l.map((i) => i.id), ...Object.keys(SITE)]) assert.ok(SUGESTAO[id] && PASSOS[id]?.length, id);
  const d = montarDados({ demo: true, perfil: PERFIL_DEMO, siteAnalisado: "x", avisoSite: null, itens: l, concorrentes: CONCORRENTES_DEMO, consulta: "x" }, l, { nome: "Braza Labz", contato: "" });
  const cod = await codificar(d), volta = itensDoCliente(await decodificar(cod));
  console.log("tamanho do link", cod.length);
  assert.equal(notaGeral(volta), notaGeral(l));
  assert.deepEqual(prioridades(volta).map((i) => i.cliente.titulo).sort(), prioridades(l).map((i) => i.cliente.titulo).sort());
  await assert.rejects(decodificar("abc"));
});

test("grade: 25 pontos, norte em cima, empresa no meio", () => {
  const p = pontos(-26.6, -48.7, 1);
  assert.equal(p.length, 25); assert.ok(Math.abs(p[12].lat + 26.6) < 1e-9 && Math.abs(p[12].lng + 48.7) < 1e-9);
  assert.ok(p[0].lat > p[24].lat && p[0].lng < p[4].lng);
  assert.ok(Math.abs((p[11].lat - p[6].lat) * 110.574 + 1) < 0.01);
});
test("quadro guarda o antes, preserva o trabalho e reconhece o que foi corrigido", async () => {
  const base = { demo: true, perfil: PERFIL_DEMO, siteAnalisado: null, avisoSite: null, itens: [], concorrentes: CONCORRENTES_DEMO, consulta: "x" }, m = { nome: "B", contato: "" };
  const g = { termo: "x", espaco: 1, pos: Array(25).fill(5), data: "2026-01-01" };
  const l1 = itensPerfil(PERFIL_DEMO, CONCORRENTES_DEMO).map((i) => (i.id === "descricao" ? { ...i, status: "ruim" as const } : i));
  const f1 = { ...montarDados(base, l1, m), data: "2026-01-01" };
  let e = juntar(undefined, "demo", null, f1, l1);
  assert.ok(e.cartoes.length > 3 && e.cartoes.every((c) => c.coluna === "fazer" && c.passos.length));
  e = { ...e, cartoes: e.cartoes.map((c) => (c.id === "descricao" ? { ...c, coluna: "feito" as const } : c.id === "nota" ? { ...c, nota: "ligar", coluna: "fazendo" as const } : c)) };
  assert.equal(marcasSalvas(e).get("descricao"), "ok");
  const p2 = { ...PERFIL_DEMO, fotos: 10, avaliacoes: 90, site: "https://x.com.br" }, l2 = itensPerfil(p2, CONCORRENTES_DEMO);
  const e2 = juntar(e, "demo", null, montarDados({ ...base, perfil: p2 }, l2, m, g), l2);
  assert.equal(e2.antes.avaliacoes, 18); assert.equal(e2.agora.avaliacoes, 90); assert.equal(e2.antes.grade, g);
  assert.equal(e2.cartoes.find((c) => c.id === "fotos")!.coluna, "feito"); assert.equal(e2.cartoes.find((c) => c.id === "nota")!.nota, "ligar"); assert.equal(e2.cartoes.length, e.cartoes.length);
  assert.ok(quadroValido({ empresas: [e2] })); assert.ok(!quadroValido({ empresas: [{}] }));
  const cod = await codificar(montarDados({ ...base, perfil: p2 }, l2, m, g, e2.antes)); console.log("tamanho do link", cod.length);
  assert.equal((await decodificar(cod)).antes!.avaliacoes, 18);
});

const T0 = Date.UTC(2026, 11, 25), seg = (d: number) => T0 / 1000 - d * 86400;
const LIDO = { v: 2, empresa: { id: "ChIJRaFT7mwr2ZQRmoVPhO-bZhA", nome: "Clínica X", categorias: ["Dentista"], endereco: "R. Marino Atanásio Pinheiro, 417 - Jardim Icaraí, Barra Velha - SC, 88390-000", telefone: "(47) 99131-3335", site: "javascript:alert(1)", nota: 4.7, avaliacoes: 218, horario: true, fechado: false, dono: true, lat: -26.63, lng: -48.69, fotos: 22, descricao: "Curta", servicos: [["Canal", ""], ["Aparelho", "x".repeat(50)]], posts: [[seg(200), "velha"], [seg(45), "nova"]], logo: true, feriado: false, hist: [13, 0, 3, 8, 194], reviews: [{ em: seg(10), estrelas: 5, respondida: false, texto: "bom" }, { em: seg(160), estrelas: 1, respondida: false, texto: "ruim" }], temas: [["preço", 4]], atributos: 9 },
  recentes: Array.from({ length: 12 }, (_, i) => ({ dias: i * 20, estrelas: 5, respondida: i === 0 })), redes: [], consulta: "Dentista em Barra Velha", concorrentes: Array.from({ length: 6 }, (_, i) => ({ id: `c${i}`, nome: `C${i}`, nota: 5, avaliacoes: 50, fotos: 60, categorias: ["Dentista", "Ortodontista"] })) };
test("extensão: nenhum item fica para conferir à mão, e o lixo é descartado", async () => {
  const e = lerExterno(LIDO, T0)!, l = completar(itensPerfil(e.perfil, e.concorrentes), e.leitura, e.perfil);
  assert.deepEqual([e.perfil.rua, e.perfil.numero, e.perfil.cidade, e.perfil.cep, e.perfil.site], ["R. Marino Atanásio Pinheiro", "417", "Barra Velha", "88390-000", null]);
  assert.deepEqual(l.filter((i) => i.status === "conferir").map((i) => i.id), ["capa"]); // logo existe: sai do relatório
  for (const [id, x] of Object.entries({ descricao: "parcial", servicos: "parcial", "servicos-texto": "parcial", postagens: "parcial", respostas: "ruim", negativas: "ruim", ritmo: "parcial", secundarias: "ruim", "categorias-conc": "parcial", "redes-perfil": "ruim", feriados: "ruim", "fotos-conc": "ruim", dono: "ok", atributos: "ok", "avaliacao-recente": "ok" })) assert.equal(st(l, id), x, id);
  assert.match(l.find((i) => i.id === "categorias-conc")!.achado, /Ortodontista/); assert.match(l.find((i) => i.id === "postagens")!.achado, /45 dias/);
  for (const id of Object.keys(EXTRA)) assert.ok(SUGESTAO[id] && PASSOS[id], id);
  assert.equal(fatosDaLeitura(e.leitura).length, 5);
  const vis = l.filter((i) => i.status !== "conferir"), d = montarDados({ demo: false, perfil: e.perfil, siteAnalisado: null, avisoSite: null, itens: vis, concorrentes: e.concorrentes, consulta: e.consulta, leitura: e.leitura }, vis, { nome: "B", contato: "" });
  const volta = itensDoCliente(await decodificar(await codificar(d))); assert.equal(notaGeral(volta), notaGeral(vis)); assert.equal(volta.length, vis.length);
  assert.match(abordagem("X", ganchoDe(vis)), /crítica de cliente sem resposta e várias avaliações/);
  assert.equal(lerExterno({ v: 2, empresa: { id: "<x>", nome: "a" } }), null); assert.equal(lerExterno({ v: 1, perfil: {} }), null); assert.equal(lerExterno(null), null);
  assert.equal(lerEndereco("Av. Paraná, 399 - Sl 7 - Centro, Barra Velha - SC, 88390-000").cidade, "Barra Velha");
});
test("captação não repete empresa e preserva o trabalho", () => {
  const n = { id: "x1", nome: "A", nicho: "n", url: "https://www.google.com/maps/x", tel: "", nota: 4, avaliacoes: 3, site: false };
  let l = juntarLeads([], [n, n], "2026-12-24"); assert.equal(l.length, 1);
  l = juntarLeads([{ ...l[0], etapa: "conversa", obs: "oi" }], [{ ...n, avaliacoes: 9, tel: "47" }], "2026-12-25");
  assert.deepEqual([l.length, l[0].etapa, l[0].obs, l[0].avaliacoes, l[0].tel], [1, "conversa", "oi", 9, "47"]);
  assert.ok(leadValido(l[0])); assert.ok(!leadValido({ ...l[0], url: "javascript:1" })); assert.ok(chance(n).pontos > chance({ ...n, site: true, avaliacoes: 200, nota: 5 }).pontos);
  assert.ok(quadroValido({ empresas: [], leads: l })); assert.ok(!quadroValido({ empresas: [], leads: [{}] }));
});
test("lê o arquivo do Planejador em português e inglês, e números colados", () => {
  assert.deepEqual(lerPlanilha('Estatísticas\n24 de dez\nPalavra-chave\tMoeda\tMédia de pesquisas mensais\tConcorrência\ndentista barra velha\tBRL\t1.900\tBaixa\nimplante\tBRL\t"100 – 1 mil"\tAlta\nnada\tBRL\t\t'), [["dentista barra velha", 1900], ["implante", 100]]);
  assert.deepEqual(lerPlanilha('Keyword,Currency,Avg. monthly searches\n"a, b",BRL,"2,400"\nc,BRL,50'), [["a, b", 2400], ["c", 50]]);
  assert.deepEqual(lerPlanilha("dentista barra velha 390\ncanal: 1,5 mil"), [["canal", 1500], ["dentista barra velha", 390]]);
  assert.ok(gerarTermos(NICHOS.Dentista, "Penha").length >= 80);
});
test("preço: dentista mais que barbearia, cidade menor mais baixo, termina em 47 ou 97", () => {
  const a = sugerir(porteDe("Dentista"), "Barra Velha", false), b = sugerir(porteDe("Barbearia"), "Barra Velha", false), c = sugerir("medio", "Balneário Barra do Sul", false);
  assert.deepEqual([a.mensal, b.mensal, c.mensal], [697, 397, 447]); assert.ok(sugerir("medio", "Penha", true).mensal > 800);
  for (const x of [a, b, c]) for (const v of Object.values(x)) assert.match(String(v), /[49]7$/);
});
test("proposta: conta da simulação e validação", () => {
  assert.deepEqual(simular({ buscas: 1000, chamam: 3, compram: 30, ticket: 200 }), { contatos: 30, clientes: 9, valor: 1800 }); assert.equal(simular({ buscas: 0, chamam: 3, compram: 30, ticket: 1 }), null); assert.ok(!propostaValida({ v: 1 }));
});
test("cliques: conta, para no teto e soma por mês e origem", () => {
  let c = { ...vazia(), links: [{ cod: "abcdefg", empresa: "A", origem: "Site", tel: "55", msg: "", criado: "" }] };
  c = contar(contar(c, "abcdefg", "2026-12-24")!, "abcdefg", "2026-12-24")!; assert.deepEqual(resumoMes(c, "A", "2026-12"), { total: 2, porDia: { "2026-12-24": 2 }, porOrigem: { Site: 2 } });
  assert.equal(contar(c, "xxxxxxx", "2026-12-24"), null); assert.equal(contar({ ...c, mes: { "2026-12": 600 } }, "abcdefg", "2026-12-24"), null); assert.ok(robo("WhatsApp/2.2") && !robo("Mozilla/5.0 (iPhone)")); assert.equal(mesAntes("2027-01"), "2026-12");
});
