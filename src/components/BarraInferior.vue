<script setup>
// Barra inferior, no modelo do app da Bíblia: tamanho do texto, tema, busca e aula anterior/próxima.
import Icone from "./Icone.vue";
import { rotuloItem } from "../nucleo/formatos.js";
import { FONTE_MAX, FONTE_MIN, alternarTema, aumentarFonte, diminuirFonte, tamanhoFonte, tema } from "../composables/usePreferencias.js";

defineProps({
  anterior: { type: Object, default: null },
  proxima: { type: Object, default: null },
});
defineEmits(["abrir", "buscar"]);

const nome = (aula) => `${rotuloItem(aula)} · ${aula.titulo}`;
</script>

<template>
  <footer class="barra barra-inferior">
    <div class="grupo">
      <button class="botao-icone" :disabled="tamanhoFonte <= FONTE_MIN" aria-label="Diminuir texto" title="Diminuir texto" @click="diminuirFonte">
        <Icone nome="fonteMenor" />
      </button>
      <button class="botao-icone" :disabled="tamanhoFonte >= FONTE_MAX" aria-label="Aumentar texto" title="Aumentar texto" @click="aumentarFonte">
        <Icone nome="fonteMaior" />
      </button>
    </div>
    <div class="grupo">
      <button
        class="botao-icone"
        :aria-label="tema === 'escuro' ? 'Usar tema claro' : 'Usar tema escuro'"
        :title="tema === 'escuro' ? 'Tema claro' : 'Tema escuro'"
        @click="alternarTema"
      >
        <Icone :nome="tema === 'escuro' ? 'temaClaro' : 'temaEscuro'" />
      </button>
      <button class="botao-icone" aria-label="Buscar nas aulas" title="Buscar nas aulas (/)" @click="$emit('buscar')">
        <Icone nome="buscar" />
      </button>
    </div>
    <div class="grupo">
      <button
        class="botao-icone"
        :disabled="!anterior"
        :aria-label="anterior ? `Anterior: ${nome(anterior)}` : 'Aula anterior'"
        :title="anterior ? nome(anterior) : ''"
        @click="$emit('abrir', anterior)"
      >
        <Icone nome="anterior" />
      </button>
      <button
        class="botao-icone"
        :disabled="!proxima"
        :aria-label="proxima ? `Próxima: ${nome(proxima)}` : 'Próxima aula'"
        :title="proxima ? nome(proxima) : ''"
        @click="$emit('abrir', proxima)"
      >
        <Icone nome="seguinte" />
      </button>
    </div>
  </footer>
</template>
