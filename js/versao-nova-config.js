/* © 2026 Marlon Soares Sigales (ver LICENSE). O que a versão atualizada recolhe neste aplicativo. */
(() => {
  "use strict";
  VersaoNova.iniciar({
    id: "conceitual", padrao: true, chave: ".link-central", chaveAntes: true, raiz: "#app", depoisDe: ".page-titulo", tela: () => (location.hash.replace(/^#\/?/, "").split(/[/?]/)[0] || "inicio"),
    // o projeto preliminar (P1 a P7) aparece no menu quando a concepção já foi escolhida
    menu: { nav: "#sidebar-nav", links: ".sidebar-link", grupo: ".sidebar-grupo", rotulo: "Projeto preliminar e análises", opcionais: [/#\/p-/, /#\/analises/],
      emUso: () => { try { return !!PC.p.concepcao.varianteId; } catch (e) { return document.querySelectorAll('#sidebar-nav a[href="#/concepcao"].etapa-vazio').length === 0; } } },
    telas: {
      inicio: { frase: "<b>Você já tem um QFD?</b> Importe-o: quase tudo já vem preenchido.", blocos: [/^Nuvem da equipe/, /^O método/] },
      escopo: { frase: "<b>Que problema o produto resolve?</b>", blocos: [/^Necessidades dos clientes/] }, "funcao-global": { frase: "<b>O que o produto faz, numa frase?</b> O que entra e o que sai." }, estrutura: { frase: "<b>Em que funções menores isso se divide?</b>" },
      principios: { frase: "<b>De que jeitos cada função pode ser feita?</b>" }, matriz: { frase: "<b>Combine um princípio de cada função.</b> Cada combinação é uma concepção." }, selecao: { frase: "<b>Qual concepção é a melhor?</b>" }, concepcao: { frase: "<b>Descreva a concepção escolhida.</b>" }
    }
  });
})();
