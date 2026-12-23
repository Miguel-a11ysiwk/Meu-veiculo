// Meu Veículo - Etapa 1
const CHAVE = 'meuVeiculo.veiculos';
const $ = (id) => document.getElementById(id);
let fotoAtual = ''; // foto escolhida no formulário (texto em base64)

/* ---------- Dados (localStorage) ---------- */
function carregar() {
  try { return JSON.parse(localStorage.getItem(CHAVE)) || []; }
  catch { return []; }
}
function salvar(veiculos) {
  try { localStorage.setItem(CHAVE, JSON.stringify(veiculos)); return true; }
  catch { avisar('Não foi possível salvar. Tente sem foto.'); return false; }
}

/* ---------- Utilidades ---------- */
// Cria um elemento. Usar textContent evita que o texto digitado vire HTML.
function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto) el.textContent = texto;
  return el;
}
function criarImagem(src, classe) {
  const img = criar('img', classe);
  img.src = src;
  img.alt = 'Foto do veículo';
  return img;
}
const formatarKm = (km) => Number(km).toLocaleString('pt-BR');

let tempoAviso;
function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').classList.add('visivel');
  clearTimeout(tempoAviso);
  tempoAviso = setTimeout(() => $('aviso').classList.remove('visivel'), 2500);
}

/* ---------- Telas ---------- */
// O endereço (#novo, #v/ID) define a tela, então o botão voltar do Android funciona.
function mostrarTela() {
  const rota = location.hash.slice(1);
  const veiculo = carregar().find((v) => rota === 'v/' + v.id);
  const tela = rota === 'novo' ? 'form' : veiculo ? 'painel' : 'lista';

  for (const nome of ['lista', 'form', 'painel']) $('tela-' + nome).hidden = nome !== tela;
  $('voltar').hidden = tela === 'lista';
  $('titulo').textContent = { lista: 'Meu Veículo', form: 'Novo veículo', painel: 'Painel' }[tela];

  if (tela === 'lista') desenharLista();
  if (tela === 'painel') desenharPainel(veiculo);
  window.scrollTo(0, 0);
}

function desenharLista() {
  const veiculos = carregar();
  $('vazio').hidden = veiculos.length > 0;
  $('lista').replaceChildren(...veiculos.map((v) => {
    const botao = criar('button', 'item');
    const info = criar('div');
    info.append(
      criar('strong', '', `${v.marca} ${v.modelo}`),
      criar('small', '', `${v.ano}, ${formatarKm(v.km)} km`),
      criar('span', 'placa', v.placa)
    );
    botao.append(v.foto ? criarImagem(v.foto, 'miniatura') : criar('span', 'miniatura', '🚗'), info);
    botao.onclick = () => { location.hash = 'v/' + v.id; };
    const li = criar('li');
    li.append(botao);
    return li;
  }));
}

function desenharPainel(v) {
  const km = criar('div', 'km', formatarKm(v.km));
  km.append(criar('span', '', 'km'));
  $('resumo').replaceChildren(
    ...(v.foto ? [criarImagem(v.foto)] : []),
    criar('h2', '', `${v.marca} ${v.modelo}`),
    criar('p', '', `Ano ${v.ano}`),
    criar('span', 'placa', v.placa),
    km
  );
  $('excluir').onclick = () => {
    if (!confirm(`Excluir ${v.marca} ${v.modelo}?`)) return;
    if (salvar(carregar().filter((x) => x.id !== v.id))) history.back();
  };
}

/* ---------- Formulário ---------- */
// Reduz a foto para não lotar o localStorage (limite de cerca de 5 MB).
async function reduzirFoto(arquivo) {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, 800 / Math.max(imagem.width, imagem.height));
  const tela = document.createElement('canvas');
  tela.width = imagem.width * escala;
  tela.height = imagem.height * escala;
  tela.getContext('2d').drawImage(imagem, 0, 0, tela.width, tela.height);
  return tela.toDataURL('image/jpeg', 0.7);
}

function mostrarPrevia(foto) {
  fotoAtual = foto;
  $('previa').src = foto;
  $('previa').hidden = !foto;
  $('foto-texto').hidden = !!foto;
}

$('foto').onchange = async (e) => {
  const arquivo = e.target.files[0];
  if (!arquivo) return;
  try { mostrarPrevia(await reduzirFoto(arquivo)); }
  catch { avisar('Não consegui abrir essa foto.'); }
};

$('form').onsubmit = (e) => {
  e.preventDefault();
  const dados = Object.fromEntries(new FormData(e.target));
  const veiculo = {
    id: Date.now().toString(36),
    marca: dados.marca.trim(),
    modelo: dados.modelo.trim(),
    ano: Number(dados.ano),
    placa: dados.placa.toUpperCase().replace('-', ''),
    km: Number(dados.km),
    foto: fotoAtual
  };
  if (!veiculo.marca || !veiculo.modelo) return avisar('Preencha marca e modelo.');
  if (salvar([...carregar(), veiculo])) {
    history.back(); // volta para a lista
    avisar('Veículo salvo');
  }
};

/* ---------- Navegação e início ---------- */
$('adicionar').onclick = () => {
  $('form').reset();
  mostrarPrevia('');
  location.hash = 'novo';
};
$('voltar').onclick = () => history.back();
document.querySelectorAll('[data-acao]').forEach((botao) => {
  botao.onclick = () => avisar(`${botao.dataset.acao}: chega na Etapa ${botao.dataset.etapa}`);
});
document.querySelector('[name="ano"]').max = new Date().getFullYear() + 1;

// Sempre começa na lista
history.replaceState(null, '', location.pathname);
window.onhashchange = mostrarTela;
mostrarTela();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
