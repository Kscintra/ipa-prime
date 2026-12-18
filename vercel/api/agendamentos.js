// IPA PRIME — API dual-mode (migração Sheets -> Supabase sem quebrar site/painel).
// Sem envs do Supabase: proxy do Apps Script (hoje). Com SUPABASE_URL +
// SUPABASE_SERVICE_ROLE_KEY: Supabase, mesmo JSON que site/painel esperam.
const SB_URL = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const useSupabase = Boolean(SB_URL && SB_KEY);

async function sb(path, init = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`,
      'Content-Type': 'application/json', Prefer: 'return=representation',
      ...(init.headers || {}) },
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${text.slice(0, 200)}`);
  return data;
}
const fmtCriado = (iso) => {
  if (!iso) return '';
  const d = new Date(iso), p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const mapAg = (a) => ({ linha: a.linha, Data: a.data, 'Horário': a.horario,
  Quadra: a.quadra, Modalidade: a.modalidade, Nome: a.nome, WhatsApp: a.whatsapp,
  Status: a.status, 'Criado em': fmtCriado(a.criado_em),
  'Observação': a.observacao || '', Unidade: a.unidade || 'Jaú' });
const mapCamp = (c) => ({ linha: c.linha, Campeonato: c.campeonato,
  Modalidade: c.modalidade, 'Data início': c.data_inicio || '',
  'Data fim': c.data_fim || '', 'Inscrições': c.inscricoes || '', Status: c.status || '' });
const mapTre = (t) => ({ linha: t.linha, Modalidade: t.modalidade, Dia: t.dia || '',
  'Horário': t.horario || '', Professor: t.professor || '',
  Vagas: String(t.vagas ?? ''), Inscritos: String(t.inscritos ?? '') });

async function supabaseHandler(req, res) {
  if (req.method === 'GET') {
    const acao = req.query.acao || 'listar', aba = req.query.aba || '';
    if (acao === 'campeonatos' || aba === 'Campeonatos')
      return res.status(200).json({ ok: true, campeonatos: (await sb('campeonatos?select=*&order=linha.asc')).map(mapCamp) });
    if (acao === 'treinos' || aba === 'Treinos')
      return res.status(200).json({ ok: true, treinos: (await sb('treinos?select=*&order=linha.asc')).map(mapTre) });
    if (acao === 'unidades')
      return res.status(200).json({ ok: true, unidades: [{ Unidade: 'Jaú' }] });
    return res.status(200).json({ ok: true, agendamentos: (await sb('agendamentos?select=*&order=linha.asc')).map(mapAg) });
  }
  const d = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  if (d.acao === 'atualizarStatus') {
    if (!['Confirmado', 'Cancelado', 'Pendente'].includes(d.status))
      return res.status(200).json({ ok: false, erro: 'Status inválido: ' + d.status });
    const filtro = d.linha ? `linha=eq.${encodeURIComponent(d.linha)}`
      : `data=eq.${encodeURIComponent(d.data || '')}&horario=eq.${encodeURIComponent(d.horario || '')}&quadra=eq.${encodeURIComponent(d.quadra || '')}&whatsapp=eq.${encodeURIComponent(d.whatsapp || '')}`;
    await sb(`agendamentos?${filtro}`, { method: 'PATCH', body: JSON.stringify({ status: d.status }) });
    return res.status(200).json({ ok: true, mensagem: 'Status atualizado para ' + d.status + '.' });
  }
  if (d.acao === 'adicionarCampeonato') {
    if (!d.Campeonato || !d.Modalidade)
      return res.status(200).json({ ok: false, erro: 'Falta o nome do campeonato ou a modalidade.' });
    await sb('campeonatos', { method: 'POST', body: JSON.stringify({
      campeonato: d.Campeonato, modalidade: d.Modalidade,
      data_inicio: d['Data início'] || '', data_fim: d['Data fim'] || '',
      inscricoes: d['Inscrições'] || 'Abertas', status: d.Status || 'Em breve' }) });
    return res.status(200).json({ ok: true, mensagem: 'Campeonato cadastrado.' });
  }
  const ag = { data: d.data || d.Data, horario: d.horario || d['Horário'],
    quadra: d.quadra || d.Quadra, modalidade: d.modalidade || d.Modalidade || '',
    nome: d.nome || d.Nome, whatsapp: d.whatsapp || d.WhatsApp,
    observacao: d.observacao || d['Observação'] || '',
    unidade: d.unidade || d.Unidade || 'Jaú', status: 'Pendente' };
  for (const c of ['data', 'horario', 'quadra', 'nome', 'whatsapp'])
    if (!ag[c]) return res.status(200).json({ ok: false, erro: 'Falta o campo: ' + c });
  try { await sb('agendamentos', { method: 'POST', body: JSON.stringify(ag) }); }
  catch (e) {
    if (/409|duplicate/.test(e.message))
      return res.status(200).json({ ok: false, erro: 'Horário já reservado nesta quadra.' });
    throw e;
  }
  return res.status(200).json({ ok: true, mensagem: 'Agendamento registrado como Pendente.' });
}

async function sheetsProxy(req, res) {
  const url = process.env.APPS_SCRIPT_URL;
  if (!url) return res.status(500).json({ ok: false, error: 'APPS_SCRIPT_URL não configurada' });
  const qs = new URLSearchParams(req.query || {}).toString();
  const target = req.method === 'GET' ? url + (qs ? '?' + qs : '?acao=listar&aba=Agendamentos') : url;
  const init = req.method === 'GET' ? { method: 'GET' }
    : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req.body || {}) };
  const r = await fetch(target, init);
  res.status(200).setHeader('Content-Type', 'application/json').send(await r.text());
}

export default async function handler(req, res) {
  try { return useSupabase ? await supabaseHandler(req, res) : await sheetsProxy(req, res); }
  catch (e) { return res.status(500).json({ ok: false, erro: String(e.message || e) }); }
}
