// Monta os formulários a partir do esquema (schema.js) e grava as mudanças direto no objeto de dados.
import { h, icone, confirmar } from './ui.js';
import { adicionarFoto, urlPrevia } from './imagens.js';

let seq = 0;
const novoId = () => `c${++seq}`;

export function valorVazio(def) {
  switch (def.type) {
    case 'number': return 0;
    case 'boolean': return false;
    case 'list': case 'strings': case 'blocks': return [];
    case 'object': return Object.fromEntries(def.fields.map((f) => [f.name, valorVazio(f)]));
    default: return '';
  }
}
const itemVazio = (fields) => Object.fromEntries(fields.map((f) => [f.name, valorVazio(f)]));

function rotulo(def, id) {
  return h('label', { class: 'campo-rotulo', for: id }, def.label);
}
function dica(def) {
  if (!def.hint && !def.destaque) return null;
  return h('p', { class: 'campo-dica' },
    def.hint,
    def.destaque && h('span', { class: 'dica-destaque' }, def.hint ? ' ' : '', 'Coloque ', h('code', null, '*entre asteriscos*'), ' a palavra que fica em itálico cobre.'),
  );
}

// Ajusta a altura da caixa de texto ao conteúdo
function autoAltura(t) {
  const ajustar = () => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; };
  t.addEventListener('input', ajustar);
  requestAnimationFrame(ajustar);
  new ResizeObserver(() => ajustar()).observe(t);
}

function botaoDestacar(input, aoMudar) {
  return h('button', {
    type: 'button', class: 'btn-mini', title: 'Destacar a seleção em itálico cobre',
    onmousedown: (e) => e.preventDefault(),
    onclick: () => {
      const { selectionStart: a, selectionEnd: b, value: v } = input;
      if (a === b) { input.focus(); return; }
      input.value = `${v.slice(0, a)}*${v.slice(a, b)}*${v.slice(b)}`;
      input.setSelectionRange(a + 1, b + 1);
      input.focus();
      input.dispatchEvent(new Event('input', { bubbles: true }));
      aoMudar();
    },
  }, h('em', null, 'A'), ' Destacar');
}

function campoImagem(def, alvo, chave, aoMudar, id) {
  const caixa = h('div', { class: 'img-caixa', style: { aspectRatio: def.proporcao || '4 / 3' } });
  const arquivo = h('input', { type: 'file', accept: 'image/*', id, class: 'sr-only' });
  const acoes = h('div', { class: 'img-acoes' });

  async function desenhar() {
    caixa.replaceChildren();
    acoes.replaceChildren();
    const v = alvo[chave];
    if (v) {
      const img = h('img', { alt: '' });
      caixa.append(img);
      caixa.classList.add('carregando');
      urlPrevia(v).then((u) => { if (u) img.src = u; caixa.classList.remove('carregando'); });
      acoes.append(
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: () => arquivo.click() }, icone('upload', 16), 'Trocar foto'),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm btn-txt-perigo', onclick: () => { alvo[chave] = ''; aoMudar(); desenhar(); } }, icone('trash', 16), 'Remover'),
      );
    } else {
      caixa.append(h('button', { type: 'button', class: 'img-vazia', onclick: () => arquivo.click() },
        icone('image', 28), h('span', null, 'Clique ou arraste uma foto'), h('small', null, 'JPG, PNG ou WebP')));
    }
  }

  async function receber(f) {
    if (!f || !f.type.startsWith('image/')) return;
    caixa.classList.add('carregando');
    alvo[chave] = await adicionarFoto(f);
    aoMudar();
    desenhar();
  }
  arquivo.addEventListener('change', () => { receber(arquivo.files[0]); arquivo.value = ''; });
  caixa.addEventListener('dragover', (e) => { e.preventDefault(); caixa.classList.add('arrastando'); });
  caixa.addEventListener('dragleave', () => caixa.classList.remove('arrastando'));
  caixa.addEventListener('drop', (e) => { e.preventDefault(); caixa.classList.remove('arrastando'); receber(e.dataTransfer.files[0]); });
  desenhar();
  const [w, hh] = (def.proporcao || '4 / 3').split('/').map(Number);
  return h('div', { class: 'img-campo', style: { maxWidth: w / hh < 1 ? '260px' : '420px' } }, caixa, acoes, arquivo);
}

export function campo(def, alvo, chave, aoMudar) {
  const id = novoId();
  const t = def.type;

  if (t === 'object') return grupo(def, def.raiz ? alvo : (alvo[chave] ??= valorVazio(def)), aoMudar, false);
  if (t === 'list') return lista(def, alvo, chave, aoMudar);
  if (t === 'strings') return listaTextos(def, alvo, chave, aoMudar);
  if (t === 'blocks') return blocos(def, alvo, chave, aoMudar);

  let entrada;
  if (t === 'text') {
    entrada = h('textarea', { id, class: 'entrada', rows: def.linhas || 4 });
    entrada.value = alvo[chave] ?? '';
    entrada.addEventListener('input', () => { alvo[chave] = entrada.value; aoMudar(); });
    autoAltura(entrada);
  } else if (t === 'number') {
    entrada = h('input', { id, class: 'entrada entrada-curta', type: 'number', step: '1', inputmode: 'numeric' });
    entrada.value = alvo[chave] ?? 0;
    entrada.addEventListener('input', () => { alvo[chave] = parseInt(entrada.value, 10) || 0; aoMudar(); });
  } else if (t === 'boolean') {
    entrada = h('input', { id, type: 'checkbox', class: 'chave', role: 'switch' });
    entrada.checked = !!alvo[chave];
    entrada.addEventListener('change', () => { alvo[chave] = entrada.checked; aoMudar(); });
    return h('div', { class: 'campo campo-linha' }, entrada, h('div', null, rotulo(def, id), dica(def)));
  } else if (t === 'select') {
    entrada = h('select', { id, class: 'entrada' }, def.opcoes.map((o) => h('option', { value: o }, o)));
    if (alvo[chave] && !def.opcoes.includes(alvo[chave])) entrada.prepend(h('option', { value: alvo[chave] }, alvo[chave]));
    entrada.value = alvo[chave] || def.opcoes[0];
    alvo[chave] = entrada.value;
    entrada.addEventListener('change', () => { alvo[chave] = entrada.value; aoMudar(); });
  } else if (t === 'date') {
    entrada = h('input', { id, class: 'entrada entrada-curta', type: 'date' });
    entrada.value = alvo[chave] || '';
    entrada.addEventListener('input', () => { alvo[chave] = entrada.value; aoMudar(); });
  } else if (t === 'image') {
    return h('div', { class: 'campo' }, rotulo(def, id), campoImagem(def, alvo, chave, aoMudar, id), dica(def));
  } else {
    entrada = h('input', { id, class: 'entrada', type: 'text', required: def.obrigatorio });
    entrada.value = alvo[chave] ?? '';
    entrada.addEventListener('input', () => { alvo[chave] = entrada.value; aoMudar(); });
  }

  const topo = def.destaque
    ? h('div', { class: 'campo-topo' }, rotulo(def, id), botaoDestacar(entrada, aoMudar))
    : rotulo(def, id);
  return h('div', { class: 'campo' }, topo, entrada, dica(def));
}

export function grupo(def, alvo, aoMudar, cartao) {
  const corpo = def.fields.map((f) => campo(f, alvo, f.name, aoMudar));
  if (cartao) return corpo;
  return h('fieldset', { class: 'grupo' }, h('legend', null, def.label), def.description && h('p', { class: 'campo-dica' }, def.description), corpo);
}

// Cabeçalho de um item de lista: número, resumo e botões de ordem/remoção
function cabecalhoItem({ numero, rotuloTipo, resumo, aberto, alternar, subir, descer, remover }) {
  const resumoEl = h('span', { class: 'item-resumo' }, resumo || '(vazio)');
  const cab = h('div', { class: 'item-cab' },
    h('button', { type: 'button', class: 'item-alternar', 'aria-expanded': String(aberto), onclick: alternar },
      icone(aberto ? 'chevronDown' : 'chevronRight', 18),
      numero && h('span', { class: 'item-num' }, numero),
      rotuloTipo && h('span', { class: 'item-tipo' }, rotuloTipo),
      resumoEl),
    h('div', { class: 'item-botoes' },
      h('button', { type: 'button', class: 'btn-icone', title: 'Mover para cima', disabled: !subir, onclick: subir }, icone('up', 18)),
      h('button', { type: 'button', class: 'btn-icone', title: 'Mover para baixo', disabled: !descer, onclick: descer }, icone('down', 18)),
      h('button', { type: 'button', class: 'btn-icone btn-txt-perigo', title: 'Remover', onclick: remover }, icone('trash', 18))),
  );
  return { cab, resumoEl };
}

function listaGenerica({ def, alvo, chave, aoMudar, tipoDe, rotuloAdicionar, menuAdicionar }) {
  const itens = (alvo[chave] ??= []);
  const abertos = new WeakSet();
  const raiz = h('div', { class: 'lista' });
  let contadorCapitulo = 0;

  function mover(i, d) {
    const [x] = itens.splice(i, 1);
    itens.splice(i + d, 0, x);
    aoMudar();
    desenhar();
  }
  async function remover(i) {
    const ok = await confirmar({ titulo: `Remover ${def.singular || 'item'}?`, texto: 'A alteração só vai para o site quando você salvar.', ok: 'Remover', perigo: true });
    if (!ok) return;
    itens.splice(i, 1);
    aoMudar();
    desenhar();
  }

  function desenhar() {
    raiz.replaceChildren();
    contadorCapitulo = 0;
    itens.forEach((item, i) => {
      const tipo = tipoDe(item);
      if (!tipo) return;
      const resumir = () => (tipo.resumo ? tipo.resumo(item) : '') || '';
      let numero = def.numerado ? String(i + 1).padStart(2, '0') : null;
      if (def.type === 'blocks' && tipo.name === 'capitulo') numero = String(++contadorCapitulo).padStart(2, '0');
      const aberto = abertos.has(item);
      const corpo = h('div', { class: 'item-corpo', hidden: !aberto });
      const { cab, resumoEl } = cabecalhoItem({
        numero,
        rotuloTipo: def.type === 'blocks' ? tipo.label : null,
        resumo: resumir(),
        aberto,
        alternar: () => { if (abertos.has(item)) abertos.delete(item); else abertos.add(item); desenhar(); },
        subir: i > 0 ? () => mover(i, -1) : null,
        descer: i < itens.length - 1 ? () => mover(i, 1) : null,
        remover: () => remover(i),
      });
      if (aberto) {
        const mudou = () => { resumoEl.textContent = resumir() || '(vazio)'; aoMudar(); };
        corpo.append(...tipo.fields.map((f) => campo(f, item, f.name, mudou)));
      }
      raiz.append(h('div', { class: `item${aberto ? ' aberto' : ''}` }, cab, corpo));
    });
    raiz.append(menuAdicionar((novo) => { itens.push(novo); abertos.add(novo); aoMudar(); desenhar(); }));
  }
  desenhar();
  return h('div', { class: 'campo' },
    def.label && def.type !== 'blocks' && h('span', { class: 'campo-rotulo' }, def.label),
    def.hint && h('p', { class: 'campo-dica' }, def.hint),
    raiz);
}

function lista(def, alvo, chave, aoMudar) {
  const tipo = { fields: def.fields, resumo: def.resumo };
  return listaGenerica({
    def, alvo, chave, aoMudar,
    tipoDe: () => tipo,
    menuAdicionar: (add) => h('button', { type: 'button', class: 'btn btn-ghost btn-adicionar', onclick: () => add(itemVazio(def.fields)) }, icone('plus', 16), `Adicionar ${def.singular || 'item'}`),
  });
}

function blocos(def, alvo, chave, aoMudar) {
  return listaGenerica({
    def, alvo, chave, aoMudar,
    tipoDe: (b) => def.tipos.find((t) => t.name === b.tipo),
    menuAdicionar: (add) => h('div', { class: 'adicionar-tipos' },
      h('span', { class: 'campo-dica' }, 'Adicionar:'),
      def.tipos.map((t) => h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: () => add({ tipo: t.name, ...itemVazio(t.fields) }) }, icone('plus', 16), t.label))),
  });
}

function listaTextos(def, alvo, chave, aoMudar) {
  const itens = (alvo[chave] ??= []);
  const raiz = h('div', { class: 'lista-textos' });
  function desenhar(foco) {
    raiz.replaceChildren();
    itens.forEach((txt, i) => {
      const inp = h('input', { class: 'entrada', type: 'text', 'aria-label': `${def.singular || 'Item'} ${i + 1}` });
      inp.value = txt;
      inp.addEventListener('input', () => { itens[i] = inp.value; aoMudar(); });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); itens.splice(i + 1, 0, ''); aoMudar(); desenhar(i + 1); }
      });
      const mv = (d) => { const [x] = itens.splice(i, 1); itens.splice(i + d, 0, x); aoMudar(); desenhar(); };
      raiz.append(h('div', { class: 'linha-texto' }, inp,
        h('button', { type: 'button', class: 'btn-icone', title: 'Mover para cima', disabled: i === 0, onclick: () => mv(-1) }, icone('up', 18)),
        h('button', { type: 'button', class: 'btn-icone', title: 'Mover para baixo', disabled: i === itens.length - 1, onclick: () => mv(1) }, icone('down', 18)),
        h('button', { type: 'button', class: 'btn-icone btn-txt-perigo', title: 'Remover', onclick: () => { itens.splice(i, 1); aoMudar(); desenhar(); } }, icone('trash', 18))));
      if (foco === i) requestAnimationFrame(() => inp.focus());
    });
    raiz.append(h('button', { type: 'button', class: 'btn btn-ghost btn-adicionar', onclick: () => { itens.push(''); aoMudar(); desenhar(itens.length - 1); } }, icone('plus', 16), `Adicionar ${def.singular || 'item'}`));
  }
  desenhar();
  return h('div', { class: 'campo' }, h('span', { class: 'campo-rotulo' }, def.label), def.hint && h('p', { class: 'campo-dica' }, def.hint), raiz);
}
