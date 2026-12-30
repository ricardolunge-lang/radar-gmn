import { avisar } from "./avisos";
import { alterar, ler, lerArq } from "./guarda";
import type { Quadro } from "./quadro";
import { diaDe, foneDe, INICIAL, PARADOS, recadoDoDia, restantes, trabalhar, type Robo } from "./robo";
import { chaveSerper, lista, paraAchado } from "./serper";
import { lerSite } from "./site";
export const ARQ = "robo.json";
export const lerRobo = async () => (await lerArq<Robo>(ARQ, INICIAL)).dado;
export const mudarRobo = (f: (r: Robo) => Robo | null) => alterar<Robo>(ARQ, INICIAL, f);
/** Quem já é lead ou cliente não volta na lista do robô. */
export const conhecidos = (q: Quadro) => ({ ids: [...(q.leads ?? []).map((l) => l.id), ...q.empresas.map((e) => e.id)], fones: [...(q.leads ?? []).map((l) => l.tel), ...q.empresas.map((e) => e.tel ?? "")].map(foneDe).filter(Boolean) });
const LIGAR = "Falta ligar o Serper na página Usar no celular.", OCUPADO = 3 * 60e3, FOLEGO = 30e3;
/** Uma rodada. No horário marcado roda só uma vez por dia; no botão, sempre que o Ricardo pedir. */
export async function rodar(noHorario: boolean): Promise<string> {
  const dia = diaDe(), t0 = Date.now(); let minha = false;
  const r = await mudarRobo((x) => { minha = false; if (Date.now() - x.rodando < OCUPADO || (noHorario && (!x.ligado || x.dia === dia))) return null; minha = true; return { ...x, rodando: t0, dia: noHorario ? dia : x.dia }; });
  if (!minha) return "";
  const fim = async (recado: string, muda: (x: Robo) => Robo = (x) => x, novos = 0, consultas = 0) => {
    await mudarRobo((x) => { const y = muda(x), mes = dia.slice(0, 7); return { ...y, rodando: 0, ultimo: { em: new Date().toISOString(), novos, consultas, recado }, gasto: { mes, n: (y.gasto.mes === mes ? y.gasto.n : 0) + consultas } }; });
    // o mesmo recado sem novidade não toca o aparelho todo dia
    if (noHorario && (novos || recado !== r.ultimo?.recado)) await avisar(novos ? "Lista do dia pronta" : "Robô de prospecção", recado);
    return recado;
  };
  try {
    if (r.lista.length >= PARADOS) return await fim(`Há ${r.lista.length} empresas esperando você. O robô volta a buscar quando a lista baixar de ${PARADOS}.`);
    const chave = await chaveSerper(); if (!chave) return await fim(LIGAR);
    const c = conhecidos((await ler()).quadro);
    const d = await trabalhar(r, c.ids, c.fones, dia, { buscar: async (q) => (await lista(chave, q)).map(paraAchado), lerSite, tempo: () => Date.now() - t0 < FOLEGO });
    const depois = { ...r, vistos: [...r.vistos, ...d.vistos], fones: [...r.fones, ...d.fones] }, acabou = d.alvos.every((v) => v.fim && !restantes(v, depois, c.ids, c.fones));
    return await fim(recadoDoDia(d.novas.length, acabou, d.erro), (x) => ({
      // a pessoa pode ter mexido na lista ou nos alvos enquanto o robô trabalhava
      ...x, alvos: x.alvos.map((v) => d.alvos.find((n) => n.nicho === v.nicho && n.cidade === v.cidade) ?? v), lista: [...x.lista, ...d.novas],
      vistos: [...new Set([...x.vistos, ...d.vistos])].slice(-6000), fones: [...new Set([...x.fones, ...d.fones])].slice(-6000),
    }), d.novas.length, d.consultas);
  } catch (e) { console.error("Robô", e); return await fim("O robô não conseguiu terminar. Tente de novo mais tarde."); }
}
