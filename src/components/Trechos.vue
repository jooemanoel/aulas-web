<script setup>
// Trechos de uma linha: texto comum, **negrito**, *itálico*, `código` e [links](https://...) (ver nucleo/markdown.js).
defineProps({ partes: { type: Array, required: true } });
</script>

<template>
  <template v-for="(p, i) in partes" :key="i">
    <a v-if="p.link" :href="p.link" target="_blank" rel="noopener" :class="{ negrito: p.negrito, italico: p.italico }"
      ><code v-if="p.codigo">{{ p.texto }}</code><template v-else>{{ p.texto }}</template></a
    >
    <span v-else-if="p.negrito || p.italico" :class="{ negrito: p.negrito, italico: p.italico }"
      ><code v-if="p.codigo">{{ p.texto }}</code><template v-else>{{ p.texto }}</template></span
    >
    <code v-else-if="p.codigo">{{ p.texto }}</code>
    <template v-else>{{ p.texto }}</template>
  </template>
</template>
