/* ==========================================================
   Ateliê Íris Estética
   1) Agendamento de procedimentos com profissional
   2) Reserva de equipe de maquiagem para eventos
   Tudo em JavaScript puro, salvo no localStorage.
   ========================================================== */

// ---------- Configuração ----------
const WHATSAPP_ATELIE = '5551999999999'; // troque pelo número real

const CATEGORIAS = [
  { id: 'todas', nome: 'Todas' },
  { id: 'pele', nome: 'Pele' },
  { id: 'sobrancelha', nome: 'Sobrancelhas' },
  { id: 'cilios', nome: 'Cílios' },
  { id: 'maquiagem', nome: 'Maquiagem' }
];

const PROCEDIMENTOS = [
  { id: 'limpeza',   cat: 'pele',        nome: 'Limpeza de pele profunda', min: 90,  preco: 180 },
  { id: 'peeling',   cat: 'pele',        nome: 'Peeling de diamante',      min: 60,  preco: 220 },
  { id: 'hidra',     cat: 'pele',        nome: 'Hidratação facial',        min: 60,  preco: 150 },
  { id: 'design',    cat: 'sobrancelha', nome: 'Design de sobrancelhas',   min: 30,  preco: 60 },
  { id: 'henna',     cat: 'sobrancelha', nome: 'Design com henna',         min: 60,  preco: 85 },
  { id: 'lash',      cat: 'cilios',      nome: 'Lash lifting',             min: 60,  preco: 150 },
  { id: 'social',    cat: 'maquiagem',   nome: 'Maquiagem social',         min: 60,  preco: 180 },
  { id: 'aula',      cat: 'maquiagem',   nome: 'Aula de automaquiagem',    min: 120, preco: 320 }
];

const PROFISSIONAIS = [
  { id: 'camila',  nome: 'Camila Rocha',  cargo: 'Esteticista',             hab: ['pele'],                  cor: '#7a2e45' },
  { id: 'bianca',  nome: 'Bianca Lopes',  cargo: 'Designer de olhar',       hab: ['sobrancelha', 'cilios'], cor: '#b8874a' },
  { id: 'juliana', nome: 'Juliana Prado', cargo: 'Maquiadora',              hab: ['maquiagem'],             cor: '#4f1d2d' },
  { id: 'renata',  nome: 'Renata Alves',  cargo: 'Esteticista e maquiadora', hab: ['pele', 'maquiagem'],    cor: '#a0596d' }
];

const TIPOS_EVENTO = ['Casamento', 'Formatura', '15 anos', 'Ensaio fotográfico', 'Corporativo'];

// Equipe disponível para eventos e regras de cálculo
const EQUIPE = { maquiadoras: 6, cabeleireiras: 4 };
const EVENTO = {
  minutosMaquiagem: 60, minutosPenteado: 45, janelaMaxima: 240, preparo: 15,
  precoMaquiagem: 180, precoPenteado: 150, precoCilios: 40, precoNoiva: 1200,
  taxaDeslocamento: 90, descontoGrupo: 0.10, grupoMinimo: 8, sinal: 0.30, antecedenciaDias: 7
};

const HORA_ABRE = 9, HORA_FECHA = 19, INTERVALO = 30;
const DIAS_FECHADOS = [0, 1]; // domingo e segunda

// ---------- Utilitários ----------
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pad = (n) => String(n).padStart(2, '0');
const chave = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const deChave = (k) => { const [a, m, d] = k.split('-').map(Number); return new Date(a, m - 1, d); };
const paraMin = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const paraHora = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const duracao = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? pad(m % 60) : ''}` : `${m} min`);
const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dataLonga = (k) => deChave(k).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });

const SLOTS = [];
for (let m = HORA_ABRE * 60; m < HORA_FECHA * 60; m += INTERVALO) SLOTS.push(paraHora(m));

const banco = {
  ler() { try { return JSON.parse(localStorage.getItem('iris_agenda')) || []; } catch { return []; } },
  salvar(v) { try { localStorage.setItem('iris_agenda', JSON.stringify(v)); } catch { /* sem storage */ } }
};
let registros = banco.ler();

// Hash simples: gera ocupações de demonstração sempre iguais
function hash(texto) {
  // FNV-1a com mistura final: espalha bem os valores
  let h = 2166136261;
  for (const c of texto) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return h >>> 0;
}

// Máscara de telefone para todos os campos .mascara-tel
$$('.mascara-tel').forEach((el) => el.addEventListener('input', () => {
  const d = el.value.replace(/\D/g, '').slice(0, 11);
  el.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
}));

/* ==========================================================
   1) PROCEDIMENTOS
   ========================================================== */
const proc = { categoria: 'todas', id: null, prof: null, data: null, hora: null };

function ocupado(profId, data, i) {
  if (hash(profId + data + SLOTS[i]) % 100 < 25) return true; // agenda de demonstração
  return registros.some((r) => r.tipo === 'proc' && r.prof === profId && r.data === data &&
    i >= SLOTS.indexOf(r.hora) && i < SLOTS.indexOf(r.hora) + r.min / INTERVALO);
}
function livre(profId, data, inicio, qtd) {
  if (inicio + qtd > SLOTS.length) return false;
  for (let i = inicio; i < inicio + qtd; i++) if (ocupado(profId, data, i)) return false;
  return true;
}

function renderFiltros() {
  $('#filtros').innerHTML = CATEGORIAS.map((c) =>
    `<button type="button" class="filtro ${c.id === proc.categoria ? 'ativo' : ''}" data-cat="${c.id}" aria-pressed="${c.id === proc.categoria}">${c.nome}</button>`).join('');
}
function renderProcs() {
  const lista = PROCEDIMENTOS.filter((p) => proc.categoria === 'todas' || p.cat === proc.categoria);
  $('#procs').innerHTML = lista.map((p) => `
    <label class="proc"><input type="radio" name="proc" value="${p.id}" ${p.id === proc.id ? 'checked' : ''}>
      <b>${p.nome}</b><small>${duracao(p.min)}</small><span class="valor">${brl(p.preco)}</span></label>`).join('');
}
function renderProfs() {
  const p = PROCEDIMENTOS.find((x) => x.id === proc.id);
  if (!p) { $('#profs').innerHTML = '<p class="vazio">Escolha um procedimento primeiro.</p>'; return; }
  const aptas = PROFISSIONAIS.filter((pr) => pr.hab.includes(p.cat));
  if (!aptas.some((a) => a.id === proc.prof)) proc.prof = aptas[0].id;
  $('#profs').innerHTML = aptas.map((pr) => `
    <label class="prof"><input type="radio" name="prof" value="${pr.id}" ${pr.id === proc.prof ? 'checked' : ''}>
      <span class="retrato" style="background:${pr.cor}">${pr.nome.split(' ').map((n) => n[0]).join('')}</span>
      <span><b>${pr.nome}</b><small>${pr.cargo}</small></span></label>`).join('');
}
function renderDias() {
  const hoje = new Date();
  let html = '';
  for (let i = 0; i < 21; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i);
    const fechado = DIAS_FECHADOS.includes(d.getDay()) || (i === 0 && hoje.getHours() >= HORA_FECHA - 1);
    if (!proc.data && !fechado) proc.data = chave(d);
    html += `<button type="button" class="dia ${proc.data === chave(d) ? 'ativo' : ''}" data-dia="${chave(d)}" ${fechado ? 'disabled' : ''}>
      <span>${i === 0 ? 'hoje' : d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span><strong>${pad(d.getDate())}</strong>
      <span>${d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span></button>`;
  }
  $('#dias').innerHTML = html;
}
function renderHorarios() {
  const p = PROCEDIMENTOS.find((x) => x.id === proc.id);
  if (!p || !proc.prof) { $('#horarios').innerHTML = '<p class="vazio">Os horários aparecem depois de escolher procedimento e profissional.</p>'; return; }
  const qtd = Math.ceil(p.min / INTERVALO);
  const agora = new Date();
  const hoje = proc.data === chave(agora);
  let algum = false;
  const html = SLOTS.map((s, i) => {
    const ok = !(hoje && paraMin(s) <= agora.getHours() * 60 + agora.getMinutes() + 30) && livre(proc.prof, proc.data, i, qtd);
    if (ok) algum = true; else if (proc.hora === s) proc.hora = null;
    return `<button type="button" class="horario ${proc.hora === s ? 'ativo' : ''}" data-hora="${s}" ${ok ? '' : 'disabled'}>${s}</button>`;
  }).join('');
  $('#horarios').innerHTML = algum ? html : '<p class="vazio">Sem horários neste dia. Tente outra data ou profissional.</p>';
}
function renderResumoProc() {
  const p = PROCEDIMENTOS.find((x) => x.id === proc.id);
  const pr = PROFISSIONAIS.find((x) => x.id === proc.prof);
  const linhas = [
    ['Procedimento', p ? p.nome : '—'],
    ['Profissional', p && pr ? pr.nome : '—'],
    ['Quando', proc.data && proc.hora ? `${deChave(proc.data).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })} às ${proc.hora}` : '—'],
    ['Duração', p ? duracao(p.min) : '—']
  ];
  $('#resumo-proc').innerHTML = linhas.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join('');
  $('#total-proc').textContent = brl(p ? p.preco : 0);
}
const atualizarProc = () => { renderHorarios(); renderResumoProc(); };

$('#filtros').addEventListener('click', (e) => {
  const b = e.target.closest('.filtro'); if (!b) return;
  proc.categoria = b.dataset.cat; renderFiltros(); renderProcs();
});
$('#procs').addEventListener('change', (e) => { proc.id = e.target.value; proc.hora = null; renderProfs(); atualizarProc(); });
$('#profs').addEventListener('change', (e) => { proc.prof = e.target.value; atualizarProc(); });
$('#dias').addEventListener('click', (e) => {
  const b = e.target.closest('.dia'); if (!b || b.disabled) return;
  proc.data = b.dataset.dia; $$('.dia').forEach((x) => x.classList.toggle('ativo', x === b)); atualizarProc();
});
$('#horarios').addEventListener('click', (e) => {
  const b = e.target.closest('.horario'); if (!b || b.disabled) return;
  proc.hora = b.dataset.hora; $$('.horario').forEach((x) => x.classList.toggle('ativo', x === b)); renderResumoProc();
});

$('#form-proc').addEventListener('submit', (e) => {
  e.preventDefault();
  const erro = $('#erro-proc');
  const nome = $('#p-nome').value.trim(), tel = $('#p-tel').value.replace(/\D/g, '');
  $('#p-nome').classList.toggle('invalido', !nome);
  $('#p-tel').classList.toggle('invalido', tel.length < 10);
  const p = PROCEDIMENTOS.find((x) => x.id === proc.id);
  if (!p) return (erro.textContent = 'Escolha um procedimento.');
  if (!proc.hora) return (erro.textContent = 'Escolha a data e o horário.');
  if (!nome || tel.length < 10) return (erro.textContent = 'Preencha nome e WhatsApp com DDD.');
  if (!livre(proc.prof, proc.data, SLOTS.indexOf(proc.hora), Math.ceil(p.min / INTERVALO))) { erro.textContent = 'Esse horário acabou de ser ocupado.'; return renderHorarios(); }
  erro.textContent = '';

  const r = { tipo: 'proc', id: Date.now(), proc: p.id, prof: proc.prof, data: proc.data, hora: proc.hora, min: p.min, valor: p.preco, nome, tel: $('#p-tel').value, obs: $('#p-obs').value.trim() };
  registros.push(r); banco.salvar(registros);
  const pr = PROFISSIONAIS.find((x) => x.id === r.prof);
  abrirModal('Horário confirmado!', `${p.nome} com ${pr.nome}\n${dataLonga(r.data)} às ${r.hora}`,
    `Olá! Agendei pelo site:\n${p.nome} com ${pr.nome}\n${dataLonga(r.data)} às ${r.hora}\nNome: ${nome}${r.obs ? `\nObs.: ${r.obs}` : ''}`);
  e.target.reset(); proc.id = null; proc.hora = null;
  renderProcs(); renderProfs(); atualizarProc(); renderAgenda();
});

/* ==========================================================
   2) EQUIPE PARA EVENTOS
   ========================================================== */
const ev = { tipo: TIPOS_EVENTO[0], pessoas: 6 };

// Quantas profissionais já estão comprometidas numa data
function equipeUsada(data) {
  const sabado = deChave(data).getDay() === 6;
  const demo = sabado ? 2 + (hash(data) % 3) : hash(data) % 2; // sábados são mais disputados
  const usada = { maquiadoras: demo, cabeleireiras: Math.floor(demo / 2) };
  registros.filter((r) => r.tipo === 'evento' && r.data === data).forEach((r) => {
    usada.maquiadoras += r.equipe.maquiadoras; usada.cabeleireiras += r.equipe.cabeleireiras;
  });
  return usada;
}

function calcularEvento() {
  const n = ev.pessoas;
  const penteado = $('#e-penteado').checked, cilios = $('#e-cilios').checked, noiva = $('#e-noiva').checked;
  const domicilio = document.querySelector('input[name="local"]:checked').value === 'domicilio';

  // Equipe: cada maquiadora faz 1 maquiagem por hora dentro da janela máxima
  const maqConvidadas = Math.max(1, Math.ceil((n * EVENTO.minutosMaquiagem) / EVENTO.janelaMaxima));
  const maquiadoras = maqConvidadas + (noiva ? 1 : 0);
  const cabeleireiras = penteado ? Math.max(1, Math.ceil((n * EVENTO.minutosPenteado) / EVENTO.janelaMaxima)) : 0;

  // Tempo real de trabalho e horário de chegada
  const tempoMaq = Math.ceil(n / maqConvidadas) * EVENTO.minutosMaquiagem;
  const tempoCab = penteado ? Math.ceil(n / cabeleireiras) * EVENTO.minutosPenteado : 0;
  const tempo = Math.max(tempoMaq, tempoCab, noiva ? 150 : 0);
  const pronto = paraMin($('#e-pronto').value || '15:00');
  const chegada = paraHora(Math.max(0, pronto - tempo - EVENTO.preparo));

  // Valores
  let porPessoa = EVENTO.precoMaquiagem + (penteado ? EVENTO.precoPenteado : 0) + (cilios ? EVENTO.precoCilios : 0);
  let servicos = porPessoa * n;
  const desconto = n >= EVENTO.grupoMinimo ? servicos * EVENTO.descontoGrupo : 0;
  const taxa = domicilio ? EVENTO.taxaDeslocamento * (maquiadoras + cabeleireiras) : 0;
  const total = servicos - desconto + (noiva ? EVENTO.precoNoiva : 0) + taxa;

  return { n, penteado, cilios, noiva, domicilio, maquiadoras, cabeleireiras, tempo, chegada, porPessoa, servicos, desconto, taxa, total };
}

function renderEvento() {
  const c = calcularEvento();
  $('#e-pessoas').textContent = c.n;
  $('#campo-endereco').hidden = !c.domicilio;

  // Bolinhas da equipe
  const bolas = [
    ...Array(c.maquiadoras - (c.noiva ? 1 : 0)).fill('<span class="membro membro--make" title="Maquiadora">MK</span>'),
    ...(c.noiva ? ['<span class="membro membro--noiva" title="Maquiadora da noiva">♛</span>'] : []),
    ...Array(c.cabeleireiras).fill('<span class="membro membro--cabelo" title="Cabeleireira">HS</span>')
  ];
  $('#equipe-visual').innerHTML = bolas.join('') + '<span class="legenda"><span>MK maquiadora</span>' + (c.cabeleireiras ? '<span>HS cabeleireira</span>' : '') + (c.noiva ? '<span>♛ exclusiva da noiva</span>' : '') + '</span>';

  const linhas = [
    ['Equipe', `${c.maquiadoras} maquiadora${c.maquiadoras > 1 ? 's' : ''}${c.cabeleireiras ? ` + ${c.cabeleireiras} cabeleireira${c.cabeleireiras > 1 ? 's' : ''}` : ''}`],
    ['Chegada da equipe', c.chegada],
    ['Tempo de produção', duracao(c.tempo)],
    [`${c.n} × ${brl(c.porPessoa)}`, brl(c.servicos)]
  ];
  if (c.desconto) linhas.push([`Desconto grupo (${EVENTO.descontoGrupo * 100}%)`, `− ${brl(c.desconto)}`]);
  if (c.noiva) linhas.push(['Pacote noiva/debutante', brl(EVENTO.precoNoiva)]);
  if (c.taxa) linhas.push(['Deslocamento', brl(c.taxa)]);
  $('#resumo-evento').innerHTML = linhas.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join('');
  $('#total-evento').textContent = brl(c.total);
  $('#sinal').textContent = `Sinal para reservar: ${brl(c.total * EVENTO.sinal)}`;

  // Disponibilidade da data
  const data = $('#e-data').value, aviso = $('#disponibilidade');
  aviso.className = 'disponibilidade';
  if (!data) { aviso.textContent = ''; return c; }
  const usada = equipeUsada(data);
  const restamMaq = EQUIPE.maquiadoras - usada.maquiadoras, restamCab = EQUIPE.cabeleireiras - usada.cabeleireiras;
  if (c.maquiadoras > restamMaq || c.cabeleireiras > restamCab) {
    aviso.classList.add('lotado');
    aviso.textContent = `Nesta data só temos ${Math.max(0, restamMaq)} maquiadora(s) e ${Math.max(0, restamCab)} cabeleireira(s) livres. Reduza o grupo ou escolha outra data.`;
  } else if (restamMaq - c.maquiadoras <= 1) {
    aviso.classList.add('alerta');
    aviso.textContent = 'Últimas vagas de equipe nesta data.';
  } else {
    aviso.textContent = `Data disponível: ${restamMaq} maquiadoras e ${restamCab} cabeleireiras livres.`;
  }
  return c;
}

$('#tipos').innerHTML = TIPOS_EVENTO.map((t, i) =>
  `<label class="tipo"><input type="radio" name="tipo" value="${t}" ${i === 0 ? 'checked' : ''}>${t}</label>`).join('');
$('#tipos').addEventListener('change', (e) => { ev.tipo = e.target.value; });
document.querySelector('.stepper').addEventListener('click', (e) => {
  const b = e.target.closest('[data-passo]'); if (!b) return;
  ev.pessoas = Math.min(30, Math.max(1, ev.pessoas + Number(b.dataset.passo)));
  renderEvento();
});
$('#form-evento').addEventListener('input', renderEvento);
$('#form-evento').addEventListener('change', renderEvento);

const minData = new Date(); minData.setDate(minData.getDate() + EVENTO.antecedenciaDias);
$('#e-data').min = chave(minData);

$('#form-evento').addEventListener('submit', (e) => {
  e.preventDefault();
  const erro = $('#erro-evento');
  const c = renderEvento();
  const data = $('#e-data').value, nome = $('#e-nome').value.trim(), tel = $('#e-tel').value.replace(/\D/g, '');
  const endereco = $('#e-endereco').value.trim();
  $('#e-data').classList.toggle('invalido', !data);
  $('#e-nome').classList.toggle('invalido', !nome);
  $('#e-tel').classList.toggle('invalido', tel.length < 10);
  if (!data) return (erro.textContent = 'Escolha a data do evento.');
  if (data < $('#e-data').min) return (erro.textContent = `Reservas com pelo menos ${EVENTO.antecedenciaDias} dias de antecedência.`);
  if (c.domicilio && !endereco) return (erro.textContent = 'Informe o endereço do evento.');
  if (!nome || tel.length < 10) return (erro.textContent = 'Preencha nome e WhatsApp com DDD.');
  if ($('#disponibilidade').classList.contains('lotado')) return (erro.textContent = 'Não há equipe suficiente nesta data.');
  erro.textContent = '';

  const r = {
    tipo: 'evento', id: Date.now(), evento: ev.tipo, data, pronto: $('#e-pronto').value, chegada: c.chegada,
    pessoas: c.n, penteado: c.penteado, cilios: c.cilios, noiva: c.noiva,
    local: c.domicilio ? endereco : 'No ateliê',
    equipe: { maquiadoras: c.maquiadoras, cabeleireiras: c.cabeleireiras },
    valor: c.total, sinal: c.total * EVENTO.sinal, nome, tel: $('#e-tel').value
  };
  registros.push(r); banco.salvar(registros);
  abrirModal('Equipe pré-reservada!',
    `${r.evento} em ${dataLonga(r.data)}\n${r.equipe.maquiadoras} maquiadora(s)${r.equipe.cabeleireiras ? ` e ${r.equipe.cabeleireiras} cabeleireira(s)` : ''}, chegada às ${r.chegada}\nSinal de ${brl(r.sinal)} para garantir a data.`,
    `Olá! Quero reservar a equipe:\n${r.evento} — ${dataLonga(r.data)}\n${r.pessoas} pessoas, prontas até ${r.pronto}\nLocal: ${r.local}\nOrçamento: ${brl(r.valor)} (sinal ${brl(r.sinal)})\nNome: ${nome}`);
  renderEvento(); renderAgenda();
});

/* ==========================================================
   MODAL E MINHA AGENDA
   ========================================================== */
function abrirModal(titulo, texto, msgWhats) {
  $('#modal-titulo').textContent = titulo;
  $('#modal-texto').textContent = texto;
  $('#modal-whats').href = `https://wa.me/${WHATSAPP_ATELIE}?text=${encodeURIComponent(msgWhats)}`;
  $('#modal').showModal();
}
$('#modal-fechar').addEventListener('click', () => $('#modal').close());

function renderAgenda() {
  const lista = [...registros].sort((a, b) => (a.data + (a.hora || a.pronto)).localeCompare(b.data + (b.hora || b.pronto)));
  $('#contador').textContent = lista.filter((r) => r.data >= chave(new Date())).length;
  if (!lista.length) { $('#lista-agenda').innerHTML = '<div class="vazio-grande">Nada marcado ainda. Que tal se cuidar esta semana?</div>'; return; }
  $('#lista-agenda').innerHTML = lista.map((r) => {
    if (r.tipo === 'proc') {
      const p = PROCEDIMENTOS.find((x) => x.id === r.proc), pr = PROFISSIONAIS.find((x) => x.id === r.prof);
      return `<article class="item"><span class="etiqueta">Procedimento</span>
        <h3>${escapar(p.nome)}</h3>
        <p>${escapar(dataLonga(r.data))} às ${r.hora} · com ${escapar(pr.nome)}</p>
        <p>${brl(r.valor)} · ${duracao(r.min)}</p>
        <div class="acoes"><button class="btn btn--linha btn--mini" data-cancelar="${r.id}">Cancelar</button></div></article>`;
    }
    return `<article class="item"><span class="etiqueta etiqueta--evento">Equipe para evento</span>
      <h3>${escapar(r.evento)} · ${r.pessoas} pessoas</h3>
      <p>${escapar(dataLonga(r.data))} · prontas até ${r.pronto} · chegada ${r.chegada}</p>
      <p>${r.equipe.maquiadoras} maquiadora(s)${r.equipe.cabeleireiras ? ` + ${r.equipe.cabeleireiras} cabeleireira(s)` : ''} · ${escapar(r.local)}</p>
      <p>Total ${brl(r.valor)} · aguardando sinal de ${brl(r.sinal)}</p>
      <div class="acoes"><button class="btn btn--linha btn--mini" data-cancelar="${r.id}">Cancelar reserva</button></div></article>`;
  }).join('');
}
$('#lista-agenda').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cancelar]'); if (!b) return;
  if (!b.dataset.ok) {
    b.dataset.ok = '1'; const txt = b.textContent; b.textContent = 'Toque de novo para confirmar';
    setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = txt; } }, 3000);
    return;
  }
  registros = registros.filter((r) => r.id !== Number(b.dataset.cancelar));
  banco.salvar(registros); renderAgenda(); renderHorarios(); renderEvento();
});

// ---------- Abas ----------
document.querySelector('.abas').addEventListener('click', (e) => {
  const a = e.target.closest('.aba'); if (!a) return;
  $$('.aba').forEach((x) => x.classList.toggle('ativa', x === a));
  $$('.painel').forEach((p) => { p.hidden = p.id !== a.dataset.aba; });
  if (a.dataset.aba === 'agenda') renderAgenda();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ---------- Início ----------
renderFiltros(); renderProcs(); renderProfs(); renderDias(); atualizarProc();
renderEvento(); renderAgenda();
