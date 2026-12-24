import { AREAS, notaArea, notaGeral, type Area, type Item } from "@/lib/analise";
export const LISTA = Object.keys(AREAS) as Area[];
export function Capa({ tipo, nome, linha, itens, marca, logo }: { tipo: string; nome: string; linha: string; itens: Item[]; marca?: string; logo?: string }) {
  const vistos = itens.filter((i) => i.status !== "conferir").length;
  return (
    <div className="capa">
      <div className="capa-topo"><span>{tipo}</span>{logo ? <img src={logo} alt={marca ?? ""} /> : marca && <b>{marca}</b>}</div>
      <h1>{nome}</h1><p>{linha}</p>
      <div className="notas">
        <div className="geral"><strong>{notaGeral(itens)}</strong><span>de 100<br />{vistos} itens analisados</span></div>
        <div className="barras">{LISTA.map((a) => { const n = notaArea(itens, a); return <div key={a}><span>{AREAS[a].nome}</span><i><em style={{ width: `${n ?? 0}%` }} /></i><b>{n ?? "sem dado"}</b></div>; })}</div>
      </div>
    </div>
  );
}
