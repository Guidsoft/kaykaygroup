import http from 'node:http';
import {createHmac,timingSafeEqual,randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,chmodSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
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
export function createService(cfg=configFromEnv(),client=fetch,logger=record=>console.log(JSON.stringify(record))){
  // Only fixed event names, internal request IDs and aggregate counts are logged.
  // Never include the payload, credentials, sender, message IDs or message text.
  const log=(event,fields={})=>logger({timestamp:new Date().toISOString(),event,...fields});
  const db=database(cfg.dir), configured=()=>!!(cfg.secret&&/^\d+$/.test(cfg.phone)&&/^\d+$/.test(cfg.waba));
  const isAllowed=n=>cfg.mode==='live'||(cfg.mode==='pilot'&&cfg.allow.has(n));
  const canReply=()=>cfg.reply&&cfg.token&&configured()&&cfg.mode!=='off';
  const getContact=db.prepare('SELECT * FROM contacts WHERE sender=?');
  const find=db.prepare('SELECT id FROM enquiries WHERE id=?');
  const insert=db.prepare('INSERT INTO enquiries (id,sender,entity,kind,received,message_type,reply,delivery) VALUES (?,?,?,?,?,?,?,?)');
  const update=db.prepare('INSERT INTO contacts VALUES (?,?,?,?,?,?) ON CONFLICT(sender) DO UPDATE SET entity=excluded.entity,lang=excluded.lang,muted=excluded.muted,stage=excluded.stage,updated=excluded.updated');
  function accept(msg,value){
    if(!msg||typeof msg.id!=='string'||!msg.id.length||msg.id.length>250||!/^\d{7,15}$/.test(msg.from||''))return 'invalid';
    if(!isAllowed(msg.from))return 'modeBlocked';
    if(find.get(msg.id))return 'duplicate';
    const timestamp=Number(msg.timestamp)*1000, now=Date.now();
    if(!Number.isFinite(timestamp)||timestamp>now+300000||now-timestamp>WINDOW)return 'stale';
    const type=typeof msg.type==='string'?msg.type.slice(0,40):'unknown';
    // No raw message text, media, customer names or payloads are persisted. Only routing metadata.
    const text=type==='text'?String(msg.text?.body||'').slice(0,4000):type==='interactive'?String(msg.interactive?.list_reply?.id||msg.interactive?.button_reply?.id||'').slice(0,200):'';
    let d=decide(text,getContact.get(msg.from)||{});
    if(type!=='text'&&type!=='interactive')d={...d,kind:'non-text',reply:null};
    const delivery=d.reply&&canReply()?'queued':'not-sent';
    db.exec('BEGIN IMMEDIATE');
    try{
      if(find.get(msg.id)){db.exec('ROLLBACK');return 'duplicate';}
      insert.run(msg.id,msg.from,d.route,d.kind,timestamp,type,delivery==='queued'?d.reply:null,delivery);
      update.run(msg.from,d.state.entity,d.state.lang,Number(d.state.muted),d.state.stage,now);
      // Respect STOP across any already-queued messages.
      if(d.kind==='opt-out')db.prepare("UPDATE enquiries SET delivery='paused',reply=NULL WHERE sender=? AND delivery='queued' AND id<>?").run(msg.from,msg.id);
      db.exec('COMMIT');return 'stored';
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
      if(req.method==='GET'&&(url.pathname==='/'||url.pathname==='/health'))return json(res,200,{service:'Kay Kay Group Connect',version:'1.1.0',status:'ok',webhook:'/webhooks/whatsapp'});
      if(url.pathname==='/webhooks/whatsapp'&&req.method==='GET'){
        if(!cfg.verify)return plain(res,503,'Webhook verification not configured');
        const mode=url.searchParams.get('hub.mode'),token=url.searchParams.get('hub.verify_token'),challenge=url.searchParams.get('hub.challenge');
        return mode==='subscribe'&&challenge&&challenge.length<256&&secureEqual(token,cfg.verify)?plain(res,200,challenge):plain(res,403,'Verification failed');
      }
      if(url.pathname==='/webhooks/whatsapp'&&req.method==='POST'){
        const requestId=randomUUID();
        const reject=(status,reason,body)=>{
          log('whatsapp.webhook.rejected',{requestId,status,reason});
          return json(res,status,body);
        };
        if(!configured())return reject(503,'not_configured',{error:'Webhook authentication is not configured'});
        if(Number(req.headers['content-length']||0)>MAX)return reject(413,'size_limit',{error:'Request too large'});
        let raw;try{raw=await receiveBody(req);}catch{return reject(413,'size_limit',{error:'Request too large'});}
        if(!verifySignature(raw,req.headers['x-hub-signature-256'],cfg.secret))return reject(401,'signature_invalid',{error:'Invalid signature'});
        let data;try{data=JSON.parse(raw);}catch{return reject(400,'invalid_json',{error:'Invalid JSON'});}
        const counts={entries:0,wabaMismatch:0,phoneMismatch:0,otherFields:0,messages:0,stored:0,modeBlocked:0,duplicate:0,stale:0,invalid:0,statuses:0,statusUpdated:0};
        const envelopeValid=data?.object==='whatsapp_business_account'&&Array.isArray(data.entry);
        try{
          if(envelopeValid)for(const entry of data.entry){
            counts.entries++;
            if(String(entry?.id)!==cfg.waba){counts.wabaMismatch++;continue;}
            if(!Array.isArray(entry.changes))continue;
            for(const change of entry.changes){
              const value=change?.value;
              if(change?.field!=='messages'){counts.otherFields++;continue;}
              if(String(value?.metadata?.phone_number_id)!==cfg.phone){counts.phoneMismatch++;continue;}
              if(Array.isArray(value.messages))for(const msg of value.messages){
                counts.messages++;counts[accept(msg,value)]++;
              }
              if(Array.isArray(value.statuses))for(const st of value.statuses){
                counts.statuses++;
                if(typeof st?.id==='string'&&['sent','delivered','read','failed'].includes(st.status)){
                  // Keep delivery monotonic: late failure or sent events must not undo delivery/read.
                  counts.statusUpdated+=Number(db.prepare(`UPDATE enquiries SET delivery=? WHERE outgoing_id=? AND (
                    (delivery='accepted' AND ? IN ('sent','delivered','read','failed')) OR
                    (delivery='sent' AND ? IN ('delivered','read','failed')) OR
                    (delivery='delivered' AND ?='read')
                  )`).run(st.status,st.id,st.status,st.status,st.status).changes);
                }
              }
            }
          }
        }catch{
          log('whatsapp.webhook.processing_failed',{requestId,signature:'valid',status:500});
          return json(res,500,{error:'Internal server error'});
        }
        log('whatsapp.webhook.received',{requestId,signature:'valid',status:200,mode:cfg.mode,envelopeValid,...counts});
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
