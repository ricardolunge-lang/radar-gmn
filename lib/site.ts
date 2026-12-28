import * as cheerio from "cheerio";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { SITE } from "./textos";
import { ehRede, notaGeral, prioridades, simples, type Item, type Perfil, type Status } from "./analise";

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
  const add = (id: string, status: Status, achado: string, acao: string) => out.push({ id, ...SITE[id], status, achado, acao });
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
  add("https", seguro ? "ok" : "ruim", seguro ? "Abre com https." : "Abre sem https.", "Ativar o certificado SSL na hospedagem e redirecionar tudo para https.");
  const cel = /width\s*=\s*device-width/i.test($('meta[name="viewport"]').attr("content") ?? "");
  add("celular", cel ? "ok" : "ruim", cel ? "Tem o ajuste básico para celular." : "Sem o ajuste de tela para celular (viewport).", "Refazer ou ajustar o site com layout para celular.");
  const ts = simples(titulo), tCid = !!cidade && ts.includes(cidade), tCat = cat.some((w) => ts.includes(w.slice(0, 6)));
  add("titulo", !titulo ? "ruim" : tCid && tCat ? "ok" : "parcial", !titulo ? "Página sem título." : `Título: "${titulo.slice(0, 110)}".${tCid ? "" : " Não cita a cidade."}${tCat ? "" : " Não cita o que a empresa faz."}`,
    `Usar serviço + cidade + nome. Exemplo: "${p.categoria || "Serviço"} em ${p.cidade || "sua cidade"} | ${p.nome}".`);
  const desc = ($('meta[name="description"]').attr("content") ?? "").trim();
  add("descricao-site", desc.length >= 50 ? "ok" : desc ? "parcial" : "ruim", desc ? `Descrição com ${desc.length} letras.` : "Sem descrição (meta description).", "Escrever de 120 a 155 letras com serviço, cidade e convite para chamar.");
  const h1 = $("h1").length;
  add("h1", seVe(h1 ? "ok" : "ruim"), h1 ? `Título principal: "${$("h1").first().text().replace(/\s+/g, " ").trim().slice(0, 90)}"` : nv("Sem título principal (H1)."), "Colocar um H1 dizendo o serviço e a cidade.");
  const zap = /wa\.me\/|api\.whatsapp\.com|web\.whatsapp\.com|whatsapp:\/\//i.test(htmlTudo), tel = /href=["']tel:/i.test(htmlTudo);
  add("contato", seVe(zap ? "ok" : tel ? "parcial" : "ruim"), zap ? "Tem link de WhatsApp." : tel ? "Tem link para ligar, mas não de WhatsApp." : nv("Não achei link de WhatsApp nem de telefone."), "Botão de WhatsApp fixo na tela, com mensagem pronta.");
  const dig = (htmlTudo + tudo).replace(/[\s().+-]/g, ""), fim = p.telefone?.replace(/\D/g, "").slice(-8) ?? "";
  const faltam: string[] = [];
  if (fim && !dig.includes(fim)) faltam.push("telefone");
  if (p.rua) {
    const r = simples(p.rua).replace(/^(rua|r\.?|avenida|av\.?|rodovia|rod\.?|estrada|travessa)\s+/, "");
    if (!T.includes(r) && !(p.cep && dig.includes(p.cep.replace(/\D/g, "")))) faltam.push("endereço");
  }
  const checou = (fim ? 1 : 0) + (p.rua ? 1 : 0);
  add("dados-iguais", !checou ? "conferir" : seVe(!faltam.length ? "ok" : faltam.length < checou ? "parcial" : "ruim"), !checou ? "O perfil não tem telefone nem endereço para comparar." : !faltam.length ? "Telefone e endereço do perfil aparecem no site." : nv(`Não achei no site o mesmo dado do perfil: ${faltam.join(" e ")}.`),
    "Deixar nome, telefone e endereço iguais no rodapé do site e no perfil.");
  const provas = [/depoimento|avaliac|opinia|o que (dizem|falam)/, /anos (de|no|na)|desde (19|20)\d\d|experiencia/, /garantia/, /equipe|quem somos|sobre nos|nossa historia/, /clientes atendidos|projetos (realizados|entregues)|portfolio|antes e depois|\bcro\b|\bcrm\b|\bcreci\b|\bcrea\b/].filter((r) => r.test(T)).length;
  add("confianca", seVe(provas >= 3 ? "ok" : provas ? "parcial" : "ruim"), nv(`${provas} de 5 sinais encontrados (depoimentos, tempo de mercado, garantia, equipe, trabalhos ou registro).`), "Mostrar depoimentos reais, equipe, tempo de mercado e trabalhos feitos.");
  add("velocidade", c.inicial.ms < 1000 ? "ok" : c.inicial.ms < 2500 ? "parcial" : "ruim", `O servidor respondeu em ${num2(c.inicial.ms / 1000)} s (medido uma vez, sem contar imagens).`, "Melhorar a hospedagem, usar cache e reduzir imagens. Medir também no PageSpeed do Google.");
  const semIndice = /noindex/i.test($('meta[name="robots"]').attr("content") ?? "") || (c.robots !== null && barrado(c.robots, "Googlebot"));
  add("indexavel", semIndice ? "ruim" : "ok", semIndice ? "O site pede para o Google não mostrar ou não ler a página." : "Nada impede o Google de ler a página inicial.", "Remover o noindex e o bloqueio no robots.txt.");

  add("sem-js", palavras >= 150 ? "ok" : vazio ? "ruim" : "parcial", `${palavras} palavras visíveis sem JavaScript.`, "Entregar o texto pronto na página (renderização no servidor). Vários robôs de IA não rodam JavaScript.");
  const bl = c.robots ? ROBOS_IA.slice(0, 4).filter(([r]) => barrado(c.robots!, r)) : [];
  add("robos", !bl.length ? "ok" : bl.some(([r]) => r !== "GPTBot" && r !== "ClaudeBot") ? "ruim" : "parcial", bl.length ? `Bloqueados no robots.txt: ${bl.map((x) => x[1]).join(", ")}.` : "O robots.txt não bloqueia os principais robôs de IA.", "Liberar OAI-SearchBot, PerplexityBot, GPTBot e ClaudeBot no robots.txt.");
  const neg = tipos.filter((t) => !INSTITUCIONAL.test(t.replace(/^.*[/#]/, ""))), local = neg.some((t) => /Business|Store|Dentist|Physician|Clinic|Medical|Restaurant|Salon|Spa|Attorney|Legal|Agent|Contractor|Repair|Dealer|Shop|Gym|Hotel|School|Electrician|Plumber|Bakery|Cafe|Bar|Pharmacy|Veterinary/i.test(t));
  add("schema", local ? "ok" : tipos.length ? "parcial" : "ruim", tipos.length ? `Encontrados: ${[...new Set(tipos)].slice(0, 6).join(", ")}.${local ? "" : " Falta o tipo de negócio local."}` : "Nenhum dado estruturado (schema).", "Adicionar JSON-LD LocalBusiness com nome, endereço, telefone, horário, cidades atendidas e links das redes.");
  add("conteudo", seVe(palavras >= 400 ? "ok" : palavras >= 200 ? "parcial" : "ruim"), nv(`${palavras} palavras na página inicial.`), "Explicar cada serviço: o que é, para quem, como funciona e onde atende.");
  add("cidade", !cidade ? "conferir" : seVe(T.includes(cidade) ? "ok" : "ruim"), !cidade ? "Cidade não identificada no perfil." : T.includes(cidade) ? `O site cita ${p.cidade}.` : nv(`O site não cita ${p.cidade}.`), "Citar a cidade e as regiões atendidas no texto e no rodapé.");
  const faq = tipos.includes("FAQPage") || /perguntas frequentes|duvidas frequentes|\bfaq\b/.test(T), perg = (tudo.match(/\?/g) ?? []).length;
  add("perguntas", seVe(faq ? "ok" : perg >= 3 ? "parcial" : "ruim"), faq ? "Tem perguntas frequentes." : nv("Não achei uma parte de perguntas frequentes."), "Criar de 5 a 8 perguntas que os clientes fazem de verdade, com resposta direta.");
  const redes = /instagram\.com\/|facebook\.com\/|linkedin\.com\//i.test(htmlTudo);
  add("redes", seVe(redes ? "ok" : "ruim"), redes ? "O site tem link para rede social." : nv("Sem link para redes sociais."), "Ligar site, Instagram e perfil do Google entre si.");
  add("sitemap", c.sitemap ? "ok" : "ruim", c.sitemap ? "Tem mapa do site." : "Não achei o sitemap.xml.", "Gerar o sitemap.xml e enviar no Google Search Console.");
  const host = new URL(c.inicial.url).hostname;
  const emprestado = /(^|\.)(wixsite\.com|blogspot\.com|wordpress\.com|business\.site|negocio\.site|webnode\.(page|com\.br)|godaddysites\.com|vercel\.app|netlify\.app|lovable\.app|canva\.site|sites\.google\.com|github\.io)$/.test(host);
  add("dominio", emprestado ? "ruim" : "ok", emprestado ? `Usa endereço gratuito: ${host}` : `Endereço: ${host}`, "Registrar domínio próprio (.com.br) e redirecionar o endereço antigo.");
  const hor = /\bsegunda\b|\bseg\.? ?(a|-|–) ?sex|horario de (atendimento|funcionamento)|\d{1,2} ?h(\d\d)? ?(as|a|-|–) ?\d{1,2} ?h|24 horas/.test(T);
  add("horario-site", seVe(hor ? "ok" : "ruim"), hor ? "O horário aparece no site." : nv("Não achei o horário de atendimento."), "Colocar o horário no rodapé e no contato, igual ao do perfil.");
  const imgs = $("img").toArray(), comAlt = imgs.filter((i) => $(i).attr("alt") !== undefined).length;
  add("imagens", !imgs.length ? "conferir" : comAlt / imgs.length >= 0.8 ? "ok" : comAlt / imgs.length >= 0.4 ? "parcial" : "ruim", !imgs.length ? "Não achei imagens comuns na página." : `${comAlt} de ${imgs.length} imagens com texto alternativo.`, "Preencher o alt das imagens de conteúdo, descrevendo o que aparece.");
  const og = Boolean($('meta[property="og:image"]').attr("content"));
  add("compartilhar", og ? "ok" : "ruim", og ? "Tem imagem de compartilhamento." : "Sem imagem de compartilhamento (og:image).", "Adicionar og:image de 1200 x 630, com og:title e og:description.");
  const med = /googletagmanager\.com|google-analytics\.com|gtag\(|connect\.facebook\.net|fbq\(|clarity\.ms|plausible\.io|_vercel\/insights|hotjar/i.test(htmlTudo);
  add("medicao", med ? "ok" : "ruim", med ? "Há ferramenta de medição no código." : "Não achei ferramenta de medição no código da página.", "Instalar o Google Analytics 4 e medir os cliques no WhatsApp.");
  const priv = /privacidade|\blgpd\b/.test(T);
  add("privacidade", seVe(priv ? "ok" : "ruim"), priv ? "O site cita a privacidade." : nv("Não achei política de privacidade."), "Publicar a política e ligar no rodapé. O texto deve ser revisado pelo responsável da empresa.");
  const internas = new Set<string>(), base = new URL(c.inicial.url);
  $("a[href]").each((_, a) => { try { const u = new URL($(a).attr("href")!, base), cam = simples(decodeURIComponent(u.pathname)).replace(/\/$/, ""); if (u.hostname.replace(/^www\./, "") === base.hostname.replace(/^www\./, "") && cam && cam !== base.pathname.replace(/\/$/, "") && !/\.(pdf|jpe?g|png|webp)$|contato|sobre|quem-somos|privacidade|termos|blog|login|conta|carrinho|cart|faq|duvidas|wp-|obrigado|politica/.test(cam)) internas.add(cam); } catch { /* link quebrado */ } });
  add("paginas", seVe(internas.size >= 3 ? "ok" : internas.size ? "parcial" : "ruim"), nv(internas.size ? `${internas.size} ${internas.size === 1 ? "página interna que pode ser de serviço" : "páginas internas que podem ser de serviço"}.` : "A página inicial não leva para nenhuma página de serviço."), "Criar uma página para cada serviço principal, com serviço e cidade no título.");
  const h2 = $("h2,h3").length;
  add("secoes", seVe(h2 >= 4 ? "ok" : h2 >= 2 ? "parcial" : "ruim"), nv(`${h2} ${h2 === 1 ? "subtítulo" : "subtítulos"} na página inicial.`), "Usar H2 para cada assunto: serviços, como funciona, onde atende, dúvidas.");
  const sob = /quem somos|sobre nos|nossa historia|sobre a (empresa|clinica|loja)|nossa equipe/.test(T) || /href=["'][^"']*(sobre|quem-somos)/i.test(htmlTudo);
  add("sobre", seVe(sob ? "ok" : "ruim"), sob ? "Tem parte sobre a empresa." : nv("Não achei uma parte sobre a empresa."), "Criar a página Sobre, com história, responsáveis e registros profissionais.");
  return out;
}
const num2 = (n: number) => n.toFixed(1).replace(".", ",");

export function itemForaDoAr(msg: string): Item {
  return { id: "fora-do-ar", ...SITE["fora-do-ar"], status: "ruim", achado: msg, acao: "Conferir no navegador, depois domínio e hospedagem." };
}

/** Site de uma empresa da lista, resumido. */
export type ResumoSite = { estado: "sem" | "rede" | "fora" | "nao-lido" | "lido"; url: string; nota?: number; tipo?: string; falhas: string[]; aviso?: string };
const PAGAMENTO = /(pay|checkout|go)\.(hotmart|kiwify|eduzz|braip|ticto|cakto|perfectpay|monetizze)\.|(hotmart|kiwify|eduzz|braip|monetizze|ticto|cakto|perfectpay)\.com(\.br)?\/|mpago\.la|mercadopago\.com(\.br)?\/checkout|pag\.ae\/|buy\.stripe\.com/i;
const LOJA = /cdn\.shopify\.com|woocommerce|nuvemshop|tiendanube|lojaintegrada|vtexassets|tray\.com\.br|add-to-cart|adicionar ao carrinho/i;
/** Diz se é site com páginas, página única ou loja. Vazio quando o conteúdo não aparece sem JavaScript. */
export function tipoDePagina(c: Coleta, itens: Item[]): string {
  if (LOJA.test(c.inicial.html)) return "Loja virtual";
  if (PAGAMENTO.test(c.inicial.html)) return "Página de vendas com link de pagamento";
  const p = itens.find((i) => i.id === "paginas")?.status;
  return !p || p === "conferir" ? "" : p === "ruim" ? "Página única" : "Site com várias páginas";
}
export function resumir(c: Coleta, p: Perfil): ResumoSite {
  const todos = itensSite(c, p), vistos = todos.filter((i) => i.status !== "conferir"), vazio = todos.find((i) => i.id === "conteudo")?.status === "conferir";
  return { estado: "lido", url: c.inicial.url, nota: notaGeral(vistos), tipo: tipoDePagina(c, todos), falhas: prioridades(vistos).slice(0, 4).map((i) => i.cliente.titulo), ...(vazio ? { aviso: "A página é montada por JavaScript e a leitura foi parcial. Confira no navegador." } : {}) };
}
/** Lê o site de uma empresa. Nunca falha: quando não dá para ler, diz por quê. */
export async function lerSite(link: string, p: Perfil, coleta = coletar): Promise<ResumoSite> {
  if (!link.trim()) return { estado: "sem", url: "", falhas: [] };
  let url: string; try { url = normalizarSite(link); } catch { return { estado: "nao-lido", url: "", falhas: [], aviso: "O endereço do site no perfil é inválido." }; }
  if (ehRede(url)) return { estado: "rede", url, falhas: [] };
  try { return resumir(await coleta(url), p); }
  catch (e) { const conhecido = e instanceof ErroSite; return { estado: conhecido && e.foraDoAr ? "fora" : "nao-lido", url, falhas: [], aviso: conhecido ? e.message : "Não consegui ler o site." }; }
}
