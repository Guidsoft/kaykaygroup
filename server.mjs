import http from 'node:http';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,chmodSync} from 'node:fs';
import {homedir} from 'node:os';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {decide} from './routes.mjs';

const MAX=1024*1024, WINDOW=24*60*60*1000, RETENTION=30*24*60*60*1000;
export function configFromEnv(env=process.env){
  return {verify:env.META_VERIFY_TOKEN||'',secret:env.META_APP_SECRET||'',phone:env.WHATSAPP_PHONE_NUMBER_ID||'',waba:env.WHATSAPP_BUSINESS_ACCOUNT_ID||'',token:env.WHATSAPP_ACCESS_TOKEN||'',admin:env.ADMIN_TOKEN||'',mode:['pilot','live'].includes(env.MESSAGE_MODE)?env.MESSAGE_MODE:'off',reply:env.AUTO_REPLY==='true',allow:new Set((env.PILOT_RECIPIENTS||'').split(',').map(s=>s.trim().replace(/^\+/,'' )).filter(s=>/^\d{7,15}$/.test(s))),version:/^v\d+\.\d+$/.test(env.GRAPH_API_VERSION||'')?env.GRAPH_API_VERSION:'v25.0',dir:env.DATA_DIR||join(homedir(),'.kaykay-connect')};
}
function secureEqual(a,b){const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length===y.length&&timingSafeEqual(x,y);}
export function verifySignature(raw,signature,secret){return !!secret&&typeof signature==='string'&&secureEqual(signature,'sha256='+createHmac('sha256',secret).update(raw).digest('hex'));}
function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));}
function plain(res,status,body){res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body);}
async function receiveBody(req){let bytes=0;const chunks=[];for await(const c of req){bytes+=c.length;if(bytes>MAX)throw new Error('body too large');chunks.push(c);}return Buffer.concat(chunks);}
function database(dir){
  if(dir!==':memory:'){mkdirSync(dir,{recursive:true,mode:0o700});chmodSync(dir,0o700);}
  const file=dir===':memory:'?':memory:':join(dir,'connect.sqlite');
  const db=new DatabaseSync(file);
  if(file!==':memory:')chmodSync(file,0o600);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS contacts (sender TEXT PRIMARY KEY, entity TEXT NOT NULL, lang TEXT NOT NULL, muted INTEGER NOT NULL, stage TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS enquiries (id TEXT PRIMARY KEY, sender TEXT NOT NULL, entity TEXT NOT NULL, kind TEXT NOT NULL, received INTEGER NOT NULL, message_type TEXT NOT NULL, reply TEXT, delivery TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, retry_at INTEGER NOT NULL DEFAULT 0, outgoing_id TEXT);
    CREATE INDEX IF NOT EXISTS enquiry_delivery ON enquiries(delivery,retry_at);
    CREATE INDEX IF NOT EXISTS enquiry_entity ON enquiries(entity,received);`);
  return db;
}
export function createService(cfg=configFromEnv(),client=fetch){
  const db=database(cfg.dir), configured=()=>!!(cfg.secret&&/^\d+$/.test(cfg.phone)&&/^\d+$/.test(cfg.waba));
  const isAllowed=n=>cfg.mode==='live'||(cfg.mode==='pilot'&&cfg.allow.has(n));
  const canReply=()=>cfg.reply&&cfg.token&&configured()&&cfg.mode!=='off';
  const getContact=db.prepare('SELECT * FROM contacts WHERE sender=?');
  const find=db.prepare('SELECT id FROM enquiries WHERE id=?');
  const insert=db.prepare('INSERT INTO enquiries (id,sender,entity,kind,received,message_type,reply,delivery) VALUES (?,?,?,?,?,?,?,?)');
  const update=db.prepare('INSERT INTO contacts VALUES (?,?,?,?,?,?) ON CONFLICT(sender) DO UPDATE SET entity=excluded.entity,lang=excluded.lang,muted=excluded.muted,stage=excluded.stage,updated=excluded.updated');
  function accept(msg,value){
    if(!msg||typeof msg.id!=='string'||msg.id.length>250||!/^\d{7,15}$/.test(msg.from||'')||!isAllowed(msg.from)||find.get(msg.id))return false;
    const timestamp=Number(msg.timestamp)*1000, now=Date.now();
    if(!Number.isFinite(timestamp)||timestamp>now+300000||now-timestamp>WINDOW)return false;
    const type=typeof msg.type==='string'?msg.type.slice(0,40):'unknown';
    // No raw message text, media, customer names or payloads are persisted. Only routing metadata.
    const text=type==='text'?String(msg.text?.body||'').slice(0,4000):type==='interactive'?String(msg.interactive?.list_reply?.id||msg.interactive?.button_reply?.id||'').slice(0,200):'';
    let d=decide(text,getContact.get(msg.from)||{});
    if(type!=='text'&&type!=='interactive')d={...d,kind:'non-text',reply:null};
    const delivery=d.reply&&canReply()?'queued':'not-sent';
    db.exec('BEGIN IMMEDIATE');
    try{
      if(find.get(msg.id)){db.exec('ROLLBACK');return false;}
      insert.run(msg.id,msg.from,d.route,d.kind,timestamp,type,delivery==='queued'?d.reply:null,delivery);
      update.run(msg.from,d.state.entity,d.state.lang,Number(d.state.muted),d.state.stage,now);
      // Respect STOP across any already-queued messages.
      if(d.kind==='opt-out')db.prepare("UPDATE enquiries SET delivery='paused',reply=NULL WHERE sender=? AND delivery='queued' AND id<>?").run(msg.from,msg.id);
      db.exec('COMMIT');return true;
    }catch(e){db.exec('ROLLBACK');throw e;}
  }
  let processing=false;
  async function drain(){
    if(processing||!canReply())return;
    processing=true;
    try{
      const rows=db.prepare("SELECT * FROM enquiries WHERE delivery='queued' AND retry_at<=? ORDER BY received LIMIT 20").all(Date.now());
      for(const row of rows){
        if(!isAllowed(row.sender)||Date.now()-row.received>=WINDOW||(getContact.get(row.sender)?.muted&&row.kind!=='opt-out')){
          db.prepare("UPDATE enquiries SET delivery='expired',reply=NULL WHERE id=?").run(row.id);continue;
        }
        // Atomically claim before sending. Ambiguous transport failures are not retried automatically.
        if(!db.prepare("UPDATE enquiries SET delivery='sending',attempts=attempts+1 WHERE id=? AND delivery='queued'").run(row.id).changes)continue;
        try{
          const resp=await client(`https://graph.facebook.com/${cfg.version}/${cfg.phone}/messages`,{
            method:'POST',headers:{Authorization:`Bearer ${cfg.token}`,'Content-Type':'application/json'},
            body:JSON.stringify({messaging_product:'whatsapp',recipient_type:'individual',to:row.sender,type:'text',text:{preview_url:false,body:row.reply}}),signal:AbortSignal.timeout(10000)
          });
          let result={};try{result=await resp.json();}catch{}
          if(resp.ok&&typeof result.messages?.[0]?.id==='string')db.prepare("UPDATE enquiries SET delivery='accepted',reply=NULL,outgoing_id=? WHERE id=?").run(result.messages[0].id,row.id);
          else if(resp.status===429&&row.attempts<3)db.prepare("UPDATE enquiries SET delivery='queued',retry_at=? WHERE id=?").run(Date.now()+Math.pow(2,row.attempts)*60000,row.id);
          else db.prepare("UPDATE enquiries SET delivery='failed',reply=NULL WHERE id=?").run(row.id);
        }catch{db.prepare("UPDATE enquiries SET delivery='uncertain',reply=NULL WHERE id=?").run(row.id);}
      }
    }finally{processing=false;}
  }
  const timer=setInterval(()=>{drain().catch(()=>console.error('queue processing failed'));},3000);timer.unref();
  const clean=()=>{const cutoff=Date.now()-RETENTION;db.prepare('DELETE FROM enquiries WHERE received<?').run(cutoff);db.prepare('DELETE FROM contacts WHERE updated<? AND muted=0').run(cutoff);};
  clean();const retention=setInterval(clean,86400000);retention.unref();
  const server=http.createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://localhost');
      if(req.method==='GET'&&(url.pathname==='/'||url.pathname==='/health'))return json(res,200,{service:'Kay Kay Group Connect',version:'1.0.0',status:'ok',webhook:'/webhooks/whatsapp'});
      if(url.pathname==='/webhooks/whatsapp'&&req.method==='GET'){
        if(!cfg.verify)return plain(res,503,'Webhook verification not configured');
        const mode=url.searchParams.get('hub.mode'),token=url.searchParams.get('hub.verify_token'),challenge=url.searchParams.get('hub.challenge');
        return mode==='subscribe'&&challenge&&challenge.length<256&&secureEqual(token,cfg.verify)?plain(res,200,challenge):plain(res,403,'Verification failed');
      }
      if(url.pathname==='/webhooks/whatsapp'&&req.method==='POST'){
        if(!configured())return json(res,503,{error:'Webhook authentication is not configured'});
        if(Number(req.headers['content-length']||0)>MAX)return json(res,413,{error:'Request too large'});
        let raw;try{raw=await receiveBody(req);}catch{return json(res,413,{error:'Request too large'});}
        if(!verifySignature(raw,req.headers['x-hub-signature-256'],cfg.secret))return json(res,401,{error:'Invalid signature'});
        let data;try{data=JSON.parse(raw);}catch{return json(res,400,{error:'Invalid JSON'});}
        if(data?.object!=='whatsapp_business_account'||!Array.isArray(data.entry))return json(res,200,{received:true});
        for(const entry of data.entry){
          if(String(entry?.id)!==cfg.waba||!Array.isArray(entry.changes))continue;
          for(const change of entry.changes){
            const value=change?.value;
            if(change?.field!=='messages'||String(value?.metadata?.phone_number_id)!==cfg.phone)continue;
            if(Array.isArray(value.messages))for(const msg of value.messages)accept(msg,value);
            if(Array.isArray(value.statuses))for(const s of value.statuses)if(typeof s?.id==='string'&&['sent','delivered','read','failed'].includes(s.status))db.prepare("UPDATE enquiries SET delivery=? WHERE outgoing_id=? AND delivery NOT IN ('read','failed') AND (delivery<>'delivered' OR ? IN ('read','failed'))").run(s.status,s.id,s.status);
          }
        }
        json(res,200,{received:true});setImmediate(()=>drain().catch(()=>console.error('queue processing failed')));return;
      }
      if(req.method==='GET'&&url.pathname==='/admin/enquiries'){
        if(!cfg.admin)return json(res,404,{error:'Not found'});
        if(!secureEqual(req.headers.authorization,'Bearer '+cfg.admin))return json(res,401,{error:'Unauthorized'});
        const entity=url.searchParams.get('entity'),limit=Math.min(100,Math.max(1,Number(url.searchParams.get('limit'))||50));
        const fields='id,sender,entity,kind,received,message_type,delivery';
        const rows=entity?db.prepare(`SELECT ${fields} FROM enquiries WHERE entity=? ORDER BY received DESC LIMIT ?`).all(entity,limit):db.prepare(`SELECT ${fields} FROM enquiries ORDER BY received DESC LIMIT ?`).all(limit);
        return json(res,200,{enquiries:rows});
      }
      return json(res,404,{error:'Not found'});
    }catch{if(!res.headersSent)json(res,500,{error:'Internal server error'});else res.end();console.error('request processing failed');}
  });
  server.requestTimeout=15000;server.headersTimeout=10000;
  server.on('close',()=>{clearInterval(timer);clearInterval(retention);db.close();});
  return {server,db,drain};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {server}=createService();const port=Number(process.env.PORT||3000);
  server.listen(port,'0.0.0.0',()=>console.log('Kay Kay Group Connect listening'));
  for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>server.close(()=>process.exit(0)));
}
