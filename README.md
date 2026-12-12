# Aulas (web)

Versão para navegador do app **Aulas** ([aulas-mobile](https://github.com/jooemanoel/aulas-mobile)), em Vue.js.
Publicada no GitHub Pages: <https://jooemanoel.github.io/aulas-web/>

- Visual no modelo do app da Bíblia: a barra de cima escolhe **curso**, **disciplina** e **aula**, e a de baixo tem
  tamanho do texto, tema, busca e aula anterior/próxima. O app abre direto na última aula do curso.
- "Curso" é o que o conteúdo chama de concurso: vale também para conhecimentos gerais e para a escola (categoria, sigla e
  numeração simples vêm do `concurso.json`, ver o README do aulas-conteudo).
- O ícone à direita da barra de cima abre a conta: entrar, sair, sincronização e "Atualizar lista de aulas".
- Player com ±15/30 s, barra de posição, velocidade de 0,8x a 2x, teclas de mídia e tela de bloqueio (Media Session).
- Texto da aula e resumo.
- **Busca** nas aulas do curso aberto (lupa ou tecla `/`): ignora acentos e maiúsculas, e acha números nas duas formas
  ("lei 8.112" acha "Lei oito mil cento e doze", como está nos roteiros). Tocar no trecho abre a aula nele.
- **Conta opcional** (a conta única, a mesma dos outros apps): o progresso é sincronizado pela
  [aulas-api](https://github.com/jooemanoel/aulas-api) com o app do celular. Sem conta, fica neste navegador.

## De onde vem o conteúdo

Do repositório [aulas-conteudo](https://github.com/jooemanoel/aulas-conteudo):

- `concursos.json`, catálogos, roteiros e resumos: GitHub Pages (tem CORS).
- MP3: release `aulas-<concurso>`. O asset da release não tem CORS, mas o `<audio>` toca mesmo assim, e a
  release aceita pedidos por trecho (dá para avançar). O web só faz streaming: **não baixa áudios para ouvir offline**
  (isso fica com o app do celular).
- A release redireciona para um endereço assinado que vence em cerca de 1 hora. Se o áudio falhar depois de uma
  pausa longa, o player recarrega e volta para onde estava (`src/composables/useReprodutor.js`).

O service worker (`public/sw.js`) busca o conteúdo **na rede primeiro**: ele fica na mesma origem
(`jooemanoel.github.io`), mas muda a cada publicação. A exceção são os textos das aulas, cujo endereço leva o hash (`?v=`): ficam
guardados depois de conferidos. A busca não tem índice pronto: baixa os textos do curso (cerca de 1 MB na CGU) e
indexa no navegador, então procura exatamente no que está na tela. Os resumos não entram nela.

## Código compartilhado com o mobile

`src/nucleo/` é cópia do `aulas-mobile/src/nucleo/` (funções puras, com os mesmos testes em `test/`):
`conteudo.js` (endereços e preparo do catálogo), `navegacao.js` (curso, disciplina e aula; ainda só no web), `sincronia.js` (mescla do progresso), `formatos.js`, `markdown.js`, e `busca.js` com `numeros.js` (ainda só no web).
Ao mudar um deles, copie para o outro projeto.

## Rodar

```sh
npm install
npm run dev     # usa os servidores de produção (ou os do .env, ver .env.example)
npm test
npm run build   # gera docs/, publicada pelo GitHub Pages (branch main, pasta /docs)
```

Para publicar: `npm run build`, commit da pasta `docs/` e push.
