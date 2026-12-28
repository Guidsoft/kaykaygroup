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
