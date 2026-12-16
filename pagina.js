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

  const pagina = document.querySelector(".page-scroll");
  const ofertaInicial = document.querySelector(".hero-offer");
  const barraCompra = document.querySelector(".mobile-offer");
  const telaMovel = window.matchMedia("(max-width: 767px)");

  function atualizarBarra() {
    barraCompra.hidden = !telaMovel.matches || ofertaInicial.getBoundingClientRect().bottom > 0;
  }

  pagina.addEventListener("scroll", atualizarBarra, { passive: true });
  window.addEventListener("resize", atualizarBarra);
  new ResizeObserver(atualizarBarra).observe(document.querySelector("#inicio"));
  atualizarBarra();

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
