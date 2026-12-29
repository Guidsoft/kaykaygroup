import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {createService,configFromEnv} from '../service.mjs';
import {decide,identify,ENTITIES} from '../routes.mjs';
const env={META_VERIFY_TOKEN:'test-only-verify',META_APP_SECRET:'test-only-signing',WHATSAPP_PHONE_NUMBER_ID:'10001',WHATSAPP_BUSINESS_ACCOUNT_ID:'20001',WHATSAPP_ACCESS_TOKEN:'test-only-token',ADMIN_TOKEN:'test-only-admin',MESSAGE_MODE:'pilot',PILOT_RECIPIENTS:'919000000001',AUTO_REPLY:'true',DATA_DIR:':memory:'};
function packet({id='wamid.test1',sender='919000000001',body='[KK:kaycraft] Hello',phone='10001',waba='20001',time=Math.floor(Date.now()/1000)}={}){return {object:'whatsapp_business_account',entry:[{id:waba,changes:[{field:'messages',value:{metadata:{phone_number_id:phone},messages:[{id,from:sender,type:'text',timestamp:String(time),text:{body}}]}}]}]};}
test('all entities use explicit codes and ordered route selections',()=>{assert.equal(ENTITIES.length,12);ENTITIES.forEach((e,i)=>{assert.equal(identify(String(i+1)).code,e.code);assert.equal(identify('[KK:'+e.code+']').code,e.code)});assert.equal(identify('Kay Kay Consulting and Kayleo'),null);assert.equal(decide('తెలుగు').state.lang,'te');assert.equal(decide('STOP').state.muted,true);assert.equal(decide('hello',{muted:1}).reply,null);});
test('verify challenge, signed incoming events, pilot restriction, dedupe, routing and no public data',async(t)=>{
  const calls=[];const config=configFromEnv(env);
  const {server,db,drain}=createService(config,async(url,opt)=>{calls.push(JSON.parse(opt.body));return {ok:true,status:200,json:async()=>({messages:[{id:'wamid.out1'}]})}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
  const base='http://127.0.0.1:'+server.address().port;
  const request=async(p,signature)=>{const body=JSON.stringify(p);return fetch(base+'/webhooks/whatsapp',{method:'POST',headers:{'Content-Type':'application/json','X-Hub-Signature-256':signature??('sha256='+createHmac('sha256',env.META_APP_SECRET).update(body).digest('hex'))},body})};
  const v=await fetch(base+'/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=test-only-verify&hub.challenge=12345');assert.equal(v.status,200);assert.equal(await v.text(),'12345');
  assert.equal((await fetch(base+'/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=12345')).status,403);
  assert.equal((await request(packet(),'sha256=bad')).status,401);
  await request(packet({sender:'919000000002'}));await request(packet({phone:'10002'}));await request(packet({waba:'20002'}));assert.equal(db.prepare('select count(*) n from enquiries').get().n,0);
  assert.equal((await request(packet())).status,200);await request(packet());await drain();
  assert.equal(db.prepare('SELECT count(*) n FROM enquiries').get().n,1);assert.equal(db.prepare('SELECT entity FROM enquiries').get().entity,'kaycraft');
  assert.equal((await fetch(base+'/admin/enquiries')).status,401);
  assert.equal((await fetch(base+'/admin/enquiries',{headers:{Authorization:'Bearer test-only-admin'}})).status,200);
  assert.equal(calls.length,1);assert.match(calls[0].text.body,/Kaycraft/);
  await request(packet({id:'wamid.test2',body:'STOP'}));await drain();assert.equal(db.prepare('SELECT muted FROM contacts').get().muted,1);
  await request(packet({id:'wamid.test3',body:'Hello'}));await drain();assert.equal(db.prepare("SELECT delivery FROM enquiries WHERE id='wamid.test3'").get().delivery,'not-sent');
  await request(packet({id:'wamid.old',time:1}));assert.equal(db.prepare("SELECT count(*) n FROM enquiries WHERE id='wamid.old'").get().n,0);
});
test('unconfigured endpoint fails closed',async(t)=>{const {server}=createService(configFromEnv({DATA_DIR:':memory:'}));await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const base='http://127.0.0.1:'+server.address().port;assert.equal((await fetch(base+'/health')).status,200);assert.equal((await fetch(base+'/webhooks/whatsapp?hub.mode=subscribe&hub.challenge=1')).status,503);assert.equal((await fetch(base+'/webhooks/whatsapp',{method:'POST',body:'{}'})).status,503);assert.equal((await fetch(base+'/admin/enquiries')).status,404);});

async function listenService(t,cfg,logs,client=async()=>{throw new Error('Unexpected outgoing network request');}){
  const service=createService(cfg,client,record=>logs.push(record));
  await new Promise(r=>service.server.listen(0,'127.0.0.1',r));
  t.after(()=>new Promise(r=>service.server.close(r)));
  const base='http://127.0.0.1:'+service.server.address().port;
  return {...service,base,post:async(payload,signature)=>{
    const body=typeof payload==='string'?payload:JSON.stringify(payload);
    return fetch(base+'/webhooks/whatsapp',{method:'POST',headers:{
      'Content-Type':'application/json','X-Hub-Signature-256':signature??'sha256='+createHmac('sha256',env.META_APP_SECRET).update(body).digest('hex')
    },body});
  }};
}
test('off mode: valid sample and real-shaped payloads acknowledged safely; aggregate logs contain no payload or secrets',async(t)=>{
  const logs=[],cfg=configFromEnv({...env,MESSAGE_MODE:'off',AUTO_REPLY:'false'});
  const {db,base,post}=await listenService(t,cfg,logs);
  const privateText='synthetic sensitive content';
  assert.equal((await post(packet({body:privateText,phone:'123456123',waba:'12345'}))).status,200);
  assert.equal(logs.at(-1).wabaMismatch,1);
  assert.equal((await post(packet({phone:'123456123'}))).status,200);
  assert.equal(logs.at(-1).phoneMismatch,1);
  assert.equal((await post(packet({body:privateText}))).status,200);
  assert.equal(logs.at(-1).modeBlocked,1);
  assert.equal(logs.at(-1).signature,'valid');
  assert.equal(logs.at(-1).stored,0);
  assert.equal((await post(packet(),'sha256=wrong')).status,401);
  assert.equal(logs.at(-1).reason,'signature_invalid');
  assert.equal((await post('not json')).status,400);
  assert.equal(logs.at(-1).reason,'invalid_json');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM enquiries').get().n,0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM contacts').get().n,0);
  for(const value of [privateText,env.META_APP_SECRET,env.WHATSAPP_ACCESS_TOKEN,'919000000001','wamid.test1','123456123'])assert.ok(!JSON.stringify(logs).includes(value));
  assert.equal((await (await fetch(base+'/health')).json()).version,'1.1.0');
});
test('delivery status counters are monotonic and account scoped',async(t)=>{
  const logs=[],cfg=configFromEnv({...env,MESSAGE_MODE:'off',AUTO_REPLY:'false'});
  const {db,post}=await listenService(t,cfg,logs);
  db.prepare("INSERT INTO enquiries(id,sender,entity,kind,received,message_type,delivery,outgoing_id) VALUES(?,?,?,?,?,?,?,?)").run('inbound','919000000001','group','menu',Date.now(),'text','accepted','outgoing');
  const statusPacket=(status,phone='10001')=>({object:'whatsapp_business_account',entry:[{id:'20001',changes:[{field:'messages',value:{metadata:{phone_number_id:phone},statuses:[{id:'outgoing',status}]}}]}]});
  for(const [status,expected,updated] of [['sent','sent',1],['delivered','delivered',1],['sent','delivered',0],['failed','delivered',0],['read','read',1],['delivered','read',0]]) {
    assert.equal((await post(statusPacket(status))).status,200);
    assert.equal(db.prepare("SELECT delivery FROM enquiries WHERE id='inbound'").get().delivery,expected);
    assert.equal(logs.at(-1).statusUpdated,updated);
  }
  await post(statusPacket('failed','999'));
  assert.equal(logs.at(-1).phoneMismatch,1);
  assert.equal(db.prepare("SELECT delivery FROM enquiries WHERE id='inbound'").get().delivery,'read');
});
test('SQLite records survive restart and replay; raw text not persisted',async(t)=>{
  const {mkdtempSync,rmSync,statSync,readFileSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const dir=mkdtempSync(join(tmpdir(),'connect-test-'));
  const cfg=configFromEnv({...env,DATA_DIR:dir,AUTO_REPLY:'false'}),logs=[];
  try{
    for(let i=0;i<2;i++){
      const {server,db}=createService(cfg,async()=>{throw new Error('network disabled');},r=>logs.push(r));
      try{
        await new Promise(r=>server.listen(0,'127.0.0.1',r));
        const body=JSON.stringify(packet({body:'[KK:consulting] private-synthetic-phrase'}));
        const resp=await fetch('http://127.0.0.1:'+server.address().port+'/webhooks/whatsapp',{method:'POST',headers:{'X-Hub-Signature-256':'sha256='+createHmac('sha256',env.META_APP_SECRET).update(body).digest('hex')},body});
        assert.equal(resp.status,200);
        assert.equal(db.prepare('SELECT COUNT(*) AS n FROM enquiries').get().n,1);
        assert.equal(db.prepare('SELECT entity FROM enquiries').get().entity,'consulting');
        assert.equal(logs.at(-1)[i?'duplicate':'stored'],1);
      }finally{await new Promise(r=>server.close(r));}
    }
    assert.equal(statSync(dir).mode&0o777,0o700);
    assert.equal(statSync(join(dir,'connect.sqlite')).mode&0o777,0o600);
    assert.ok(!readFileSync(join(dir,'connect.sqlite')).includes(Buffer.from('private-synthetic-phrase')));
  }finally{rmSync(dir,{recursive:true,force:true});}
});
