/**
 * © 2026 Sistema de Projeto Conceitual — Inova Agro UFPel EMBRAPII. Todos os direitos reservados; copiar, reproduzir ou alterar exige autorização do autor (ver LICENSE).
 *
 * BANCO DE SOLUÇÕES DO PROJETO: as patentes e os artigos do estado da técnica (aba Pesquisa do Gestão → QFD → aqui, em
 * p.referencias) viram princípios de solução das funções elementares.
 *
 * 1. Automático: ao abrir Princípios de solução, cada documento ainda não usado é comparado com cada função elementar pelas
 *    palavras importantes em comum (título e resumo × nome da função e da função-mãe). Palavras do próprio projeto (nome,
 *    função global) e palavras que aparecem em muitos documentos pesam pouco; exige 2 palavras em comum. Os escolhidos
 *    entram como sugestão (selo PATENTE ou ARTIGO), depois dos da equipe. O que for apagado não volta (p.refsPrincipios).
 *    Só com o título dá para achar a patente certa, não o princípio exato: o nome do princípio fica sendo o título.
 * 2. Pedido para a IA ler os documentos do banco (links) e devolver os princípios no formato que "Importar a resposta" lê.
 */

'use strict';

const BANCO_TIPOS = { patente: 'patente', artigo: 'artigo' };
const BANCO_PARADAS = new Set(('para com sem uma umas uns dos das pelo pela pelos pelas como sobre entre with from that this into their the and ' +
    'method metodo methods system sistema sistemas device dispositivo apparatus aparelho processo process equipamento equipment using usando ' +
    'kind tipo procedimiento maquina machine tecnica means meio meios versao version internacional por del los las una uno forma modo parte area ' +
    'mais menos outro outra cada todo toda seus suas sendo onde quando ainda').split(' '));

function bancoPalavras(t) {
    return new Set(semAcento(String(t || '')).split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !BANCO_PARADAS.has(w)).map(w => w.slice(0, 5)));
}
/** Patentes e artigos do estado da técnica. */
function bancoDocumentos(p) {
    const vistos = new Set();
    return (p.referencias || []).filter(r => BANCO_TIPOS[r.tipo] && String(r.titulo || r.identificacao || '').trim()).filter(r => {
        const k = semAcento(String(r.identificacao || r.titulo)).replace(/[^a-z0-9]/g, ''); // o mesmo documento vindo do QFD e do Gestão conta uma vez
        if (vistos.has(k)) return false; vistos.add(k); return true;
    });
}
const bancoChave = r => r.idQFD || r.identificacao || semAcento(r.titulo || '').slice(0, 80);
/** Nome do princípio a partir do título: a parte em português entre parênteses, quando houver. */
function bancoNome(r) {
    const t = String(r.titulo || r.identificacao || '').trim();
    const m = t.match(/\(([^()]{12,})\)?\s*$/) || t.match(/\(([^()]{12,})/);
    return (m && /[ãçéêíóõú]|\b(de|com|para|e)\b/i.test(m[1]) ? m[1].replace(/\)$/, '') : t).slice(0, 120);
}

/**
 * Acrescenta às funções elementares os documentos do banco que combinam com elas.
 * Devolve { principios, funcoes, documentos } (quantos entraram).
 */
function principiosDoBanco(p, est) {
    const docs = bancoDocumentos(p), folhas = funcoesFolha(est);
    const r = { principios: 0, funcoes: 0, documentos: docs.length };
    if (!docs.length || !folhas.length) return r;
    p.refsPrincipios = p.refsPrincipios || {};
    const contexto = bancoPalavras(`${p.projeto.nome || ''} ${p.funcaoGlobal.nome || ''}`);
    const D = docs.map(d => { const s = bancoPalavras(`${d.titulo} ${d.resumo || ''}`); contexto.forEach(w => s.delete(w)); return s; });
    const df = {};
    D.forEach(s => s.forEach(w => { df[w] = (df[w] || 0) + 1; }));
    const peso = w => Math.log(1 + docs.length / df[w]);
    folhas.forEach(f => {
        const mae = f.pai ? est.nos.find(n => n.id === f.pai) : null;
        const fp = {};
        bancoPalavras(f.nome).forEach(w => { if (!contexto.has(w)) fp[w] = 1; });
        if (mae && !mae.global) bancoPalavras(mae.nome).forEach(w => { if (!contexto.has(w) && !(w in fp)) fp[w] = 0.5; });
        const usados = new Set(p.refsPrincipios[f.id] || []);
        const vaga = 3 - principiosDe(p, f.id).filter(x => BANCO_TIPOS[x.origem]).length; // até 3 do banco por função
        if (vaga <= 0) return;
        const cand = docs.map((d, i) => {
            const com = Object.keys(fp).filter(w => D[i].has(w));
            return { d, com, nota: com.reduce((t, w) => t + fp[w] * peso(w), 0) };
        }).filter(x => x.com.length >= 2 && x.nota >= 3 && !usados.has(bancoChave(x.d))).sort((a, b) => b.nota - a.nota).slice(0, vaga);
        if (!cand.length) return;
        const l = principiosDe(p, f.id);
        cand.forEach(({ d }) => {
            usados.add(bancoChave(d)); // conta como usado mesmo se já existir com o mesmo nome (não volta depois de apagado)
            const nome = bancoNome(d);
            if (l.some(x => semAcento(x.nome) === semAcento(nome))) return;
            const tipo = BANCO_TIPOS[d.tipo];
            l.push({ id: uid('pr'), nome, descricao: `${tipo === 'patente' ? 'Patente' : 'Artigo'} ${d.identificacao || ''}: ${d.titulo || ''}. Confira no documento como a função é resolvida e reescreva o nome do princípio.`.replace(/\s+:/, ':'),
                imagem: null, metodo: tipo === 'patente' ? 'Estudo sistemático de sistemas técnicos' : 'Pesquisa bibliográfica', sugerido: true, origem: tipo,
                maturidade: '', concorrentes: [], fonte: [d.identificacao, d.link].filter(Boolean).join(' — '), imagemUrl: '', vantagens: '', desvantagens: '' });
            r.principios++;
        });
        p.refsPrincipios[f.id] = [...usados];
        r.funcoes++;
    });
    return r;
}

/** Pedido para a IA ler os documentos do banco e extrair os princípios (mesmo formato de resposta do pedido geral). */
function promptBancoIA(p) {
    const est = estEscolhida(), docs = bancoDocumentos(p), folhas = funcoesFolha(est);
    const geral = promptIA(p), i = geral.indexOf('## Formato da resposta');
    return `# Princípios de solução a partir das patentes e artigos do projeto (banco de soluções)
Projeto: **${p.projeto.nome || 'sem nome'}** · Função global: ${p.funcaoGlobal.nome || '—'}

Abaixo estão as **patentes e os artigos que a equipe já levantou** e as **funções elementares** do produto. Trabalhe só com esses documentos:
1. Abra o link de cada documento (ou busque pelo número/título) e leia o resumo, as reivindicações e as figuras.
2. Diga **qual função elementar** cada documento resolve e **com que princípio de solução** (o efeito físico ou o arranjo, em poucas palavras — não o nome do produto).
3. Um mesmo documento pode resolver várias funções; documentos que não resolvem nenhuma função ficam de fora.
4. Em "fonte", ponha o número da patente ou a referência do artigo e o link. Não invente documentos nem conteúdo: se não conseguir abrir um documento, diga nas observações.

## Documentos do banco de soluções (${docs.length})
${docs.length ? docs.map(d => `- [${d.tipo}] ${[d.identificacao, d.titulo].filter(Boolean).join(' — ')}${d.resumo ? `: ${d.resumo}` : ''}${d.link ? ` (${d.link})` : ''}`).join('\n') : '- (nenhum: cadastre patentes e artigos na aba Pesquisa do Gestão ou no estado da técnica do QFD)'}

## Funções elementares
${folhas.map(f => `- F${numeroFuncao(est, f.id)} ${f.nome}${principiosDe(p, f.id).length ? ` (já levantados: ${principiosDe(p, f.id).map(x => x.nome).join('; ')})` : ''}`).join('\n')}

## Regras
- Responda em português do Brasil e use exatamente os códigos das funções (F…).
- Não precisa montar concepções nem concorrentes: deixe essas listas vazias.

${i >= 0 ? geral.slice(i) : ''}`;
}

function htmlCartaoBanco(p) {
    const docs = bancoDocumentos(p);
    const nPat = docs.filter(d => d.tipo === 'patente').length, nArt = docs.length - nPat;
    const vindos = Object.values(p.principios || {}).flat().filter(x => BANCO_TIPOS[x.origem]).length;
    return `<section class="card cartao-banco">
        <h2>📚 Banco de soluções do projeto (${nPat} patente${nPat === 1 ? '' : 's'}, ${nArt} artigo${nArt === 1 ? '' : 's'})</h2>
        <p class="nota">As patentes e os artigos da aba Pesquisa do Gestão (e do estado da técnica do QFD) entram <b>sozinhos</b> como princípios das funções com que combinam (selo PATENTE ou ARTIGO): ${vindos} princípio(s) vieram daqui. Como só o título é comparado, confira cada um e reescreva o nome com o princípio de fato. Para a IA ler os documentos e extrair os princípios de verdade, use o pedido abaixo e importe a resposta no cartão da IA.</p>
        <div class="botoes">
            <button type="button" class="btn btn-secondary btn-sm" data-acao="banco-buscar" ${docs.length ? '' : 'disabled'}>Buscar de novo nas patentes e artigos</button>
            <button type="button" class="btn btn-primary btn-sm" data-acao="banco-copiar" ${docs.length ? '' : 'disabled'}>📋 Copiar pedido: IA lê as patentes e artigos do banco</button>
            <button type="button" class="btn btn-secondary btn-sm" data-acao="banco-ver" ${docs.length ? '' : 'disabled'}>Ver o pedido</button>
        </div>
        ${docs.length ? '' : '<p class="nota">Nenhuma patente ou artigo ainda. No Gestão, cadastre na aba “Pesquisa (patentes e referências)”: eles chegam aqui pelo QFD do projeto.</p>'}
        <pre id="banco-prompt" class="ia-prompt" hidden></pre>
    </section>`;
}

/** Roda a busca automática; devolve o resultado (não salva). */
function bancoAutomatico(p) {
    const est = estEscolhida();
    if (!est) return { principios: 0, funcoes: 0, documentos: 0 };
    return principiosDoBanco(p, est);
}

(function () {
    const pg = PAGINAS.principios;
    if (!pg) return;
    const render0 = pg.render, depois0 = pg.depois;
    pg.render = function (p) {
        const h = render0.call(this, p);
        const k = h.indexOf('<section class="card cartao-ia');
        return k >= 0 ? h.slice(0, k) + htmlCartaoBanco(p) + h.slice(k) : h + (funcoesFolha(estEscolhida()).length ? htmlCartaoBanco(p) : '');
    };
    pg.depois = function (raiz, p) {
        if (depois0) depois0.call(this, raiz, p);
        const r = bancoAutomatico(PC.p);
        if (r.principios) {
            salvar();
            setTimeout(() => { renderPagina(true); avisar(`${r.principios} princípio(s) vindo(s) das patentes e artigos do projeto, em ${r.funcoes} função(ões). Confira os de selo PATENTE/ARTIGO.`, 'ok', 8000); }, 0);
        }
    };
})();

Object.assign(ACOES, {
    'banco-buscar': () => {
        const r = bancoAutomatico(PC.p);
        salvar(); renderPagina(true);
        avisar(r.principios ? `${r.principios} princípio(s) novo(s) das patentes e artigos, em ${r.funcoes} função(ões).` : 'Nenhum documento novo combina com as funções pelo título. Use o pedido para a IA ler os documentos.', r.principios ? 'ok' : '', 7000);
    },
    'banco-copiar': async () => {
        const t = promptBancoIA(PC.p);
        try { await navigator.clipboard.writeText(t); avisar('Pedido copiado. Cole na sua IA (de preferência com pesquisa na web) e importe a resposta no cartão da IA.'); }
        catch (e) { const pre = $('#banco-prompt'); pre.hidden = false; pre.textContent = t; avisar('Não deu para copiar sozinho: selecione o texto abaixo e copie.', 'erro'); }
    },
    'banco-ver': () => { const pre = $('#banco-prompt'); pre.hidden = !pre.hidden; if (!pre.hidden) pre.textContent = promptBancoIA(PC.p); }
});
