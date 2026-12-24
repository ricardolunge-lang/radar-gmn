import { Menu } from "@/componentes/menu";
import "@/componentes/analise.css";
import "@/componentes/quadro.css";
export default function Extensao() {
  return <main className="wrap analise"><Menu aba="/extensao" /><article className="passos-ext"><h1>Extensão para o Chrome</h1>
    <p>Lê a empresa aberta no Google Maps e manda para a análise. Também guarda a lista de uma pesquisa na Captação. Funciona no computador.</p>
    <p><a className="btn" href="/analise-braza.zip" download>Baixar a extensão</a></p>
    <h2>Instalar</h2><ol><li>Extraia o arquivo baixado: botão direito, Extrair tudo.</li><li>Guarde a pasta num lugar fixo, como Documentos. Se ela sair de lá, a extensão para.</li><li>No Chrome, abra <code>chrome://extensions</code>.</li><li>Ligue o Modo do desenvolvedor, no canto de cima.</li><li>Clique em Carregar sem compactação e escolha a pasta <code>analise-braza</code>.</li><li>No quebra-cabeça ao lado do endereço, fixe a Análise Braza.</li></ol>
    <h2>Analisar uma empresa</h2><ol><li>Abra a empresa no Google Maps e espere carregar.</li><li>Clique no ícone da extensão e em Abrir análise completa.</li></ol>
    <h2>Captar um nicho</h2><ol><li>Pesquise no Maps, como "dentista em Barra Velha", e role a lista.</li><li>Clique no ícone e em Guardar em Captação.</li></ol></article></main>;
}
