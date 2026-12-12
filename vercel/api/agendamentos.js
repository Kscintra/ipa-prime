import crypto from 'crypto';
function authed(req){const eu=process.env.PANEL_USER||'admin',ep=process.env.PANEL_PASSWORD||'admin';const t=crypto.createHmac('sha256',ep).update(eu).digest('hex');return (req.headers.cookie||'').includes('ipa_session='+t);}
function normData(v){if(!v)return '';const s=String(v).trim();let m=s.match(/(\d{2})\/(\d{2})\/(\d{4})/);if(m)return m[3]+'-'+m[2]+'-'+m[1];const d=new Date(s);if(!isNaN(d)){const p=new Date(d.getTime()+3*3600*1000);return p.toISOString().slice(0,10);}return s;}
function normHora(v){if(!v)return '';const s=String(v).trim();let m=s.match(/(\d{1,2}):(\d{2})/);if(m && !s.includes('GMT'))return m[1].padStart(2,'0')+':'+m[2];const d=new Date(s);if(!isNaN(d)){let mins=Math.round((d.getUTCHours()*60+d.getUTCMinutes())/30)*30;mins=((mins%1440)+1440)%1440;return String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');}return s;}
export default async function handler(req,res){
 const url=process.env.APPS_SCRIPT_URL;
 if(!url)return res.status(500).json({ok:false,error:'APPS_SCRIPT_URL não configurada'});
 const pub=req.method==='POST'&&!(req.body&&req.body.acao);
 if(!pub&&!authed(req))return res.status(401).json({ok:false,error:'Faça login no painel'});
 if(pub){
  try{
   const lr=await fetch(url+'?acao=listar&aba=Agendamentos');const lj=await lr.json();
   const list=lj.agendamentos||[];
   const nd=normData(req.body.Data),nh=normHora(req.body['Horário']),nq=String(req.body.Quadra||'').trim().toLowerCase();
   const clash=list.some(a=>String(a.Status||'').toLowerCase()!=='cancelado'&&normData(a.Data)===nd&&normHora(a['Horário'])===nh&&String(a.Quadra||'').trim().toLowerCase()===nq);
   if(clash)return res.status(409).json({ok:false,error:'Horário já ocupado nesta quadra. Escolha outro horário ou outra quadra.'});
  }catch(e){}
 }
 const target=req.method==='GET'?url+'?acao=listar&aba='+encodeURIComponent(req.query.aba||'Agendamentos'):url;
 const init=req.method==='GET'?{method:'GET'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req.body||{})};
 const r=await fetch(target,init);const text=await r.text();
 res.status(200).setHeader('Content-Type','application/json').send(text);
}
