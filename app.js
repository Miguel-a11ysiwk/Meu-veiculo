// Meu Veículo - Etapa 2
const CHAVE = 'meuVeiculo.veiculos'; // mesma chave: os carros já salvos continuam
const $ = (id) => document.getElementById(id);

const svg = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const TIPOS = {
  abastecimento: { nome: 'Abastecimento', icone: svg('M4 21V5a2 2 0 012-2h6a2 2 0 012 2v16M3 21h12M6 7h6M14 10h2a2 2 0 012 2v5a1.5 1.5 0 003 0V9l-3-3') },
  despesa: { nome: 'Despesa', icone: svg('M3 7h18v12H3zM3 7l13-4v4M16 13h2') },
  manutencao: { nome: 'Manutenção', icone: svg('M14 7a4 4 0 015-4l-3 3 2 2 3-3a4 4 0 01-5 5l-8 9-3-3 9-8z') }
};

/* ---------- Dados ---------- */
function carregar() {
  try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch { return []; }
}
function salvar(lista) {
  try { localStorage.setItem(CHAVE, JSON.stringify(lista)); return true; }
  catch { avisar('Não foi possível salvar.'); return false; }
}

/* ---------- Utilidades ---------- */
// Impede que o texto digitado vire HTML
const limpo = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const reais = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const numero = (n) => Number(n).toLocaleString('pt-BR');
// Aceita "1.234,50" ou "50.5"
const decimal = (t) => Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
const hoje = () => new Date().toLocaleDateString('en-CA'); // AAAA-MM-DD

let tempo;
function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').classList.add('visivel');
  clearTimeout(tempo);
  tempo = setTimeout(() => $('aviso').classList.remove('visivel'), 2500);
}

const campo = (rotulo, nome, extra = '') => `<label>${rotulo}<input name="${nome}" required ${extra}></label>`;

function cartao(v) {
  return `<button class="carro" data-id="${v.id}">
    ${v.foto ? `<img src="${v.foto}" alt="Foto do veículo">` : ''}
    <strong>${limpo(v.marca)} ${limpo(v.modelo)}</strong><small>${v.ano}</small>
    <span class="linha"><span class="km">${numero(v.km)} km</span><span class="placa">${limpo(v.placa)}</span></span>
  </button>`;
}

/* ---------- Telas ---------- */
function mostrar() {
  const [rota, id, tipo] = location.hash.slice(1).split('/');
  const v = rota === 'v' && carregar().find((x) => x.id === id);
  $('voltar').hidden = !rota;
  window.scrollTo(0, 0);
  if (rota === 'novo') return telaNovo();
  if (v && TIPOS[tipo]) return telaRegistro(v, tipo);
  if (v) return telaPainel(v);
  telaLista();
}

function telaLista() {
  const lista = carregar();
  $('titulo').textContent = 'Meu Veículo';
  $('tela').innerHTML = (lista.map(cartao).join('') || '<p class="vazio">Toque no + para cadastrar seu primeiro veículo.</p>')
    + '<button class="fab" aria-label="Adicionar veículo">+</button>';
  document.querySelector('.fab').onclick = () => { location.hash = 'novo'; };
  document.querySelectorAll('.carro').forEach((b) => { b.onclick = () => { location.hash = 'v/' + b.dataset.id; }; });
}

function telaNovo() {
  $('titulo').textContent = 'Novo veículo';
  $('tela').innerHTML = `<form>
    ${campo('Marca', 'marca', 'placeholder="Ex.: Ford"')}
    ${campo('Modelo', 'modelo', 'placeholder="Ex.: Ka"')}
    ${campo('Ano', 'ano', 'inputmode="numeric" pattern="(19|20)[0-9]{2}" maxlength="4"')}
    ${campo('Placa', 'placa', 'placeholder="ABC1D23" autocapitalize="characters" maxlength="10"')}
    ${campo('Quilometragem atual', 'km', 'inputmode="numeric"')}
    <label>Foto (opcional)<input type="file" accept="image/*"></label>
    <button class="principal">Salvar veículo</button></form>`;
  let foto = '';
  document.querySelector('[type=file]').onchange = async (e) => {
    try {
      const img = await createImageBitmap(e.target.files[0]);
      const escala = Math.min(1, 800 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = img.width * escala;
      c.height = img.height * escala;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      foto = c.toDataURL('image/jpeg', 0.7);
    } catch { avisar('Não consegui abrir essa foto.'); }
  };
  document.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const placa = d.placa.toUpperCase().replace(/[^A-Z0-9]/g, ''); // tira espaços e traços
    if (!/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(placa)) return avisar('Confira a placa.');
    const novo = { id: Date.now().toString(36), marca: d.marca.trim(), modelo: d.modelo.trim(),
      ano: d.ano, placa, km: Number(d.km.replace(/\D/g, '')), foto, registros: [] };
    if (salvar([...carregar(), novo])) history.back();
  };
}

function telaPainel(v) {
  const mes = hoje().slice(0, 7);
  const total = (v.registros || []).filter((r) => r.data.startsWith(mes)).reduce((s, r) => s + r.valor, 0);
  $('titulo').textContent = 'Painel';
  $('tela').innerHTML = cartao(v)
    + `<div class="total">Gasto neste mês<b>${reais(total)}</b></div><div class="acoes">`
    + Object.entries(TIPOS).map(([k, t]) => `<button data-tipo="${k}">${t.icone}${t.nome}</button>`).join('')
    + '</div><button class="excluir">Excluir veículo</button>';
  document.querySelectorAll('[data-tipo]').forEach((b) => { b.onclick = () => { location.hash = `v/${v.id}/${b.dataset.tipo}`; }; });
  document.querySelector('.excluir').onclick = () => {
    if (confirm('Excluir o veículo e todos os registros?') && salvar(carregar().filter((x) => x.id !== v.id))) history.back();
  };
}

// Altera um veículo, salva e redesenha a tela
function atualizar(id, mudar) {
  const lista = carregar();
  const v = lista.find((x) => x.id === id);
  v.registros = v.registros || [];
  mudar(v);
  if (salvar(lista)) mostrar();
}

function telaRegistro(v, tipo) {
  const itens = (v.registros || []).filter((r) => r.tipo === tipo).sort((a, b) => b.data.localeCompare(a.data));
  const combustivel = tipo === 'abastecimento';
  $('titulo').textContent = TIPOS[tipo].nome;
  $('tela').innerHTML = `<form>
    ${campo('Data', 'data', `type="date" value="${hoje()}"`)}
    ${combustivel ? campo('Litros', 'litros', 'inputmode="decimal"') : campo(tipo === 'despesa' ? 'Descrição' : 'Serviço', 'texto', 'maxlength="60"')}
    ${campo('Valor total (R$)', 'valor', 'inputmode="decimal"')}
    ${tipo === 'despesa' ? '' : campo('Quilometragem', 'km', `inputmode="numeric" value="${v.km}"`)}
    <button class="principal">Salvar</button></form>
    <h2>Registros</h2>`
    + (itens.map((r) => `<div class="registro"><div>${r.litros ? numero(r.litros) + ' litros' : limpo(r.texto)}
        <small>${r.data.split('-').reverse().join('/')}${r.km ? `, ${numero(r.km)} km` : ''}</small></div>
        <b>${reais(r.valor)}</b><button data-id="${r.id}" aria-label="Apagar">✕</button></div>`).join('')
      || '<p class="vazio">Nada anotado ainda.</p>');

  document.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const r = { id: Date.now().toString(36), tipo, data: d.data, valor: decimal(d.valor),
      texto: (d.texto || '').trim(), litros: combustivel ? decimal(d.litros) : 0,
      km: Number((d.km || '').replace(/\D/g, '')) };
    if (!(r.valor >= 0) || (combustivel && !(r.litros > 0))) return avisar('Confira os números.');
    atualizar(v.id, (carro) => { carro.registros.push(r); carro.km = Math.max(carro.km, r.km); });
    avisar('Salvo');
  };
  document.querySelectorAll('.registro button').forEach((b) => {
    b.onclick = () => {
      if (confirm('Apagar este registro?')) atualizar(v.id, (carro) => { carro.registros = carro.registros.filter((r) => r.id !== b.dataset.id); });
    };
  });
}

$('voltar').onclick = () => history.back();
history.replaceState(null, '', location.pathname);
window.onhashchange = mostrar;
mostrar();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
