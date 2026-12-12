<script setup>
// Markdown simples (ver nucleo/markdown.js, o mesmo parser do app): o resumo da aula e a aula em texto formatado.
import { computed } from "vue";
import { blocosMarkdown } from "../nucleo/markdown.js";
import Trechos from "./Trechos.vue";

const props = defineProps({ markdown: { type: String, required: true } });

// Cada elemento leva o número do bloco (data-bloco), para a busca rolar até ele (ver nucleo/busca.js).
// Itens seguidos viram uma lista só (numerada ou não); citações seguidas, um quadro só.
const grupos = computed(() => {
  const saida = [];
  for (const [n, bloco] of blocosMarkdown(props.markdown).entries()) {
    const b = { ...bloco, n };
    const ultimo = saida.at(-1);
    if (b.tipo === "item") {
      const tipo = b.numero && b.nivel === 1 ? "numerada" : "lista";
      if (ultimo?.tipo === tipo || (ultimo?.tipo === "numerada" && b.nivel === 2)) ultimo.itens.push(b);
      else saida.push({ tipo, inicio: Number(b.numero) || 1, itens: [b] });
    } else if (b.tipo === "citacao" && ultimo?.tipo === "quadro") ultimo.paragrafos.push(b);
    else if (b.tipo === "citacao") saida.push({ tipo: "quadro", paragrafos: [b] });
    else saida.push(b);
  }
  return saida;
});
</script>

<template>
  <div class="resumo">
    <template v-for="(g, i) in grupos" :key="i">
      <component :is="`h${g.nivel + 1}`" v-if="g.tipo === 'titulo'" :data-bloco="g.n">
        <Trechos :partes="g.partes" />
      </component>
      <component :is="g.tipo === 'numerada' ? 'ol' : 'ul'" v-else-if="g.tipo === 'lista' || g.tipo === 'numerada'" :start="g.tipo === 'numerada' ? g.inicio : undefined">
        <li v-for="(item, k) in g.itens" :key="k" :data-bloco="item.n" :class="{ 'nivel-2': item.nivel === 2 }">
          <Trechos :partes="item.partes" />
        </li>
      </component>
      <blockquote v-else-if="g.tipo === 'quadro'">
        <p v-for="(p, k) in g.paragrafos" :key="k" :data-bloco="p.n"><Trechos :partes="p.partes" /></p>
      </blockquote>
      <hr v-else-if="g.tipo === 'separador'" />
      <pre v-else-if="g.tipo === 'codigo'" class="codigo" :data-bloco="g.n"><code>{{ g.texto }}</code></pre>
      <div v-else-if="g.tipo === 'tabela'" class="tabela">
        <table>
          <thead>
            <tr :data-bloco="`${g.n}.0`"><th v-for="(c, k) in g.cabecalho" :key="k"><Trechos :partes="c" /></th></tr>
          </thead>
          <tbody>
            <tr v-for="(linha, j) in g.linhas" :key="j" :data-bloco="`${g.n}.${j + 1}`">
              <td v-for="(c, k) in linha" :key="k"><Trechos :partes="c" /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else :data-bloco="g.n">
        <Trechos :partes="g.partes" />
      </p>
    </template>
  </div>
</template>
