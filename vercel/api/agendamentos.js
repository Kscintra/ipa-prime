// Proxy seguro para o Google Apps Script do IPA PRIME.
// A URL do Apps Script fica guardada como variável de ambiente APPS_SCRIPT_URL na Vercel,
// nunca no código do site. O site chama /api/agendamentos e a Vercel repassa para a planilha.
export default async function handler(req, res) {
  const url = process.env.APPS_SCRIPT_URL;
  if (!url) return res.status(500).json({ ok: false, error: 'APPS_SCRIPT_URL não configurada' });
  const target = req.method === 'GET' ? url + '?acao=listar&aba=' + encodeURIComponent(req.query.aba || 'Agendamentos') : url;
  const init = req.method === 'GET' ? { method: 'GET' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req.body || {}) };
  const r = await fetch(target, init);
  const text = await r.text();
  res.status(200).setHeader('Content-Type', 'application/json').send(text);
}
