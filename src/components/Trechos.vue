<script setup>
// Trechos de uma linha: texto comum, **negrito**, *itálico* e `código` (ver nucleo/markdown.js).
defineProps({ partes: { type: Array, required: true } });
</script>

<template>
  <template v-for="(p, i) in partes" :key="i">
    <span v-if="p.negrito || p.italico" :class="{ negrito: p.negrito, italico: p.italico }"
      ><code v-if="p.codigo">{{ p.texto }}</code><template v-else>{{ p.texto }}</template></span
    >
    <code v-else-if="p.codigo">{{ p.texto }}</code>
    <template v-else>{{ p.texto }}</template>
  </template>
</template>
