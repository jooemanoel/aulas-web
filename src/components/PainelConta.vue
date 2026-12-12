<script setup>
// Janela da conta: entrar ou sair, situação da sincronização, atualizar a lista e versão do app.
import { computed } from "vue";

const props = defineProps({
  usuario: { type: Object, default: null },
  sincronizacao: { type: Object, required: true },
  atualizando: { type: Boolean, default: false },
});
defineEmits(["entrar", "sair", "sincronizar", "atualizar"]);

const versao = __VERSAO__;
const situacao = computed(
  () =>
    ({
      sincronizando: "Sincronizando o progresso…",
      pendente: "Sem conexão: o progresso fica neste navegador e é enviado depois.",
      erro: `Não foi possível sincronizar: ${props.sincronizacao.mensagem}`,
    })[props.sincronizacao.estado] ?? "Progresso sincronizado com a conta."
);
</script>

<template>
  <div class="painel-conta">
    <template v-if="usuario">
      <p class="nome-conta">{{ usuario.nome }}</p>
      <p class="detalhe" role="status">{{ situacao }}</p>
      <div class="acoes">
        <button class="botao-pilula secundario" :disabled="sincronizacao.estado === 'sincronizando'" @click="$emit('sincronizar')">
          Sincronizar agora
        </button>
        <button class="botao-pilula secundario" @click="$emit('sair')">Sair</button>
      </div>
      <p class="detalhe">Sair vale para todos os seus apps neste navegador. O progresso continua guardado aqui.</p>
    </template>
    <template v-else>
      <p class="nome-conta">Sem conta</p>
      <p class="detalhe">O progresso fica só neste navegador. Entre para continuar de onde parou em outro aparelho.</p>
      <div class="acoes"><button class="botao-pilula principal" @click="$emit('entrar')">Entrar</button></div>
    </template>

    <div class="rodape-conta">
      <button class="botao-pilula texto" :disabled="atualizando" @click="$emit('atualizar')">
        {{ atualizando ? "Atualizando…" : "Atualizar lista de aulas" }}
      </button>
      <span class="detalhe">Versão {{ versao }}</span>
    </div>
  </div>
</template>
