<script setup>
// Trechos de uma linha do resumo: texto comum, **negrito** e `código` (ver nucleo/markdown.js).
defineProps({ partes: { type: Array, required: true } });
</script>

<template>
  <template v-for="(p, i) in partes" :key="i">
    <strong v-if="p.negrito"><code v-if="p.codigo">{{ p.texto }}</code><template v-else>{{ p.texto }}</template></strong>
    <code v-else-if="p.codigo">{{ p.texto }}</code>
    <template v-else>{{ p.texto }}</template>
  </template>
</template>
