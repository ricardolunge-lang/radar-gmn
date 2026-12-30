import { assinaturaValida } from "../lib/avisos";
import { fazerFicha, INICIAL, mensagem, novoAlvo, paraLead, restantes, trabalhar, trocarAlvos, type Robo } from "../lib/robo";
import { doRamo, outrasBuscas, termoDoCliente } from "../lib/termos";
import type { ResumoSite } from "../lib/site";
import { lerAvaliacoes, lerLugares, paraAchado } from "../lib/serper";
import { varrerExtensao } from "../lib/prospectar";
import { contatoDe, montarPrevia, previaValida, ramoDe } from "../lib/previa";
import test from "node:test";
import assert from "node:assert/strict";
import { itensPerfil, notaArea, notaGeral, ehRede, prioridades } from "../lib/analise";
import { barrado, ErroSite, itensSite, lerSite, validarUrl, type Coleta } from "../lib/site";
import { codificar, decodificar, itensDoCliente, montarDados } from "../lib/link";
import { PASSOS } from "../lib/passos";
import { recorte } from "../lib/mapa";
import { aproveitar, explicarGrade, gradeValida, pontos, poucoDisputada, regioes, resumoGrade, termoDeBusca, type Grade } from "../lib/grade";
import { juntar, marcasSalvas, quadroValido } from "../lib/quadro";
import { contar, mesAntes, resumoMes, robo, vazia } from "../lib/cliques";
import { gerarTermos, lerPlanilha, NICHOS } from "../lib/demanda";
import { porteDe, sugerir } from "../lib/precos";
import { propostaValida, simular } from "../lib/proposta";
import { completar, fatosDaLeitura, lerEndereco, lerExterno } from "../lib/externo";
import { abordagem, chance, ganchoDe, juntarLeads, leadValido } from "../lib/leads";
import { EXTRA, SITE, SUGESTAO } from "../lib/textos";
import { bairros, buscaNoBairro, cidadePrincipal, daBusca, daCidade, ehNicho, escolher, montarBusca, fraquezas, quadrantes, soCidade, type Achado } from "../lib/prospectar";
import { varrer, converterPerfil, CONCORRENTES_DEMO, lerLinkMaps, PERFIL_DEMO } from "../lib/lugar";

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
test("mapa: frase simples, água fora da conta e pontos dentro do quadro", () => {
  const pos = Array(25).fill(15); pos[9] = pos[14] = pos[19] = 2; const g = { termo: "barbearia", espaco: 1, pos, data: "2026-12-25", lat: -26.63, lng: -48.69, agua: [9, 14] };
  assert.ok(gradeValida(g)); assert.ok(!gradeValida({ ...g, agua: [99] })); assert.ok(!gradeValida({ ...g, lat: "x" }));
  assert.deepEqual([resumoGrade(g).top3, resumoGrade(g).total], [1, 23]);
  assert.equal(explicarGrade(g), 'Quem pesquisa "barbearia" ao lado da empresa a encontra em 15º lugar, com 14 concorrentes na frente. Ela fica entre os 3 primeiros em 1 dos 23 pontos medidos.');
  for (const km of [0.5, 1, 2, 3]) { const m = recorte(g.lat, g.lng, km, pontos(g.lat, g.lng, km)); assert.ok(m.tiles.length <= 36); assert.ok(Math.abs(m.pts[12].x - 50) < 0.01); assert.ok(m.pts.every((p) => p.x > 5 && p.x < 95 && p.y > 5 && p.y < 95)); }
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

const ach = (id: string, p: Partial<Achado> = {}): Achado => ({ id, nome: id, endereco: "", cidade: "Barra Velha", url: "https://maps.google.com/?cid=1", tel: "(47) 90000-0000", link: "https://x.com.br", nota: 4.9, avaliacoes: 100, fotos: 10, horario: true, lat: -26.6, lng: -48.6, ...p });
test("prospecção: as duas buscas separam quem não tem site de quem tem perfil fraco", () => {
  const l = [ach("bom"), ach("sem", { link: "", avaliacoes: 80 }), ach("insta", { link: "https://www.instagram.com/x", avaliacoes: 200 }), ach("fraco", { avaliacoes: 2, horario: false }), ach("fora", { cidade: "Joinville", link: "" }), ach("mudo", { link: "", tel: "", avaliacoes: 900 }), ach("sem", { link: "", avaliacoes: 80 })];
  assert.deepEqual(escolher(l, "site", "Barra Velha - SC", new Set()).lista.map((x) => x.id), ["insta", "sem", "mudo"]);
  assert.deepEqual(escolher(l, "gmn", "Barra Velha", new Set()).lista.map((x) => x.id), ["fraco", "mudo"]);
  assert.deepEqual(escolher(l, "site", "Barra Velha", new Set(["insta"])).lista.map((x) => x.id), ["sem", "mudo"]);
  assert.equal(escolher(Array.from({ length: 50 }, (_, i) => ach(`e${i}`, { link: "" })), "site", "Barra Velha", new Set()).lista.length, 20);
  const { endereco: _, ...n } = escolher(l, "gmn", "Barra Velha", new Set()).lista[0], [g] = juntarLeads([], [n], "2026-12-25");
  assert.ok(leadValido(g)); assert.ok(g.falhas!.length > 1); assert.match(abordagem(g.nome, g.gancho), /concorrentes têm mais avaliações e falta o horário/);
});
test("prospecção: cidade com estado, bairro e perfil completo", () => {
  for (const c of ["São Paulo, SP", "São Paulo - SP", "São Paulo/SP", "são paulo", "São Paulo SP"]) assert.equal(soCidade(c), "sao paulo");
  assert.equal(daCidade([ach("a", { cidade: "São Paulo" })], "Moema").length, 1);
  assert.deepEqual(fraquezas(ach("a"), 100), []);
  assert.equal(quadrantes([ach("a"), ach("b", { lat: -26.7, lng: -48.7 })]).length, 4);
});
test("prospecção: segue as páginas do Google e só amplia por região quando faltam clientes", async () => {
  const antes = globalThis.fetch; let n = 0; const corpos: any[] = [];
  globalThis.fetch = (async (_u: unknown, o: RequestInit) => { corpos.push(JSON.parse(String(o.body))); const k = n++; return Response.json({ places: Array.from({ length: 20 }, (_, i) => ({ id: `p${k}-${i}`, location: { latitude: -26 - i / 100, longitude: -48 - k / 100 } })), nextPageToken: k < 2 ? `t${k}` : undefined }); }) as typeof fetch;
  try {
    assert.equal((await varrer("dentista", "Barra Velha", "k", () => false)).length, 60); assert.equal(n, 3); assert.equal(corpos[1].pageToken, "t0");
    n = 0; corpos.length = 0; assert.equal((await varrer("dentista", "Barra Velha", "k", () => true)).length, 140); assert.equal(n, 7); assert.ok(corpos[6].locationRestriction.rectangle.low);
  } finally { globalThis.fetch = antes; }
});

test("busca pela extensão: segue pelos bairros, tira fechadas e vizinhas, para em 20", async () => {
  const e = (i: number, b: string, x = {}) => ({ id: `ChIJ${i}`, nome: `D${i}`, categorias: ["Dentista"], endereco: `R. Tal, ${i} - Sala 02 - ${b}, Barra Velha - SC, 88390-000`, telefone: "(47) 99999-0000", site: i % 2 ? "https://d.com.br" : "", nota: 5, avaliacoes: 10 + i, fotos: 9, dono: true, lat: -26.6, lng: -48.7, horario: true, fechado: false, ...x });
  const termos: string[] = [], r = await varrerExtensao("dentista", "barra velha", "site", new Set(["ChIJ2"]), async (t) => { termos.push(t); const k = (termos.length - 1) * 20; return Array.from({ length: 20 }, (_, i) => e(k + i, i % 3 ? "Centro" : "Itajuba", i === 4 ? { fechado: true } : i === 6 ? { endereco: "R. X, 1 - Centro, Penha - SC, 88385-000" } : {})); }, () => {});
  assert.deepEqual(termos, ["dentista em barra velha", "dentista em Centro, barra velha", "dentista em Itajuba, barra velha"]);
  assert.equal(r.lista.length, 20); assert.ok(r.lista.every((l) => l.site === false && l.falhas.length && !["ChIJ2", "ChIJ4", "ChIJ6"].includes(l.id)));
  await assert.rejects(varrerExtensao("x", "y", "gmn", new Set(), async () => { throw new Error("parou"); }, () => {}));
});

test("serper: lê lugares e avaliações, e o relatório parcial não inventa o que não leu", () => {
  const T = Date.UTC(2026, 11, 25), l = lerLugares({ places: [{ title: "Quiro A", address: "R. X, 10 - Centro, Blumenau - SC, 89010-000", latitude: -26.9, longitude: -49, rating: 4.4, ratingCount: 12, type: "Quiroprático", types: ["Quiroprático"], phoneNumber: "(47) 9", website: "javascript:x", openingHours: { sexta: "08:00–18:00" }, placeId: "ChIJquiro" }, { title: "sem id" }] });
  assert.equal(l.length, 1); assert.deepEqual([l[0].site, l[0].horario, paraAchado(l[0]).cidade, paraAchado(l[0]).fotos], ["", true, "Blumenau", null]);
  const rec = lerAvaliacoes({ reviews: [{ rating: 5, isoDate: "2026-12-20T10:00:00Z", snippet: "ok", response: { snippet: "oi" } }, { rating: 1, isoDate: "2026-10-01T10:00:00Z", snippet: "ruim" }, { rating: 5 }] }, T);
  assert.deepEqual(rec.map((r) => [r.dias, r.respondida]), [[4, true], [84, false]]);
  const p = { ...PERFIL_DEMO, fotos: null, avaliacoes: 12 }, lei = { parcial: true as const, categorias: ["Quiroprático"], descricao: "", servicos: [], posts: [], fotos: 0, logo: true, feriado: null, hist: [], destaque: rec, recentes: rec, temas: [], atributos: 0, redes: null, conc: [] };
  const v = completar(itensPerfil(p, []), lei, p).filter((i) => i.status !== "conferir").map((i) => i.id);
  for (const k of ["descricao", "servicos", "postagens", "fotos", "fotos-conc", "capa", "secundarias", "feriados", "atributos", "redes-perfil"]) assert.ok(!v.includes(k), k);
  for (const k of ["respostas", "negativas", "ritmo", "avaliacao-recente"]) assert.ok(v.includes(k), k);
  assert.ok(!fatosDaLeitura(lei).some((f) => /postagem|foto/.test(f[1])));
});

test("posições: regiões, termo sem a cidade e medição reaproveitada", () => {
  const pos = Array(25).fill(0); pos[12] = 2; pos[7] = 9; pos[0] = 3; pos[14] = 11;
  const g: Grade = { termo: "dentista", espaco: 1, pos, data: "2026-12-20", agua: [20, 21, 22, 23, 24] };
  assert.deepEqual(regioes(g).map((r) => [r.nome, r.melhor, r.top3, r.total]), [["Perto da empresa", 2, 1, 9], ["Norte", 3, 1, 5], ["Leste", 11, 0, 3], ["Oeste", 0, 0, 3]]);
  for (const t of ["Dentista Barra Velha", "dentista em Barra Velha, SC", "Dentista - barra velha", "dentista"]) assert.equal(termoDeBusca(t, "Barra Velha"), "dentista", t);
  assert.equal(termoDeBusca("clínica de estética São José", "São José"), "clínica de estética"); assert.equal(termoDeBusca("", "X"), ""); assert.equal(termoDeBusca("Pet shop", ""), "pet shop");
  const T = Date.parse("2026-12-24");
  assert.equal(aproveitar([undefined, g], "dentista", 1, T), g); assert.equal(aproveitar([g], "implante", 1, T), null); assert.equal(aproveitar([g], "dentista", 2, T), null); assert.equal(aproveitar([g], "dentista", 1, T + 5 * 864e5), null);
});

test("posições: busca que o cliente digita e aviso de busca sem disputa", () => {
  for (const [c, t] of [["Agricultura e pecuária", "agropecuária"], ["Clínica odontológica", "dentista"], ["Loja de materiais de construção", "material de construção"], ["Estética automotiva", "lava rápido"], ["Museu", "museu"]]) assert.equal(termoDoCliente(c), t, c);
  const o = outrasBuscas(["Agricultura e pecuária", "Pet Shop"], "agropecuária"); assert.ok(o.includes("pet shop") && !o.includes("agropecuária") && o.length <= 6);
  const g: Grade = { termo: "x", espaco: 1, pos: Array(25).fill(1), data: "2026-12-28" };
  assert.match(poucoDisputada(g)!, /^Deu 1º em todos/); assert.match(poucoDisputada({ ...g, vistas: 1 })!, /só 1 empresa por ponto/); assert.match(poucoDisputada({ ...g, vistas: 20 })!, /entre 20 empresas/);
  assert.equal(poucoDisputada({ ...g, vistas: 20, pos: [2, ...Array(24).fill(1)] }), null); assert.ok(gradeValida({ ...g, vistas: 20 }));
});

test("lista de empresas: situação do site de cada uma", async () => {
  const le = (html: string) => lerSite("exemplo.com.br", PERFIL_DEMO, async () => col(html)), texto = "texto ".repeat(80);
  assert.equal((await lerSite("", PERFIL_DEMO)).estado, "sem"); assert.equal((await lerSite("https://instagram.com/x", PERFIL_DEMO)).estado, "rede"); assert.equal((await lerSite("nada", PERFIL_DEMO)).estado, "nao-lido");
  const u = await le(`<html><body>${texto}</body></html>`); assert.deepEqual([u.estado, u.tipo, u.falhas.length], ["lido", "Página única", 4]); assert.ok(u.nota! < 50 && !u.aviso);
  assert.equal((await le(`<html><body>${texto}<a href="/implante">a</a><a href="/canal">b</a></body></html>`)).tipo, "Site com várias páginas");
  assert.equal((await le(`<html><body>${texto}<a href="https://pay.hotmart.com/X1">Comprar</a></body></html>`)).tipo, "Página de vendas com link de pagamento");
  assert.equal((await le(`<html><body>${texto}<a>Adicionar ao carrinho</a></body></html>`)).tipo, "Loja virtual");
  const v = await le('<html><body><div id="root"></div></body></html>'); assert.ok(v.aviso && v.tipo === "");
  const falha = (e: Error) => lerSite("exemplo.com.br", PERFIL_DEMO, async () => { throw e; });
  assert.equal((await falha(new ErroSite("x", true))).estado, "fora"); assert.equal((await falha(new ErroSite("recusou", false))).estado, "nao-lido"); assert.equal((await falha(new Error("detalhe interno"))).aviso, "Não consegui ler o site.");
});

test("lista de empresas: continua a busca por bairro na mesma cidade", () => {
  const l = [["Centro", "Barra Velha"], ["Centro", "Barra Velha"], ["Itajuba", "Barra Velha"], ["Armação", "Penha"]].map(([b, c], i) => ({ id: `b${i}`, cidade: c, endereco: `R. X, 1 - ${b}, ${c} - SC, 88390-000` })) as Achado[];
  assert.equal(cidadePrincipal(l), "Barra Velha"); assert.deepEqual(bairros(l, "Barra Velha"), ["Centro", "Itajuba"]); assert.equal(cidadePrincipal([]), "");
  assert.equal(buscaNoBairro("corretor em barra velha", "Centro", "Barra Velha"), "corretor em Centro, barra velha");
  assert.equal(buscaNoBairro("pão em São José SC", "Kobrasol", "São José"), "pão em Kobrasol, São José SC");
  assert.equal(buscaNoBairro("corretor", "Centro", "Barra Velha"), "corretor Centro, Barra Velha");
});
test("prévia do site: ramo, dados do link e contato", () => {
  const foto = (nome: string, categoria = "", nicho = "") => ramoDe({ nome, categoria, nicho }).foto;
  assert.equal(foto("CRZ Corretor de Imóveis", "Construtora", "imobiliária"), "imoveis");
  assert.equal(foto("Agropecuária Icaraí", "", "imobiliária barra velha"), "pet");
  assert.equal(foto("JC Diversa Corretora e Administradora de Seguros"), "escritorio");
  assert.equal(foto("Studio Ana Cunha", "Clínica de estética"), "beleza");
  assert.equal(foto("Casa Bela", "Loja de decoração"), "loja");
  assert.equal(foto("Zé", "", "barbearia barra velha"), "barbearia");
  assert.equal(foto("Fulano"), "");
  const p = montarPrevia({ nome: "Zonta Imóveis", endereco: "R. Lourival Galdino de Borba, 89 - Centro, Barra Velha - SC, 88390-000", tel: "(47) 3457-1788", nota: 5, avaliacoes: 1, url: "https://evil.example/", opinioes: [{ estrelas: 5, texto: "Atendimento muito bom, recomendo a todos." }, { estrelas: 2, texto: "Não gostei nem um pouco do atendimento." }] });
  assert.equal(p.titulo, "Seu próximo endereço em Barra Velha"); assert.equal(p.url, ""); assert.equal(p.opinioes.length, 1); assert.ok(previaValida(p));
  assert.ok(previaValida(montarPrevia({ nome: "x".repeat(400), tel: null, nota: null, avaliacoes: 0, descricao: "palavra ".repeat(300), servicos: Array(20).fill(0).map((_, i) => `${i} ${"s".repeat(200)}`) })));
  assert.ok(!previaValida({ ...p, url: "javascript:alert(1)" })); assert.ok(!previaValida({ ...p, foto: "../x" })); assert.ok(!previaValida({ ...p, cor: "toString" }));
  assert.equal(contatoDe("(47) 99677-9943").href, "https://wa.me/5547996779943"); assert.equal(contatoDe("+55 47 99677-9943").tipo, "zap"); assert.equal(contatoDe("(47) 3457-1788").tipo, "fone"); assert.equal(contatoDe("").tipo, "");
});

test("busca com nome ou nicho e cidade em campos separados", () => {
  assert.equal(montarBusca("corretor", "Barra Velha, SC"), "corretor em Barra Velha, SC"); assert.equal(montarBusca("Corretor em barra velha", "Barra Velha"), "Corretor em Barra Velha");
  assert.equal(montarBusca("pão em São José SC", "São José"), "pão em São José"); assert.equal(montarBusca("Padaria Barra Velha", "Barra Velha"), "Padaria Barra Velha em Barra Velha"); assert.equal(montarBusca(" https://x ", ""), "https://x");
  const c = (id: string, nome: string, cidade: string) => ({ id, nome, endereco: "", categoria: "", achado: { id, cidade } as Achado });
  const l = [c("1", "Imóveis Sul", "Penha"), c("2", "Mateus Corretor", "Barra Velha"), c("3", "Padaria Central II", "Penha")];
  assert.deepEqual(daBusca(l, "Barra Velha, SC", "padaria central").map((x) => x.id), ["2", "3"]); assert.deepEqual(daBusca(l, "Barra Velha", "corretor").map((x) => x.id), ["2"]);
  const cinco = [...l, c("4", "A", ""), c("5", "B", "")]; assert.ok(ehNicho("corretor", cinco)); assert.ok(!ehNicho("Padaria Central", cinco)); assert.ok(!ehNicho("corretor", l));
  const morar = [...cinco, c("6", "Imobiliária Morar", "")]; assert.ok(ehNicho("imobiliária", morar)); assert.ok(!ehNicho("Imobiliária Morar", morar));
});

test("busca por ramo tira empresa de outro ramo e mantém quem tem categoria diferente", () => {
  const so = (nicho: string, l: [string, ...string[]][]) => doRamo(l, nicho, ([nome, ...categorias]) => ({ nome, categorias })).map((x) => x[0]);
  const barra: [string, ...string[]][] = [["Mateus Eduardo Corretor de Imoveis", "Imobiliária"], ["CRZ Corretor de Imóveis", "Construtora"], ["Morar", "Agente imobiliário"], ["Pâmela da Cruz", "Corretora"], ["Marcel", "Corretora de aluguel de imóveis"], ["JC Diversa Corretora e Administradora de Seguros", "Agência de seguros"], ["Agropecuária Icaraí", "Agricultura e pecuária"], ["Oficina de bicicletas jardim Icaraí", "Loja de bicicletas"], ["Construtora Sul", "Construtora"], ["Casa Bela", "Loja de móveis"]];
  const certas = ["Mateus Eduardo Corretor de Imoveis", "CRZ Corretor de Imóveis", "Morar", "Pâmela da Cruz", "Marcel"];
  assert.deepEqual(so("imobiliária", barra), certas); assert.deepEqual(so("Imobiliarias", barra), certas); assert.deepEqual(so("corretor de imóveis", barra), certas); assert.deepEqual(so("corretor", barra).slice(0, 5), certas);
  assert.deepEqual(so("corretor de seguros", barra), ["JC Diversa Corretora e Administradora de Seguros"]); assert.deepEqual(so("loja de móveis", barra), ["Casa Bela"]);
  assert.deepEqual(so("oficina mecânica", [["Oficina de bicicletas", "Loja de bicicletas"], ["Auto Center", "Oficina mecânica"]]), ["Auto Center"]);
  // ramo que o sistema não conhece: as categorias que se repetem valem
  assert.deepEqual(so("dedetizadora", [["Sul Pragas", "Serviço de controle de pragas"], ["Dedetiza Já", "Limpeza"], ["Norte", "Serviço de controle de pragas"], ["Bar do Zé", "Bar"]]), ["Sul Pragas", "Dedetiza Já", "Norte"]);
  assert.equal(so("", barra).length, barra.length);
  const a = (id: string, nome: string, categoria: string): Achado => ({ id, nome, categoria, endereco: "", cidade: "Barra Velha", url: "", tel: "1", link: "", nota: 5, avaliacoes: 9, fotos: 9, horario: true, lat: null, lng: null });
  assert.deepEqual(escolher([a("1", "Agropecuária Icaraí", "Agricultura e pecuária"), a("2", "CRZ Corretor de Imóveis", "Construtora")], "site", "Barra Velha", new Set(), "imobiliária").lista.map((x) => x.id), ["2"]);
});

const medico = (id: string, o: Partial<Achado> = {}): Achado => ({ id, nome: `Dr. ${id}`, endereco: `R. A, ${id.length} - Centro, Barra Velha - SC, 88390-000`, cidade: "Barra Velha", url: "", tel: `(47) 9${String(1e7 + [...id].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 8e7).slice(0, 4)}-${id.padStart(4, "0").slice(-4)}`, link: "", nota: 4.9, avaliacoes: 40, fotos: null, horario: true, lat: null, lng: null, categoria: "Médico", categorias: ["Médico"], ...o });
const SEMSITE = { estado: "sem", url: "", falhas: [] as string[] } satisfies ResumoSite, montarRobo = (o: Partial<Robo> = {}): Robo => ({ ...structuredClone(INICIAL), ...o });

test("médico aceita especialidades e deixa de fora dentista e veterinário", () => {
  const so = (l: [string, string][]) => doRamo(l, "Médico", ([nome, c]) => ({ nome, categorias: [c] })).map((x) => x[0]);
  assert.deepEqual(so([["Dr. Ana", "Cardiologista"], ["Pele", "Dermatologista"], ["Vida", "Clínica médica"], ["Sorriso", "Dentista"], ["Médico Veterinário Zé", "Veterinário"], ["Dr. Rui Cirurgião Dentista", "Dentista"], ["Padaria", "Padaria"], ["Corpo", "Fisioterapeuta"]]), ["Dr. Ana", "Pele", "Vida"]);
});
test("robô: cidade pequena gasta uma lista, não repete e avisa quando acaba", async () => {
  let buscas = 0; const l = [...Array(12)].map((_, i) => medico(String(i + 1))), f = { buscar: async () => { buscas++; return l; }, lerSite: async () => SEMSITE };
  let r = montarRobo(); const d1 = await trabalhar(r, ["1"], [], "2026-12-31", f);
  assert.equal(d1.novas.length, 10); assert.equal(d1.consultas, 3); assert.ok(!d1.novas.some((x) => x.id === "1")); assert.ok(d1.novas.every((x) => x.motivos[0] === "Sem site" && x.google.nota !== null));
  r = { ...r, alvos: d1.alvos, lista: d1.novas, vistos: d1.vistos, fones: d1.fones }; assert.equal(restantes(r.alvos[0], r, ["1"]), 1);
  const d2 = await trabalhar(r, ["1"], [], "2027-01-01", f); assert.equal(d2.novas.length, 1); assert.equal(d2.consultas, 0); assert.equal(buscas, 1);
  r = { ...r, alvos: d2.alvos, lista: [], vistos: [...r.vistos, ...d2.vistos], fones: [...r.fones, ...d2.fones] };
  const d3 = await trabalhar(r, ["1"], [], "2027-01-02", f); assert.equal(d3.novas.length, 0); assert.equal(buscas, 1); assert.ok(d3.alvos[0].fim);
});
test("robô: passa para o próximo alvo, tira órgão público e telefone repetido", async () => {
  const f = { buscar: async (q: string) => (q.startsWith("Médico") ? [medico("1"), medico("2", { nome: "UBS Centro", categoria: "Clínica médica", categorias: ["Clínica médica"] }), medico("3", { tel: medico("1").tel })] : [medico("9", { categoria: "Dentista", categorias: ["Dentista"] })]), lerSite: async () => SEMSITE };
  const d = await trabalhar(montarRobo({ alvos: [novoAlvo("Médico", "Barra Velha, SC"), novoAlvo("Dentista", "Barra Velha, SC")] }), [], [], "d", f);
  assert.deepEqual(d.novas.map((x) => x.id), ["1", "9"]); assert.equal(d.consultas, 6);
  assert.deepEqual((await trabalhar(montarRobo(), [], [medico("1").tel], "d", f)).novas, []);
});
test("robô: lê o site e só traz quem tem algo para melhorar; erro do Serper não perde o que já achou", async () => {
  const bons = [medico("1", { link: "https://bom.com.br" }), medico("2", { link: "https://ruim.com.br" }), medico("3", { avaliacoes: 0, nota: null, link: "https://bom.com.br" })];
  const ler = async (u: string) => ({ estado: "lido" as const, url: u, nota: u.includes("ruim") ? 40 : 90, falhas: u.includes("ruim") ? ["Não há WhatsApp no site"] : [] });
  const d = await trabalhar(montarRobo(), [], [], "d", { buscar: async () => bons, lerSite: ler });
  assert.deepEqual(d.novas.map((x) => [x.id, ...x.motivos]), [["3", "Google fraco"], ["2", "Site fraco"]]); assert.equal(d.vistos.length, 3);
  let n = 0; const e = await trabalhar(montarRobo(), [], [], "d", { buscar: async () => { if (n++) throw new Error("acabou"); return [...Array(20)].map((_, i) => medico(String(i + 1), i > 3 ? { link: "https://bom.com.br" } : {})); }, lerSite: ler });
  assert.equal(e.novas.length, 4); assert.equal(e.erro, "acabou"); assert.equal(e.consultas, 3);
});
test("robô: ficha vira lead válido e a mensagem combina com o caso", () => {
  const v = { ...novoAlvo("Médico", "Barra Velha, SC"), todos: [medico("1"), medico("2")] }, f = fazerFicha(medico("1", { nome: "x".repeat(300) }), v, SEMSITE, "2026-12-31")!;
  assert.ok(leadValido(juntarLeads([], [paraLead(f)], "2026-12-31")[0])); assert.match(mensagem(f), /prévia de como o site/);
  const g = fazerFicha(medico("1", { link: "https://a.com", nota: 3.5 }), v, { estado: "lido", url: "https://a.com", nota: 90, falhas: [] }, "d")!; assert.match(mensagem(g), /Montei uma análise/);
  const t = trocarAlvos([{ ...v, fim: true }], [{ nicho: "médico", cidade: "barra velha, sc" }, { nicho: "Dentista", cidade: "Penha" }]); assert.equal(t[0].todos.length, 2); assert.equal(t.length, 2);
});
test("aviso: só aceita os serviços dos navegadores", () => {
  const a = (endpoint: string) => assinaturaValida({ endpoint, keys: { p256dh: "a", auth: "b" } });
  assert.ok(a("https://fcm.googleapis.com/fcm/send/x")); assert.ok(a("https://web.push.apple.com/x")); assert.ok(!a("https://169.254.169.254/")); assert.ok(!a("http://fcm.googleapis.com/x")); assert.ok(!a("https://fcm.googleapis.com.evil.com/x"));
});
