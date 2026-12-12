import crypto from 'crypto';
function authed(req){
 const eu=process.env.PANEL_USER||'admin', ep=process.env.PANEL_PASSWORD||'admin';
 const token=crypto.createHmac('sha256',ep).update(eu).digest('hex');
 return (req.headers.cookie||'').includes('ipa_session='+token);
}
export default async function handler(req,res){
 const url=process.env.APPS_SCRIPT_URL;
 if(!url) return res.status(500).json({ok:false,error:'APPS_SCRIPT_URL não configurada'});
 const isPublicBooking = req.method==='POST' && !(req.body && req.body.acao);
 if(!isPublicBooking && !authed(req)) return res.status(401).json({ok:false,error:'Faça login no painel'});
 const target=req.method==='GET'?url+'?acao=listar&aba='+encodeURIComponent(req.query.aba||'Agendamentos'):url;
 const init=req.method==='GET'?{method:'GET'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req.body||{})};
 const r=await fetch(target,init); const text=await r.text();
 res.status(200).setHeader('Content-Type','application/json').send(text);
}
