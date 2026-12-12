import crypto from 'crypto';
export default async function handler(req,res){
 if(req.method==='POST'){
  const {usuario,senha,user,password}=req.body||{};
  const u=usuario||user, p=senha||password;
  const eu=process.env.PANEL_USER||'admin', ep=process.env.PANEL_PASSWORD||'admin';
  if(u===eu && p===ep){
   const token=crypto.createHmac('sha256',ep).update(eu).digest('hex');
   res.setHeader('Set-Cookie',`ipa_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`);
   return res.status(200).json({ok:true});
  }
  return res.status(401).json({ok:false,error:'Usuário ou senha incorretos'});
 }
 return res.status(405).json({ok:false});
}
