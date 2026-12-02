<script setup>
// Escolha do concurso. Aparece na primeira vez (se houver mais de um) e pelo "Trocar".
// A escolha vai para o progresso (concurso) e é sincronizada com a conta.
defineProps({
  concursos: { type: Array, required: true },
  atual: { type: String, default: null },
});
defineEmits(["escolher"]);
</script>

<template>
  <section>
    <div class="titulo-escolha">
      <h2>Escolha o concurso</h2>
      <span class="detalhe">O progresso de cada concurso é mantido.</span>
    </div>
    <p v-if="!concursos.length" class="aviso">Buscando a lista de concursos…</p>
    <ul class="aulas">
      <li v-for="c in concursos" :key="c.id">
        <button class="item-aula opcao-concurso" :class="{ atual: c.id === atual }" @click="$emit('escolher', c.id)">
          <span class="corpo">
            <span class="titulo-aula">{{ c.nome }}</span>
            <span v-if="c.cargo" class="detalhe">{{ c.cargo }}</span>
            <span class="detalhe">{{ [c.banca, `${c.totalAulas} aulas`].filter(Boolean).join(" · ") }}</span>
          </span>
          <span v-if="c.id === atual" class="contagem">atual</span>
        </button>
      </li>
    </ul>
  </section>
</template>
