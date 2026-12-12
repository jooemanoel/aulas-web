import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import pacote from "./package.json" with { type: "json" };

export default defineConfig({
  // O plugin do Vue permite usar componentes de arquivo único (.vue).
  plugins: [vue()],

  // Versão mostrada na janela da conta.
  define: { __VERSAO__: JSON.stringify(pacote.version) },

  // Caminhos relativos ("./assets/...") para funcionar no GitHub Pages,
  // que publica o site em https://<usuario>.github.io/<repositorio>/.
  base: "./",

  build: {
    // O GitHub Pages pode publicar a pasta /docs do branch principal.
    outDir: "docs",
  },
});
