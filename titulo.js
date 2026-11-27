const telaTitulo = document.getElementById("tela-titulo");
const telaJogo = document.getElementById("tela-jogo");
const botaoComecar = document.getElementById("botao-comecar");

function posicionarDepoisDoLayout() {
  if (typeof posicionarNasExtremidades === "function") {
    posicionarNasExtremidades();
  }
}

function iniciarPartida() {
  if (telaJogo) {
    telaJogo.classList.remove("escondida");
  }

  posicionarDepoisDoLayout();
  window.requestAnimationFrame(() => {
    posicionarDepoisDoLayout();
    if (typeof reiniciarJogo === "function") {
      reiniciarJogo();
    }
    if (typeof jogoIniciado !== "undefined") {
      jogoIniciado = true;
    }
  });

  if (telaTitulo) {
    telaTitulo.classList.add("saindo");
    window.setTimeout(() => {
      telaTitulo.classList.add("escondida");
      telaTitulo.classList.remove("saindo");
      posicionarDepoisDoLayout();
    }, 280);
  }

  if (botaoComecar) {
    botaoComecar.blur();
  }
}

function voltarAoTitulo() {
  if (typeof jogoIniciado !== "undefined") {
    jogoIniciado = false;
  }

  if (telaJogo) {
    telaJogo.classList.add("escondida");
  }

  if (telaTitulo) {
    telaTitulo.classList.remove("escondida", "saindo");
  }
}

if (botaoComecar) {
  botaoComecar.addEventListener("click", iniciarPartida);
}

document.addEventListener("keydown", (evento) => {
  const tecla = evento.key.toLowerCase();

  if (tecla === "escape") {
    voltarAoTitulo();
    return;
  }

  const tituloVisivel = telaTitulo && !telaTitulo.classList.contains("escondida");
  if (tituloVisivel && (tecla === "enter" || tecla === " ")) {
    evento.preventDefault();
    iniciarPartida();
  }
});