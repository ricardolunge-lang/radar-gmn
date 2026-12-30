const ABAS = [["/", "Análise"], ["/captacao", "Captação"], ["/robo", "Robô"], ["/quadro", "Meu quadro"], ["/proposta", "Proposta"], ["/demanda", "Buscas"], ["/resultados", "Resultados"], ["/extensao", "Extensão"]] as const;
export const Menu = ({ aba }: { aba: (typeof ABAS)[number][0] }) => <header className="nao-imprime topo">
  <div className="logo">Análise <span>Braza</span></div>
  <nav className="menu">{ABAS.map(([u, t]) => <a key={u} href={u} className={aba === u ? "on" : ""} aria-current={aba === u ? "page" : undefined}>{t}</a>)}</nav></header>;
