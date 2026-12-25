import { Menu } from "@/componentes/menu";
import "@/componentes/analise.css";
import "@/componentes/quadro.css";
export default function Extensao() {
  return <main className="wrap analise"><Menu aba="/extensao" /><article className="passos-ext"><h1>Extensão para o Chrome</h1>
    <p>Lê o perfil inteiro sozinha: categorias, descrição, serviços, fotos, postagens, avaliações com e sem resposta, redes sociais e concorrentes. Funciona no computador, com o Chrome aberto.</p>
    <p><a className="btn" href="/analise-braza.zip" download>Baixar a extensão</a></p>
    <h2>Instalar</h2><ol><li>Extraia o arquivo baixado: botão direito, Extrair tudo.</li><li>Guarde a pasta num lugar fixo, como Documentos. Se ela sair de lá, a extensão para.</li><li>No Chrome, abra <code>chrome://extensions</code>.</li><li>Ligue o Modo do desenvolvedor, no canto de cima.</li><li>Clique em Carregar sem compactação e escolha a pasta <code>analise-braza</code>.</li><li>No quebra-cabeça ao lado do endereço, fixe a Análise Braza.</li></ol>
    <h2>Já tinha a versão antiga?</h2><ol><li>Baixe de novo e troque os arquivos na mesma pasta.</li><li>Em <code>chrome://extensions</code>, clique na setinha de atualizar da Análise Braza.</li><li>Recarregue esta página.</li></ol>
    <h2>Usar</h2><ol><li>Na aba Análise, digite a empresa e a cidade. Ou abra a empresa no Maps e clique no ícone.</li><li>Na aba Captação, busque um nicho e mande ler todos os perfis.</li><li>Enquanto ela lê, uma aba do Google abre e fecha sozinha. Deixe trabalhar.</li></ol>
    <h2>Se o Google pedir uma verificação</h2><p>Acontece quando há muitas leituras seguidas. Resolva no Google Maps, espere alguns minutos e continue. Ler até 40 perfis por vez ajuda a evitar.</p></article></main>;
}
