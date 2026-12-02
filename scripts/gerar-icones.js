// Gera os ícones do PWA a partir do símbolo "headphones" do Material Symbols (Google).
// Fonte: https://fonts.google.com/icons?selected=Material+Symbols+Rounded:headphones:FILL@1
// Uso: npm run icones   (grava em public/, que o Vite copia para o build)
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const COR_FUNDO = "#2f5bd3"; // mesma cor de destaque do estilo.css
const COR_SIMBOLO = "#ffffff";

// Desenho original do símbolo (viewBox 0 -960 960 960).
const SIMBOLO =
  "M360-120H200q-33 0-56.5-23.5T120-200v-280q0-75 28.5-140.5t77-114q48.5-48.5 114-77T480-840q75 0 140.5 28.5t114 77q48.5 48.5 77 114T840-480v280q0 33-23.5 56.5T760-120H600v-320h160v-40q0-117-81.5-198.5T480-760q-117 0-198.5 81.5T200-480v40h160v320Z";

/**
 * Monta o SVG do ícone: fundo colorido com o símbolo branco centralizado.
 * @param tamanho      lado do ícone em pixels
 * @param proporcao    fração do lado ocupada pelo símbolo
 * @param cantos       raio dos cantos (0 = quadrado, para ícones "maskable")
 */
function montarSvg(tamanho, proporcao, cantos) {
  const lado = tamanho * proporcao;
  const margem = (tamanho - lado) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tamanho}" height="${tamanho}" viewBox="0 0 ${tamanho} ${tamanho}">
  <rect width="${tamanho}" height="${tamanho}" rx="${cantos}" fill="${COR_FUNDO}"/>
  <svg x="${margem}" y="${margem}" width="${lado}" height="${lado}" viewBox="0 -960 960 960">
    <path d="${SIMBOLO}" fill="${COR_SIMBOLO}"/>
  </svg>
</svg>`;
}

async function gerarPng(arquivo, svg) {
  await sharp(Buffer.from(svg)).png().toFile(arquivo);
  console.log("gerado:", arquivo);
}

mkdirSync("public/icones", { recursive: true });

// Ícone da aba do navegador (vetorial, cantos arredondados).
writeFileSync("public/favicon.svg", montarSvg(64, 0.72, 14));
console.log("gerado: public/favicon.svg");

// Ícones "any": usados como estão, com cantos arredondados.
await gerarPng("public/icones/icone-192.png", montarSvg(192, 0.62, 42));
await gerarPng("public/icones/icone-512.png", montarSvg(512, 0.62, 112));

// Ícone "maskable": o Android recorta no formato do aparelho (círculo, gota...).
// Fundo sem cantos e símbolo menor, dentro da "zona segura" central de 80%.
await gerarPng("public/icones/icone-maskable-512.png", montarSvg(512, 0.5, 0));

// iOS: o próprio sistema arredonda os cantos; tamanho padrão de 180 px.
await gerarPng("public/icones/apple-touch-icon.png", montarSvg(180, 0.58, 0));
