import * as cheerio from "cheerio";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { simples, type Item, type Perfil, type Status } from "./analise";

export type Pagina = { url: string; html: string; ms: number };
export type Coleta = { inicial: Pagina; extras: Pagina[]; robots: string | null; sitemap: boolean };
export class ErroSite extends Error { constructor(msg: string, public foraDoAr: boolean) { super(msg); } }

function ipPrivado(ip: string): boolean {
  const v = ip.toLowerCase().replace(/^::ffff:(?=\d+\.)/, "");
  if (v.includes(":")) return v === "::1" || v === "::" || /^(fc|fd|fe[89ab]|ff|::ffff:|64:ff9b:)/.test(v);
  const [a, b] = v.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}
/** Só deixa buscar endereços públicos da internet. */
export async function validarUrl(u: URL) {
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && !["80", "443"].includes(u.port))) throw new ErroSite("Endereço de site inválido.", false);
  const host = u.hostname.replace(/^\[|\]$/g, "");
  let ips: string[];
  try { ips = isIP(host) ? [host] : (await lookup(host, { all: true })).map((x) => x.address); }
  catch { throw new ErroSite("O endereço do site não existe ou não responde.", true); }
  if (!ips.length || ips.some(ipPrivado)) throw new ErroSite("Endereço de site inválido.", false);
}
async function lerLimitado(r: Response, max: number): Promise<string> {
  const leitor = r.body?.getReader();
  if (!leitor) return "";
  const partes: Uint8Array[] = []; let total = 0;
  while (total < max) { const { done, value } = await leitor.read(); if (done) break; partes.push(value); total += value.length; }
  leitor.cancel().catch(() => {});
  const buf = Buffer.concat(partes);
  const cs = /charset=["']?([\w-]+)/i.exec((r.headers.get("content-type") ?? "") + " " + buf.subarray(0, 2048).toString("latin1"))?.[1] ?? "utf-8";
  try { return new TextDecoder(cs).decode(buf); } catch { return buf.toString("utf8"); }
}
export async function baixar(url: string, limiteMs = 12000, max = 3e6): Promise<{ status: number; url: string; texto: string; ms: number; tipo: string }> {
  let u = new URL(url);
  const sinal = AbortSignal.timeout(limiteMs);
  for (let i = 0; i < 6; i++) {
    await validarUrl(u);
    const t0 = Date.now();
    const r = await fetch(u, { redirect: "manual", signal: sinal, cache: "no-store", headers: { "User-Agent": "Mozilla/5.0 (compatible; BrazaAnalise/1.0)", Accept: "text/html,*/*", "Accept-Language": "pt-BR,pt;q=0.9" } });
    const loc = r.headers.get("location");
    if (r.status >= 300 && r.status < 400 && loc) { u = new URL(loc, u); r.body?.cancel().catch(() => {}); continue; }
    const ms = Date.now() - t0;
    return { status: r.status, url: u.href, texto: await lerLimitado(r, max), ms, tipo: r.headers.get("content-type") ?? "" };
  }
  throw new ErroSite("O site fica redirecionando sem parar.", false);
}

export function normalizarSite(s: string): string {
  const u = new URL(/^https?:\/\//i.test(s.trim()) ? s.trim() : `https://${s.trim()}`);
  if (!u.hostname.includes(".")) throw new Error("Endereço de site inválido.");
  return u.href;
}
export async function coletar(site: string): Promise<Coleta> {
  let r;
  try { r = await baixar(site); }
  catch (e) {
    if (e instanceof ErroSite) throw e;
    const nome = (e as Error).name;
    throw new ErroSite(nome === "TimeoutError" ? "O site demorou mais de 12 segundos e não abriu para a análise." : "Não consegui conectar no site. Abra no navegador para conferir.", false);
  }
  if (r.status === 404 || r.status === 410) throw new ErroSite(`O site abre com erro ${r.status} (página não encontrada).`, true);
  if (r.status >= 400) throw new ErroSite(`O site recusou a leitura automática (código ${r.status}). Abra no navegador para conferir.`, false);
  if (r.tipo && !/html/i.test(r.tipo)) throw new ErroSite("O endereço não é uma página de site.", false);
  const inicial = { url: r.url, html: r.texto, ms: r.ms };
  const base = new URL(r.url), $ = cheerio.load(r.texto);
  const links = new Set<string>();
  $("a[href]").each((_, a) => {
    try {
      const u = new URL($(a).attr("href")!, base); u.hash = "";
      if (u.origin === base.origin && u.href !== base.href && /contato|fale-conosco|sobre|quem-somos|empresa|faq|duvidas/.test(simples(u.pathname))) links.add(u.href);
    } catch { /* link quebrado */ }
  });
  const tentar = async (u: string) => { try { const x = await baixar(u, 7000, 1e6); return x.status === 200 ? x : null; } catch { return null; } };
  const [robots, mapa, ...ex] = await Promise.all([tentar(`${base.origin}/robots.txt`), tentar(`${base.origin}/sitemap.xml`), ...[...links].slice(0, 3).map(tentar)]);
  const rob = robots && !/<html/i.test(robots.texto) ? robots.texto : null;
  return {
    inicial, robots: rob,
    sitemap: Boolean(mapa && /<(urlset|sitemapindex)/i.test(mapa.texto)) || /^\s*sitemap\s*:/im.test(rob ?? ""),
    extras: ex.filter((x) => x && /html/i.test(x.tipo)).map((x) => ({ url: x!.url, html: x!.texto, ms: x!.ms })),
  };
}

export const ROBOS_IA: [string, string][] = [["OAI-SearchBot", "ChatGPT (busca)"], ["GPTBot", "ChatGPT (treino)"], ["PerplexityBot", "Perplexity"], ["ClaudeBot", "Claude"], ["Googlebot", "Google"]];
/** O robô está barrado do site inteiro? Usa o grupo do próprio robô e, sem ele, o grupo "*". */
export function barrado(robots: string, robo: string): boolean {
  const grupos: { agentes: string[]; regras: [string, string][] }[] = [];
  let g: (typeof grupos)[number] | null = null;
  for (const l of robots.split(/\r?\n/)) {
    const m = /^\s*(user-agent|allow|disallow)\s*:\s*([^#]*)/i.exec(l);
    if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === "user-agent") { if (!g || g.regras.length) { g = { agentes: [], regras: [] }; grupos.push(g); } g.agentes.push(v.toLowerCase()); }
    else g?.regras.push([k, v]);
  }
  let us = grupos.filter((x) => x.agentes.includes(robo.toLowerCase()));
  if (!us.length) us = grupos.filter((x) => x.agentes.includes("*"));
  const regras = us.flatMap((x) => x.regras);
  return regras.some(([k, v]) => k === "disallow" && (v === "/" || v === "/*")) && !regras.some(([k, v]) => k === "allow" && (v === "/" || v === "/*"));
}
function tiposSchema($: cheerio.CheerioAPI): string[] {
  const tipos: string[] = [];
  const andar = (o: unknown) => {
    if (Array.isArray(o)) return o.forEach(andar);
    if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (k === "@type") tipos.push(...[v].flat().map(String)); else andar(v); }
  };
  $('script[type="application/ld+json"]').each((_, s) => { try { andar(JSON.parse($(s).text())); } catch { /* json quebrado */ } });
  return tipos;
}
const INSTITUCIONAL = /^(Organization|Corporation|WebSite|WebPage|BreadcrumbList|ImageObject|SearchAction|ListItem|Person|EntryPoint|ReadAction|PropertyValueSpecification|CollectionPage|AboutPage|ContactPage|Article|BlogPosting)$/;

export function itensSite(c: Coleta, p: Perfil): Item[] {
  const out: Item[] = [];
  const add = (area: "site" | "ia", id: string, titulo: string, peso: number, status: Status, achado: string, acao: string, cTit: string, causa: string, bom: string) =>
    out.push({ id, area, titulo, peso, status, achado, acao, cliente: { titulo: cTit, causa }, bom });
  const $ = cheerio.load(c.inicial.html);
  const tipos = [$, ...c.extras.map((e) => cheerio.load(e.html))].flatMap((d) => tiposSchema(d));
  const textoDe = (h: string) => { const d = cheerio.load(h); d("script,style,noscript,template,svg,head").remove(); d("br,p,div,li,h1,h2,h3,h4,td,a,span,button").after(" "); return d.root().text().replace(/\s+/g, " ").trim(); };
  const texto = textoDe(c.inicial.html), tudo = [texto, ...c.extras.map((e) => textoDe(e.html))].join(" ");
  const palavras = texto ? texto.split(" ").length : 0;
  const htmlTudo = [c.inicial, ...c.extras].map((x) => x.html).join(" ");
  const T = simples(tudo);
  const vazio = palavras < 50; // página montada por JavaScript: o conteúdo não dá para julgar daqui
  const seVe = (s: Status): Status => (vazio && s !== "ok" ? "conferir" : s);
  const nv = (t: string) => (vazio ? "A página é montada por JavaScript e não mostrou o texto para a análise. Confira no navegador." : t);
  const titulo = $("title").first().text().trim(), cidade = simples(p.cidade);
  const cat = simples(p.categoria).split(/\W+/).filter((w) => w.length > 3);

  const seguro = c.inicial.url.startsWith("https:");
  add("site", "https", "Site seguro (cadeado)", 8, seguro ? "ok" : "ruim", seguro ? "Abre com https." : "Abre sem https.", "Ativar o certificado SSL na hospedagem e redirecionar tudo para https.", "O navegador pode avisar que o site não é seguro", "A pessoa se assusta e fecha a página.", "Site seguro, com cadeado");
  const cel = /width\s*=\s*device-width/i.test($('meta[name="viewport"]').attr("content") ?? "");
  add("site", "celular", "Preparado para celular", 8, cel ? "ok" : "ruim", cel ? "Tem o ajuste básico para celular." : "Sem o ajuste de tela para celular (viewport).", "Refazer ou ajustar o site com layout para celular.", "O site não se ajusta ao celular", "No celular, fica difícil ler e tocar nos botões.", "O site se ajusta ao celular");
  const ts = simples(titulo), tCid = !!cidade && ts.includes(cidade), tCat = cat.some((w) => ts.includes(w.slice(0, 6)));
  add("site", "titulo", "Título da página", 8, !titulo ? "ruim" : tCid && tCat ? "ok" : "parcial", !titulo ? "Página sem título." : `Título: "${titulo.slice(0, 110)}".${tCid ? "" : " Não cita a cidade."}${tCat ? "" : " Não cita o que a empresa faz."}`,
    `Usar serviço + cidade + nome. Exemplo: "${p.categoria || "Serviço"} em ${p.cidade || "sua cidade"} | ${p.nome}".`, "O título do site não diz o que faz e onde", "É a primeira linha que aparece na busca. Sem serviço e cidade, o Google e o cliente entendem menos.", "O título diz o que faz e onde");
  const desc = ($('meta[name="description"]').attr("content") ?? "").trim();
  add("site", "descricao-site", "Descrição para a busca", 5, desc.length >= 50 ? "ok" : desc ? "parcial" : "ruim", desc ? `Descrição com ${desc.length} letras.` : "Sem descrição (meta description).", "Escrever de 120 a 155 letras com serviço, cidade e convite para chamar.", "Falta o texto que convida ao clique na busca", "O Google escolhe um trecho qualquer da página para mostrar.", "Tem descrição para a busca");
  const h1 = $("h1").length;
  add("site", "h1", "Título principal na página", 4, seVe(h1 ? "ok" : "ruim"), h1 ? `Título principal: "${$("h1").first().text().replace(/\s+/g, " ").trim().slice(0, 90)}"` : nv("Sem título principal (H1)."), "Colocar um H1 dizendo o serviço e a cidade.", "A página não tem um título principal claro", "Quem chega não entende em poucos segundos o que a empresa faz.", "Tem título principal");
  const zap = /wa\.me\/|api\.whatsapp\.com|web\.whatsapp\.com|whatsapp:\/\//i.test(htmlTudo), tel = /href=["']tel:/i.test(htmlTudo);
  add("site", "contato", "Contato com um toque", 10, seVe(zap ? "ok" : tel ? "parcial" : "ruim"), zap ? "Tem link de WhatsApp." : tel ? "Tem link para ligar, mas não de WhatsApp." : nv("Não achei link de WhatsApp nem de telefone."), "Botão de WhatsApp fixo na tela, com mensagem pronta.", "Entrar em contato pelo site dá trabalho", "A pessoa chega interessada e pode sair sem falar com ninguém.", "Contato fácil pelo WhatsApp");
  const dig = (htmlTudo + tudo).replace(/[\s().+-]/g, ""), fim = p.telefone?.replace(/\D/g, "").slice(-8) ?? "";
  const faltam: string[] = [];
  if (fim && !dig.includes(fim)) faltam.push("telefone");
  if (p.rua) {
    const r = simples(p.rua).replace(/^(rua|r\.?|avenida|av\.?|rodovia|rod\.?|estrada|travessa)\s+/, "");
    if (!T.includes(r) && !(p.cep && dig.includes(p.cep.replace(/\D/g, "")))) faltam.push("endereço");
  }
  const checou = (fim ? 1 : 0) + (p.rua ? 1 : 0);
  add("site", "dados-iguais", "Mesmos dados no site e no perfil", 8, !checou ? "conferir" : seVe(!faltam.length ? "ok" : faltam.length < checou ? "parcial" : "ruim"), !checou ? "O perfil não tem telefone nem endereço para comparar." : !faltam.length ? "Telefone e endereço do perfil aparecem no site." : nv(`Não achei no site o mesmo dado do perfil: ${faltam.join(" e ")}.`),
    "Deixar nome, telefone e endereço iguais no rodapé do site e no perfil.", "O site e o perfil não mostram os mesmos dados", "Informação que não bate gera dúvida no Google e no cliente.", "Site e perfil mostram os mesmos dados");
  const provas = [/depoimento|avaliac|opinia|o que (dizem|falam)/, /anos (de|no|na)|desde (19|20)\d\d|experiencia/, /garantia/, /equipe|quem somos|sobre nos|nossa historia/, /clientes atendidos|projetos (realizados|entregues)|portfolio|antes e depois|\bcro\b|\bcrm\b|\bcreci\b|\bcrea\b/].filter((r) => r.test(T)).length;
  add("site", "confianca", "Motivos para confiar", 6, seVe(provas >= 3 ? "ok" : provas ? "parcial" : "ruim"), nv(`${provas} de 5 sinais encontrados (depoimentos, tempo de mercado, garantia, equipe, trabalhos ou registro).`), "Mostrar depoimentos reais, equipe, tempo de mercado e trabalhos feitos.", "O site pode dar mais motivos para confiar", "Sem prova, a pessoa tende a comparar só o preço.", "O site mostra provas de confiança");
  add("site", "velocidade", "Tempo de resposta", 5, c.inicial.ms < 1000 ? "ok" : c.inicial.ms < 2500 ? "parcial" : "ruim", `O servidor respondeu em ${num2(c.inicial.ms / 1000)} s (medido uma vez, sem contar imagens).`, "Melhorar a hospedagem, usar cache e reduzir imagens. Medir também no PageSpeed do Google.", "O site demora para responder", "Cada segundo de espera faz gente desistir, principalmente no celular.", "O site responde rápido");
  const semIndice = /noindex/i.test($('meta[name="robots"]').attr("content") ?? "") || (c.robots !== null && barrado(c.robots, "Googlebot"));
  add("site", "indexavel", "Liberado para o Google", 10, semIndice ? "ruim" : "ok", semIndice ? "O site pede para o Google não mostrar ou não ler a página." : "Nada impede o Google de ler a página inicial.", "Remover o noindex e o bloqueio no robots.txt.", "O site está bloqueado para o Google", "Ele não aparece nas buscas, por melhor que seja.", "O Google consegue ler o site");

  add("ia", "sem-js", "Texto visível sem JavaScript", 12, palavras >= 150 ? "ok" : vazio ? "ruim" : "parcial", `${palavras} palavras visíveis sem JavaScript.`, "Entregar o texto pronto na página (renderização no servidor). Vários robôs de IA não rodam JavaScript.", "As IAs podem enxergar o site quase vazio", "Sem ler o conteúdo, elas têm pouco motivo para indicar a empresa.", "As IAs conseguem ler o texto do site");
  const bl = c.robots ? ROBOS_IA.slice(0, 4).filter(([r]) => barrado(c.robots!, r)) : [];
  add("ia", "robos", "Robôs de IA liberados", 10, !bl.length ? "ok" : bl.some(([r]) => r !== "GPTBot" && r !== "ClaudeBot") ? "ruim" : "parcial", bl.length ? `Bloqueados no robots.txt: ${bl.map((x) => x[1]).join(", ")}.` : "O robots.txt não bloqueia os principais robôs de IA.", "Liberar OAI-SearchBot, PerplexityBot, GPTBot e ClaudeBot no robots.txt.", "O site bloqueia ferramentas de IA", "Ferramentas como o ChatGPT podem não conseguir ler o site.", "O site está aberto para as IAs");
  const neg = tipos.filter((t) => !INSTITUCIONAL.test(t.replace(/^.*[/#]/, ""))), local = neg.some((t) => /Business|Store|Dentist|Physician|Clinic|Medical|Restaurant|Salon|Spa|Attorney|Legal|Agent|Contractor|Repair|Dealer|Shop|Gym|Hotel|School|Electrician|Plumber|Bakery|Cafe|Bar|Pharmacy|Veterinary/i.test(t));
  add("ia", "schema", "Dados estruturados da empresa", 10, local ? "ok" : tipos.length ? "parcial" : "ruim", tipos.length ? `Encontrados: ${[...new Set(tipos)].slice(0, 6).join(", ")}.${local ? "" : " Falta o tipo de negócio local."}` : "Nenhum dado estruturado (schema).", "Adicionar JSON-LD LocalBusiness com nome, endereço, telefone, horário, cidades atendidas e links das redes.", "Falta a ficha técnica da empresa no site", "É um resumo que ajuda buscadores a entender quem é, onde fica e o que faz.", "O site tem a ficha técnica da empresa");
  add("ia", "conteudo", "Serviços bem explicados", 8, seVe(palavras >= 400 ? "ok" : palavras >= 200 ? "parcial" : "ruim"), nv(`${palavras} palavras na página inicial.`), "Explicar cada serviço: o que é, para quem, como funciona e onde atende.", "O site explica pouco o que a empresa faz", "Com pouco texto, sobra pouca informação para a IA usar numa resposta.", "O site explica bem os serviços");
  add("ia", "cidade", "Cidade no texto", 7, !cidade ? "conferir" : seVe(T.includes(cidade) ? "ok" : "ruim"), !cidade ? "Cidade não identificada no perfil." : T.includes(cidade) ? `O site cita ${p.cidade}.` : nv(`O site não cita ${p.cidade}.`), "Citar a cidade e as regiões atendidas no texto e no rodapé.", "O site não deixa claro onde a empresa atende", "Quem pede indicação para a IA costuma dizer a cidade.", "O site diz onde atende");
  const faq = tipos.includes("FAQPage") || /perguntas frequentes|duvidas frequentes|\bfaq\b/.test(T), perg = (tudo.match(/\?/g) ?? []).length;
  add("ia", "perguntas", "Perguntas e respostas", 6, seVe(faq ? "ok" : perg >= 3 ? "parcial" : "ruim"), faq ? "Tem perguntas frequentes." : nv("Não achei uma parte de perguntas frequentes."), "Criar de 5 a 8 perguntas que os clientes fazem de verdade, com resposta direta.", "O site não responde as dúvidas comuns", "As pessoas usam a IA fazendo perguntas. Quem já tem a resposta pronta sai na frente.", "Responde as dúvidas dos clientes");
  const redes = /instagram\.com\/|facebook\.com\/|linkedin\.com\//i.test(htmlTudo);
  add("ia", "redes", "Redes sociais ligadas", 4, seVe(redes ? "ok" : "ruim"), redes ? "O site tem link para rede social." : nv("Sem link para redes sociais."), "Ligar site, Instagram e perfil do Google entre si.", "O site não está ligado às redes sociais", "Fica mais difícil confirmar que é tudo da mesma empresa.", "Site ligado às redes sociais");
  add("ia", "sitemap", "Mapa do site", 4, c.sitemap ? "ok" : "ruim", c.sitemap ? "Tem mapa do site." : "Não achei o sitemap.xml.", "Gerar o sitemap.xml e enviar no Google Search Console.", "Falta o mapa do site", "Buscadores podem demorar mais para achar todas as páginas.", "Tem mapa do site");
  return out;
}
const num2 = (n: number) => n.toFixed(1).replace(".", ",");

export function itemForaDoAr(msg: string): Item {
  return { id: "fora-do-ar", area: "site", titulo: "Site no ar", peso: 10, status: "ruim", achado: msg, acao: "Conferir no navegador, depois domínio e hospedagem.", cliente: { titulo: "O site não abre", causa: "Quem clica no site encontra um erro e vai embora." }, bom: "" };
}
