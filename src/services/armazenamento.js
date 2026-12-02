// localStorage com o prefixo do app. A origem jooemanoel.github.io é dividida por todos os
// apps web, então tudo daqui leva "aulas:" na chave. Falhas (modo privado, cota) não quebram o app.
const PREFIXO = "aulas:";

export function lerLocal(chave, padrao = null) {
  try {
    const valor = localStorage.getItem(PREFIXO + chave);
    return valor == null ? padrao : JSON.parse(valor);
  } catch {
    return padrao;
  }
}

export function gravarLocal(chave, valor) {
  try {
    localStorage.setItem(PREFIXO + chave, JSON.stringify(valor));
  } catch {
    // fica só na memória
  }
}

export function apagarLocal(chave) {
  try {
    localStorage.removeItem(PREFIXO + chave);
  } catch {
    // nada a fazer
  }
}
