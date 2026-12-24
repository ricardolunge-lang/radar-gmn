export const Menu = ({ aba }: { aba: "analise" | "quadro" }) => <header className="nao-imprime topo">
  <div className="logo">Análise <span>Braza</span></div>
  <nav className="menu"><a href="/" className={aba === "analise" ? "on" : ""}>Análise</a><a href="/quadro" className={aba === "quadro" ? "on" : ""}>Meu quadro</a></nav></header>;
