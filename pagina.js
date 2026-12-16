(() => {
  "use strict";

  function linkSeguro(valor) {
    try {
      const destino = new URL(valor);
      if (destino.protocol === "https:") return destino.href;
    } catch {
      // Um link vazio ou incompleto mantém o botão indisponível.
    }
    return null;
  }

  const configuracao = window.debutanteConfiguracao ?? {};
  const rodape = configuracao.rodape ?? {};
  if (rodape.informacoesComerciais) {
    document.querySelector("#rodape-comercial").textContent = rodape.informacoesComerciais;
  }
  document.querySelectorAll("[data-legal]").forEach((link) => {
    const destino = linkSeguro(rodape[link.dataset.legal]);
    if (destino) link.href = destino;
  });

  const checkout = configuracao.vendasAtivas === true && linkSeguro(configuracao.checkout);
  if (checkout) {
    const destino = new URL(checkout);
    const parametrosDaPagina = new URLSearchParams(window.location.search);
    for (const [chave, valor] of parametrosDaPagina) {
      if (/^utm_/i.test(chave)) destino.searchParams.append(chave, valor);
    }

    document.querySelectorAll("[data-buy]").forEach((botao) => {
      if (botao instanceof HTMLAnchorElement) {
        botao.href = destino.href;
        return;
      }
      const link = document.createElement("a");
      link.className = botao.className;
      link.href = destino.href;
      link.setAttribute("data-buy", "");
      link.append(...botao.childNodes);
      botao.replaceWith(link);
    });
    document.querySelector("#estado-oferta").hidden = true;
  }

  if (!("name" in HTMLDetailsElement.prototype)) {
    const perguntas = document.querySelectorAll(".faq-list details");
    perguntas.forEach((pergunta) => {
      pergunta.addEventListener("toggle", () => {
        if (!pergunta.open) return;
        perguntas.forEach((outra) => {
          if (outra !== pergunta) outra.open = false;
        });
      });
    });
  }

  const vitrine = document.querySelector("[data-marquee]");
  if (vitrine) {
    const janela = vitrine.querySelector(".marquee-window");
    const faixa = vitrine.querySelector(".marquee-line");
    const sequencia = vitrine.querySelector(".marquee-sequence");
    const controles = vitrine.querySelector(".carousel-controls");
    const pausa = controles.querySelector(".movement-toggle");
    const rotulo = pausa.querySelector("[data-movement-label]");
    const simbolo = pausa.querySelector("[aria-hidden]");
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)");
    let gesto = null;

    function mover(pixels) {
      const animacao = faixa.getAnimations()[0];
      if (!animacao) {
        janela.scrollBy({ left: pixels, behavior: "instant" });
        return;
      }
      const duracao = animacao.effect.getTiming().duration;
      const distancia = sequencia.getBoundingClientRect().width;
      const tempo = ((animacao.currentTime ?? 0) + pixels * duracao / distancia) % duracao;
      animacao.currentTime = (tempo + duracao) % duracao;
    }

    function moverCartao(direcao) {
      const [primeiro, segundo] = sequencia.children;
      const passo = segundo.getBoundingClientRect().left - primeiro.getBoundingClientRect().left;
      mover(passo * direcao);
    }

    controles.querySelectorAll("[data-marquee-step]").forEach((botao) => {
      botao.addEventListener("click", () => moverCartao(Number(botao.dataset.marqueeStep)));
    });
    pausa.addEventListener("click", () => {
      const pausado = vitrine.classList.toggle("is-paused");
      rotulo.textContent = pausado ? "Retomar vitrine" : "Pausar vitrine";
      simbolo.textContent = pausado ? "▶" : "Ⅱ";
    });
    janela.addEventListener("keydown", (evento) => {
      if (!["ArrowLeft", "ArrowRight"].includes(evento.key)) return;
      evento.preventDefault();
      moverCartao(evento.key === "ArrowRight" ? 1 : -1);
    });

    janela.addEventListener("dragstart", (evento) => evento.preventDefault());
    janela.addEventListener("pointerdown", (evento) => {
      if (reduzir.matches || !evento.isPrimary || evento.button !== 0) return;
      gesto = { id: evento.pointerId, x: evento.clientX, inicioX: evento.clientX, inicioY: evento.clientY };
      janela.setPointerCapture(evento.pointerId);
    });
    janela.addEventListener("pointermove", (evento) => {
      if (evento.pointerId !== gesto?.id) return;
      if (!vitrine.classList.contains("is-dragging")) {
        const horizontal = Math.abs(evento.clientX - gesto.inicioX);
        const vertical = Math.abs(evento.clientY - gesto.inicioY);
        if (horizontal < 6 || horizontal < vertical) return;
        vitrine.classList.add("is-dragging");
      }
      mover(gesto.x - evento.clientX);
      gesto.x = evento.clientX;
    });
    janela.addEventListener("lostpointercapture", () => {
      gesto = null;
      vitrine.classList.remove("is-dragging");
    });

    reduzir.addEventListener("change", () => {
      janela.scrollLeft = 0;
    });
    controles.hidden = false;
  }


  if (window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
    const aparicao = new IntersectionObserver((entradas) => {
      entradas.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        target.classList.add("is-revealed");
        aparicao.unobserve(target);
      });
    }, { threshold: .18 });
    document.querySelectorAll("[data-reveal]").forEach((elemento) => aparicao.observe(elemento));
  }


  document.querySelectorAll("[data-carousel]").forEach((galeria) => {
    const faixa = galeria.querySelector(".carousel-track");
    const controles = galeria.querySelector(".carousel-controls");
    const anterior = controles.querySelector('[data-step="-1"]');
    const proximo = controles.querySelector('[data-step="1"]');
    const posicao = controles.querySelector(".carousel-position");
    const indicadores = Array.from(controles.querySelectorAll("[data-page]"));

    function medir() {
      const largura = faixa.firstElementChild.getBoundingClientRect().width;
      const intervalo = parseFloat(getComputedStyle(faixa).columnGap) || 0;
      const passo = largura + intervalo;
      const limite = Math.max(0, faixa.scrollWidth - faixa.clientWidth);
      const ultima = indicadores.length ? Math.round(limite / passo) : Math.ceil(limite / passo);
      const pagina = faixa.scrollLeft >= limite - 2 ? ultima : Math.round(faixa.scrollLeft / passo);
      return { passo, limite, ultima, pagina };
    }

    function atualizarControles() {
      const { limite, pagina, ultima } = medir();
      controles.hidden = limite <= 2;
      anterior.setAttribute("aria-disabled", String(faixa.scrollLeft <= 2));
      proximo.setAttribute("aria-disabled", String(faixa.scrollLeft >= limite - 2));
      posicao.textContent = `${pagina + 1} / ${ultima + 1}`;
      indicadores.forEach((indicador, indice) => {
        indicador.hidden = indice > ultima;
        if (indice === pagina) indicador.setAttribute("aria-current", "true");
        else indicador.removeAttribute("aria-current");
      });
    }

    function irPara(alvo, { passo, limite }) {
      const destino = Math.min(limite, Math.max(0, alvo * passo));
      const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      faixa.scrollTo({ left: destino, behavior: reduzirMovimento ? "instant" : "smooth" });
    }

    controles.addEventListener("click", (evento) => {
      const botao = evento.target.closest("button");
      if (!botao || botao.getAttribute("aria-disabled") === "true") return;
      const medidas = medir();
      const alvo = botao.hasAttribute("data-page")
        ? Number(botao.dataset.page)
        : medidas.pagina + Number(botao.dataset.step);
      irPara(alvo, medidas);
    });

    if (indicadores.length) faixa.addEventListener("keydown", (evento) => {
      if (evento.target !== faixa || !["ArrowLeft", "ArrowRight"].includes(evento.key)) return;
      evento.preventDefault();
      const medidas = medir();
      irPara(medidas.pagina + (evento.key === "ArrowLeft" ? -1 : 1), medidas);
    });
    faixa.addEventListener("scroll", atualizarControles, { passive: true });
    new ResizeObserver(atualizarControles).observe(faixa);
    atualizarControles();
  });

  const visualizador = document.querySelector(".conversation-viewer");
  if (visualizador && typeof visualizador.showModal === "function") {
    const titulo = visualizador.querySelector("h3");
    const areaImagem = visualizador.querySelector(".conversation-viewport");
    const imagem = areaImagem.querySelector("img");
    const ampliar = visualizador.querySelector(".conversation-zoom");
    const fechar = visualizador.querySelector(".conversation-close");

    function definirZoom(ampliado) {
      areaImagem.classList.toggle("is-zoomed", ampliado);
      ampliar.setAttribute("aria-pressed", String(ampliado));
      ampliar.textContent = ampliado ? "Ajustar à tela" : "Tamanho original";
      areaImagem.scrollTop = 0;
      areaImagem.scrollLeft = 0;
    }

    document.querySelectorAll(".conversation-slide").forEach((link) => {
      link.setAttribute("aria-haspopup", "dialog");
      link.addEventListener("click", (evento) => {
        if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
        evento.preventDefault();
        const original = link.querySelector("img");
        titulo.textContent = link.dataset.topic;
        imagem.alt = original.alt;
        imagem.src = original.src;
        definirZoom(false);
        visualizador.showModal();
        fechar.focus();
      });
    });
    ampliar.addEventListener("click", () => definirZoom(ampliar.getAttribute("aria-pressed") === "false"));
  }

})();
