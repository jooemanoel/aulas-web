<script setup>
// Resumo da aula em Markdown simples (ver nucleo/markdown.js, o mesmo parser do app).
import { computed } from "vue";
import { blocosMarkdown } from "../nucleo/markdown.js";
import Trechos from "./Trechos.vue";

const props = defineProps({ markdown: { type: String, required: true } });

// Itens seguidos viram uma lista só.
const grupos = computed(() => {
  const saida = [];
  for (const b of blocosMarkdown(props.markdown)) {
    if (b.tipo === "item" && saida.at(-1)?.tipo === "lista") saida.at(-1).itens.push(b);
    else if (b.tipo === "item") saida.push({ tipo: "lista", itens: [b] });
    else saida.push(b);
  }
  return saida;
});
</script>

<template>
  <div class="resumo">
    <template v-for="(g, i) in grupos" :key="i">
      <component :is="`h${g.nivel + 1}`" v-if="g.tipo === 'titulo'">
        <Trechos :partes="g.partes" />
      </component>
      <ul v-else-if="g.tipo === 'lista'">
        <li v-for="(item, k) in g.itens" :key="k" :class="{ 'nivel-2': item.nivel === 2 }">
          <Trechos :partes="item.partes" />
        </li>
      </ul>
      <p v-else>
        <Trechos :partes="g.partes" />
      </p>
    </template>
  </div>
</template>
