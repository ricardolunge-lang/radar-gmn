import { faixaPos, LADO, resumoGrade, type Grade } from "@/lib/grade";
export function GradeVista({ g, titulo }: { g: Grade; titulo?: string }) {
  const r = resumoGrade(g), meio = (LADO * LADO - 1) / 2;
  const km = (n: number) => String(n).replace(".", ",");
  return <figure className="grade">
    {titulo && <figcaption>{titulo}</figcaption>}
    <span className="rumo">Norte</span>
    <div className="mapa" role="img" aria-label={`Entre os 3 primeiros em ${r.top3} de ${r.total} pontos, entre os 10 primeiros em ${r.top10}, fora dos 20 primeiros em ${r.fora}.`}>
      {g.pos.map((p, i) => <span key={i} className={`pt ${faixaPos(p)}${i === meio ? " aqui" : ""}`}>{p || "20+"}</span>)}
    </div>
    <span className="rumo">Sul</span>
    <p>Entre os 3 primeiros em <b>{r.top3} de {r.total}</b> pontos. Entre os 10 primeiros em <b>{r.top10}</b>.</p>
    <small>Um ponto a cada {km(g.espaco)} km. O do meio, com contorno, é a empresa.</small>
  </figure>;
}
export const Legenda = () => <div className="legenda"><span><i className="pt topo" />1 a 3</span><span><i className="pt meio" />4 a 10</span><span><i className="pt baixo" />11 a 20</span><span><i className="pt fora" />fora dos 20</span></div>;
