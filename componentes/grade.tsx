import { explicarGrade, faixaPos, LADO, pontos, regioes, type Grade } from "@/lib/grade";
import { recorte } from "@/lib/mapa";
export function GradeVista({ g, titulo }: { g: Grade; titulo?: string }) {
  const meio = (LADO * LADO - 1) / 2, km = String(g.espaco).replace(".", ","), frase = explicarGrade(g);
  const m = g.lat !== undefined && g.lng !== undefined ? recorte(g.lat, g.lng, g.espaco, pontos(g.lat, g.lng, g.espaco)) : null;
  const bola = (p: number, i: number) => (g.agua?.includes(i) ? null : <span key={i} className={`pt ${faixaPos(p)}${i === meio ? " aqui" : ""}`} style={m ? { left: `${m.pts[i].x}%`, top: `${m.pts[i].y}%` } : undefined}>{p ? `${p}º` : "20+"}</span>);
  return <figure className="grade">
    {titulo && <figcaption>{titulo}</figcaption>}
    <p className="frase">{frase}</p>
    {m ? <div className="mapa ruas" role="img" aria-label={`Mapa da região. ${frase}`}>
      {m.tiles.map((t) => <img key={t.src} src={t.src} alt="" draggable={false} style={{ left: `${t.x}%`, top: `${t.y}%`, width: `${m.tam + 0.1}%`, height: `${m.tam + 0.1}%` }} />)}
      <i className="veu" />{g.pos.map(bola)}
      <span className="etq" style={{ left: `${m.pts[meio].x}%`, top: `${m.pts[meio].y}%` }}>A empresa</span>
      <a className="credito" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
    </div> : <div className="mapa" role="img" aria-label={frase}>{g.pos.map((p, i) => bola(p, i) ?? <span key={i} />)}</div>}
    <small>Cada bolinha é um lugar da cidade, a {km} km da próxima. O número é a posição da empresa para quem pesquisa ali.{g.agua?.length ? " Pontos na água não contam." : ""}</small>
  </figure>;
}
export const Legenda = () => <div className="legenda"><span><i className="pt topo" />1º ao 3º, ótimo</span><span><i className="pt meio" />4º ao 10º, dá para melhorar</span><span><i className="pt baixo" />11º ao 20º, pouca gente vê</span><span><i className="pt fora" />fora dos 20</span></div>;
/** O mapa em palavras, região por região. */
export const Regioes = ({ g }: { g: Grade }) => <table className="regioes"><thead><tr><th>Região</th><th>Melhor posição</th><th>Pontos entre os 3 primeiros</th></tr></thead><tbody>
  {regioes(g).map((r) => <tr key={r.nome}><td>{r.nome}</td><td>{r.melhor ? `${r.melhor}º` : "Fora dos 20"}</td><td>{r.top3} de {r.total}</td></tr>)}</tbody></table>;
