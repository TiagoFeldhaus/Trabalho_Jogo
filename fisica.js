const jogo = document.getElementById("jogo");
const statusEl = document.getElementById("status");

const CHAO = 56;
const LARGURA_JOGADOR = 48;
const ALTURA_JOGADOR = 70;
const MARGEM_LATERAL = 80;
const VELOCIDADE = 5.2;
const GRAVIDADE = 0.55;
const FORCA_PULO = 14;
const ALTURA_PLATAFORMA = 18;
const ALCANCE_SOCO = 42;
const EMPURRAO_BASE = 8;
const EMPURRAO_POR_PORCENTO = 0.55;
const EMPURRAO_VERTICAL_BASE = 3.2;
const EMPURRAO_VERTICAL_POR_PORCENTO = 0.07;
const DANO_SOCO = 10;
const PORCENTAGEM_MAXIMA = 999;
const DURACAO_SOCO = 14;
const ESPERA_SOCO = 18;
const ATRITO_EMPURRAO = 0.82;
const TEMPO_REVIVER_MS = 5000;
const PULOS_NO_AR = 1;
const VIDAS_INICIAIS = 3;

const DEFINICAO_PLATAFORMAS = [
  { xRel: 0.10, y: 138, wRel: 0.22 },
  { xRel: 0.68, y: 138, wRel: 0.22 },
  { xRel: 0.34, y: 228, wRel: 0.32 }
];

const teclas = {};
let jogoEncerrado = false;
let jogoIniciado = false;
let plataformas = [];

const jogador1 = {
  el: document.getElementById("jogador1"),
  nome: "Jogador 1",
  x: MARGEM_LATERAL,
  y: CHAO,
  vy: 0,
  vxEmpurrao: 0,
  noChao: true,
  pulosNoAr: PULOS_NO_AR,
  direcao: 1,
  atacando: false,
  framesAtaque: 0,
  esperaAtaque: 0,
  jaAcertou: false,
  morto: false,
  reviverEm: 0,
  porcentagem: 0,
  vidas: VIDAS_INICIAIS,
  eliminado: false,
  danoEl: document.getElementById("dano1"),
  vidasEl: document.getElementById("vidas1"),
  esquerda: "a",
  direita: "d",
  pulo: "w",
  soco: "g"
};

const jogador2 = {
  el: document.getElementById("jogador2"),
  nome: "Jogador 2",
  x: 0,
  y: CHAO,
  vy: 0,
  vxEmpurrao: 0,
  noChao: true,
  pulosNoAr: PULOS_NO_AR,
  direcao: -1,
  atacando: false,
  framesAtaque: 0,
  esperaAtaque: 0,
  jaAcertou: false,
  morto: false,
  reviverEm: 0,
  porcentagem: 0,
  vidas: VIDAS_INICIAIS,
  eliminado: false,
  danoEl: document.getElementById("dano2"),
  vidasEl: document.getElementById("vidas2"),
  esquerda: "arrowleft",
  direita: "arrowright",
  pulo: "arrowup",
  soco: "o"
};

function larguraDoJogo() {
  const largura = jogo ? jogo.clientWidth : 0;
  return largura > 0 ? largura : 800;
}

function posicaoInicialDireita() {
  return Math.max(0, larguraDoJogo() - LARGURA_JOGADOR - MARGEM_LATERAL);
}

function posicaoDoMeio() {
  return (larguraDoJogo() - LARGURA_JOGADOR) / 2;
}

function aplicarPosicaoNaTela(jogador) {
  if (!jogador.el) return;
  jogador.el.style.left = jogador.x + "px";
  jogador.el.style.right = "auto";
  jogador.el.style.bottom = jogador.y + "px";
  jogador.el.classList.toggle("virado", jogador.direcao < 0);
}

function posicionarNasExtremidades() {
  jogador1.x = MARGEM_LATERAL;
  jogador1.y = CHAO;
  jogador1.direcao = 1;
  jogador2.x = posicaoInicialDireita();
  jogador2.y = CHAO;
  jogador2.direcao = -1;
  aplicarPosicaoNaTela(jogador1);
  aplicarPosicaoNaTela(jogador2);
  atualizarLayoutPlataformas();
}

function criarPlataformas() {
  const container = document.getElementById("plataformas");
  if (!container) return;

  container.innerHTML = "";
  plataformas = DEFINICAO_PLATAFORMAS.map((def) => {
    const el = document.createElement("div");
    el.className = "plataforma";
    container.appendChild(el);
    return {
      xRel: def.xRel,
      y: def.y,
      wRel: def.wRel,
      el,
      esquerda: 0,
      direita: 0,
      fundo: def.y,
      topo: def.y + ALTURA_PLATAFORMA
    };
  });

  atualizarLayoutPlataformas();
}

function atualizarLayoutPlataformas() {
  const largura = larguraDoJogo();

  for (const plat of plataformas) {
    const w = Math.max(90, largura * plat.wRel);
    const x = Math.min(largura - w - 8, Math.max(8, largura * plat.xRel));
    plat.esquerda = x;
    plat.direita = x + w;
    plat.fundo = plat.y;
    plat.topo = plat.y + ALTURA_PLATAFORMA;

    if (!plat.el) continue;
    plat.el.style.left = x + "px";
    plat.el.style.bottom = plat.y + "px";
    plat.el.style.width = w + "px";
    plat.el.style.height = ALTURA_PLATAFORMA + "px";
  }
}

function sobrepoePlataforma(jogador, plat) {
  return jogador.x + LARGURA_JOGADOR > plat.esquerda && jogador.x < plat.direita;
}

function tentarPousarEmPlataforma(jogador, yAnterior) {
  if (jogador.vy > 0) return false;

  for (const plat of plataformas) {
    if (!sobrepoePlataforma(jogador, plat)) continue;
    if (yAnterior >= plat.topo && jogador.y <= plat.topo) {
      jogador.y = plat.topo;
      jogador.vy = 0;
      jogador.noChao = true;
      recarregarPuloNoAr(jogador);
      return true;
    }
  }

  return false;
}

function recarregarPuloNoAr(jogador) {
  jogador.pulosNoAr = PULOS_NO_AR;
}

function teclaDePulo(tecla) {
  return tecla === "w" || tecla === "arrowup";
}

function tentarPular(jogador) {
  if (!jogoIniciado || jogoEncerrado || jogador.morto || jogador.eliminado) return;

  if (jogador.noChao) {
    jogador.vy = FORCA_PULO;
    jogador.noChao = false;
    return;
  }

  if (jogador.pulosNoAr > 0) {
    jogador.vy = FORCA_PULO;
    jogador.pulosNoAr -= 1;
  }
}

function iniciarSoco(jogador) {
  if (jogoEncerrado || jogador.morto || jogador.eliminado || jogador.atacando || jogador.esperaAtaque > 0) return;
  jogador.atacando = true;
  jogador.framesAtaque = DURACAO_SOCO;
  jogador.esperaAtaque = ESPERA_SOCO;
  jogador.jaAcertou = false;
}

function saiuDaTela(jogador) {
  return jogador.x + LARGURA_JOGADOR < 0 || jogador.x > larguraDoJogo();
}

function matar(jogador) {
  if (jogador.morto || jogador.eliminado || jogoEncerrado) return;

  jogador.morto = true;
  jogador.atacando = false;
  jogador.framesAtaque = 0;
  jogador.esperaAtaque = 0;
  jogador.jaAcertou = false;
  jogador.vxEmpurrao = 0;
  jogador.vy = 0;
  jogador.el.classList.remove("atacando");
  jogador.el.classList.add("morto");

  if (jogador.vidas > 0) {
    jogador.vidas -= 1;
  }

  atualizarPlacar(jogador);

  if (jogador.vidas <= 0) {
    jogador.eliminado = true;
    jogador.reviverEm = 0;
    encerrarJogo(jogador === jogador1 ? jogador2 : jogador1);
    return;
  }

  jogador.reviverEm = Date.now() + TEMPO_REVIVER_MS;
}

function reviver(jogador) {
  const meio = posicaoDoMeio();
  jogador.x = jogador === jogador1 ? meio - 36 : meio + 36;
  jogador.y = CHAO;
  jogador.vy = 0;
  jogador.vxEmpurrao = 0;
  jogador.noChao = true;
  recarregarPuloNoAr(jogador);
  jogador.direcao = jogador === jogador1 ? 1 : -1;
  jogador.atacando = false;
  jogador.framesAtaque = 0;
  jogador.esperaAtaque = 0;
  jogador.jaAcertou = false;
  jogador.morto = false;
  jogador.reviverEm = 0;
  jogador.porcentagem = 0;
  jogador.el.classList.remove("morto", "atacando");
  jogador.el.classList.toggle("virado", jogador.direcao < 0);
  jogador.el.style.left = jogador.x + "px";
  jogador.el.style.bottom = jogador.y + "px";
  atualizarPlacar(jogador);
}

function classeDaPorcentagem(porcentagem) {
  if (porcentagem >= 150) return "critico";
  if (porcentagem >= 100) return "alto";
  if (porcentagem >= 50) return "medio";
  return "baixo";
}

function atualizarPlacar(jogador) {
  if (jogador.danoEl) {
    jogador.danoEl.textContent = Math.floor(jogador.porcentagem) + "%";
    jogador.danoEl.classList.remove("baixo", "medio", "alto", "critico");
    jogador.danoEl.classList.add(classeDaPorcentagem(jogador.porcentagem));
  }

  if (jogador.vidasEl) {
    jogador.vidasEl.textContent = "♥ ".repeat(jogador.vidas).trim() || "—";
    jogador.vidasEl.classList.toggle("sem-vidas", jogador.vidas <= 0);
  }
}

function encerrarJogo(vencedor) {
  if (jogoEncerrado) return;
  jogoEncerrado = true;
  if (statusEl) {
    statusEl.textContent = vencedor.nome + " venceu! Pressione R para jogar de novo.";
    statusEl.classList.add("visivel", "vencedor");
  }
}

function reiniciarJogo() {
  jogoEncerrado = false;
  if (statusEl) {
    statusEl.textContent = "";
    statusEl.classList.remove("visivel", "vencedor");
  }

  for (const jogador of [jogador1, jogador2]) {
    jogador.vy = 0;
    jogador.vxEmpurrao = 0;
    jogador.noChao = true;
    recarregarPuloNoAr(jogador);
    jogador.atacando = false;
    jogador.framesAtaque = 0;
    jogador.esperaAtaque = 0;
    jogador.jaAcertou = false;
    jogador.morto = false;
    jogador.eliminado = false;
    jogador.reviverEm = 0;
    jogador.porcentagem = 0;
    jogador.vidas = VIDAS_INICIAIS;
    jogador.el.classList.remove("morto", "atacando");
  }

  posicionarNasExtremidades();
  atualizarPlacar(jogador1);
  atualizarPlacar(jogador2);
}

function forcaDoEmpurrao(alvo) {
  return EMPURRAO_BASE + alvo.porcentagem * EMPURRAO_POR_PORCENTO;
}

function forcaVerticalDoEmpurrao(alvo) {
  return EMPURRAO_VERTICAL_BASE + alvo.porcentagem * EMPURRAO_VERTICAL_POR_PORCENTO;
}

function atualizarStatus() {
  if (jogoEncerrado) return;

  const agora = Date.now();
  const partes = [];

  for (const jogador of [jogador1, jogador2]) {
    if (!jogador.morto || jogador.eliminado) continue;
    const restante = Math.max(0, Math.ceil((jogador.reviverEm - agora) / 1000));
    partes.push(jogador.nome + " perdeu uma vida! Revive em " + restante + "s");
  }

  if (statusEl) {
    statusEl.textContent = partes.join("  •  ");
    statusEl.classList.toggle("visivel", partes.length > 0);
  }
}

document.addEventListener("keydown", (evento) => {
  const tecla = evento.key.toLowerCase();

  if (tecla === "r") {
    if (jogoIniciado) reiniciarJogo();
  }

  if (teclas[tecla]) return;
  teclas[tecla] = true;

  if (!jogoIniciado || jogoEncerrado) return;

  if (teclaDePulo(tecla) || tecla === "arrowleft" || tecla === "arrowright") {
    evento.preventDefault();
  }

  if (tecla === jogador1.pulo) tentarPular(jogador1);
  if (tecla === jogador2.pulo) tentarPular(jogador2);

  if (tecla === jogador1.soco) iniciarSoco(jogador1);
  if (tecla === jogador2.soco) iniciarSoco(jogador2);
});

document.addEventListener("keyup", (evento) => {
  teclas[evento.key.toLowerCase()] = false;
});

window.addEventListener("resize", () => {
  atualizarLayoutPlataformas();
  if (!jogador1.morto && !jogador1.eliminado) {
    jogador1.x = Math.max(0, Math.min(larguraDoJogo() - LARGURA_JOGADOR, jogador1.x));
  }
  if (!jogador2.morto && !jogador2.eliminado) {
    jogador2.x = Math.max(0, Math.min(larguraDoJogo() - LARGURA_JOGADOR, jogador2.x));
  }
});

function caixaDoSoco(jogador) {
  if (jogador.direcao >= 0) {
    return {
      esquerda: jogador.x + LARGURA_JOGADOR,
      direita: jogador.x + LARGURA_JOGADOR + ALCANCE_SOCO,
      baixo: jogador.y + 16,
      cima: jogador.y + ALTURA_JOGADOR - 8
    };
  }

  return {
    esquerda: jogador.x - ALCANCE_SOCO,
    direita: jogador.x,
    baixo: jogador.y + 16,
    cima: jogador.y + ALTURA_JOGADOR - 8
  };
}

function caixaDoJogador(jogador) {
  return {
    esquerda: jogador.x,
    direita: jogador.x + LARGURA_JOGADOR,
    baixo: jogador.y,
    cima: jogador.y + ALTURA_JOGADOR
  };
}

function colidem(a, b) {
  return a.esquerda < b.direita &&
    a.direita > b.esquerda &&
    a.baixo < b.cima &&
    a.cima > b.baixo;
}

function aplicarSoco(atacante, alvo) {
  if (jogoEncerrado || atacante.morto || alvo.morto || atacante.eliminado || alvo.eliminado) return;
  if (!atacante.atacando || atacante.jaAcertou) return;
  if (!colidem(caixaDoSoco(atacante), caixaDoJogador(alvo))) return;

  alvo.porcentagem = Math.min(PORCENTAGEM_MAXIMA, alvo.porcentagem + DANO_SOCO);
  alvo.vxEmpurrao = atacante.direcao * forcaDoEmpurrao(alvo);
  alvo.vy = forcaVerticalDoEmpurrao(alvo);
  alvo.noChao = false;
  atacante.jaAcertou = true;
  atualizarPlacar(alvo);
}

function atualizarAtaque(jogador) {
  if (jogador.atacando) {
    jogador.framesAtaque -= 1;
    if (jogador.framesAtaque <= 0) {
      jogador.atacando = false;
    }
  } else if (jogador.esperaAtaque > 0) {
    jogador.esperaAtaque -= 1;
  }

  jogador.el.classList.toggle("atacando", jogador.atacando);
  jogador.el.classList.toggle("virado", jogador.direcao < 0);
}

function atualizarJogador(jogador) {
  if (jogador.eliminado) return;

  if (jogador.morto) {
    if (!jogoEncerrado && jogador.reviverEm && Date.now() >= jogador.reviverEm) {
      reviver(jogador);
    }
    return;
  }

  let vx = jogador.vxEmpurrao;
  if (teclas[jogador.esquerda]) {
    vx -= VELOCIDADE;
    jogador.direcao = -1;
  }
  if (teclas[jogador.direita]) {
    vx += VELOCIDADE;
    jogador.direcao = 1;
  }

  jogador.x += vx;
  jogador.vxEmpurrao *= ATRITO_EMPURRAO;
  if (Math.abs(jogador.vxEmpurrao) < 0.15) jogador.vxEmpurrao = 0;

  const yAnterior = jogador.y;
  jogador.vy -= GRAVIDADE;
  jogador.y += jogador.vy;

  if (jogador.y <= CHAO) {
    jogador.y = CHAO;
    jogador.vy = 0;
    jogador.noChao = true;
    recarregarPuloNoAr(jogador);
  } else if (!tentarPousarEmPlataforma(jogador, yAnterior)) {
    jogador.noChao = false;
  }

  atualizarAtaque(jogador);

  jogador.el.style.left = jogador.x + "px";
  jogador.el.style.bottom = jogador.y + "px";

  if (saiuDaTela(jogador)) {
    matar(jogador);
  }
}

function atualizar() {
  if (!jogoIniciado) return;
  atualizarJogador(jogador1);
  atualizarJogador(jogador2);
  aplicarSoco(jogador1, jogador2);
  aplicarSoco(jogador2, jogador1);
  atualizarStatus();
}

function loop() {
  atualizar();
  requestAnimationFrame(loop);
}

criarPlataformas();
posicionarNasExtremidades();
atualizarPlacar(jogador1);
atualizarPlacar(jogador2);
loop();