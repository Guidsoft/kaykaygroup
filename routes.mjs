export const ENTITIES = [
  {code:"pathways",name:"Kay Kay Pathways (INVIKTUS)",url:"https://inviktus.in/",aliases:["inviktus","pathways","career guidance","career counselling"],te:"కెరీర్ మార్గదర్శనం"},
  {code:"consulting",name:"Kay Kay Consulting",url:"https://kaykayconsulting.in/",aliases:["kay kay consulting","consulting"],te:"వ్యాపార కన్సల్టింగ్"},
  {code:"enterprises",name:"Kay Kay Enterprises",url:"https://kaykayenterprises.com/",aliases:["kay kay enterprises","enterprises"],te:"ట్రేడింగ్"},
  {code:"blogs",name:"Kay Kay Blogs",url:"https://kaykayblogs.com/",aliases:["kay kay blogs","blogs"],te:"బ్లాగ్స్"},
  {code:"infraas",name:"Kay Kay Infraas",url:"https://kaykayinfraas.com/",aliases:["kay kay infraas","infraas"],te:"రియల్ ఎస్టేట్"},
  {code:"studios",name:"Kay Kay Studios",url:"https://kaykaystudios.com/",aliases:["kay kay studios","kay kay studio"],te:"క్రియేటివ్ స్టూడియో"},
  {code:"guidsoft",name:"Guidsoft Technologies",url:"https://guidsoft.in/",aliases:["guidsoft"],te:"సాఫ్ట్‌వేర్"},
  {code:"vaasthu",name:"SriJyothirVaasthu",url:"https://srijyothirvaasthu.in/",aliases:["srijyothirvaasthu","sri jyothir vaasthu","vaasthu","vastu"],te:"జ్యోతిష్యం, వాస్తు"},
  {code:"foundation",name:"Guru Foundation",url:"https://guru-foundation.org/",aliases:["guru foundation"],te:"సామాజిక సేవ"},
  {code:"kaynest",name:"Kaynest",url:"https://kaynest.in/",aliases:["kaynest"],te:"HR నిర్వహణ"},
  {code:"kaycraft",name:"Kaycraft",url:"https://kaycraft.in/",aliases:["kaycraft"],te:"రెజ్యూమే మరియు కెరీర్"},
  {code:"kayleo",name:"Kayleo Studio",url:"https://kayleo.in/",aliases:["kayleo","kayleo studio"],te:"వ్యాపార వృద్ధి"}
];
const GROUP={code:"group",name:"Kay Kay Group",url:"https://kaykaygroup.in/"};
const byCode=new Map([...ENTITIES,GROUP].map(x=>[x.code,x]));
export const lookup=code=>byCode.get(code);
export function identify(text){
  const t=String(text||"").trim().toLowerCase();
  const explicit=t.match(/\[kk:([a-z]+)\]/);
  if(explicit && byCode.has(explicit[1]))return byCode.get(explicit[1]);
  if(/^\d{1,2}$/.test(t)){const n=Number(t); if(n>=1&&n<=ENTITIES.length)return ENTITIES[n-1]; if(n===0)return GROUP;}
  const matches=ENTITIES.filter(e=>e.aliases.some(a=>t.includes(a)));
  return matches.length===1?matches[0]:null;
}
const enMenu="Welcome to Kay Kay Group. Please select an entity by replying with its number:\n"+ENTITIES.map((e,i)=>`${i+1}. ${e.name}`).join("\n")+"\n0. General enquiry\nReply TELUGU for తెలుగు, or STOP to pause automated replies. Please do not send passwords, payment, identity or medical details.";
const teMenu="కే కే గ్రూప్‌కు స్వాగతం. మీకు అవసరమైన సంస్థ నంబర్‌తో ప్రత్యుత్తరం ఇవ్వండి:\n"+ENTITIES.map((e,i)=>`${i+1}. ${e.name} — ${e.te}`).join("\n")+"\n0. సాధారణ విచారణ\nEnglish కోసం ENGLISH, ఆటోమేటెడ్ సందేశాలను ఆపడానికి STOP. పాస్‌వర్డ్‌లు, గుర్తింపు, చెల్లింపు లేదా వైద్య వివరాలు పంపవద్దు.";
export const menu=lang=>lang==="te"?teMenu:enMenu;
export function decide(text,old={}){
  const t=String(text||"").trim(), l=t.toLowerCase();
  const lang=l==="english"||l==="en"?"en":l==="telugu"||l==="te"||/[\u0c00-\u0c7f]/.test(t)?"te":old.lang||"en";
  const state={entity:old.entity||"group",lang,muted:!!old.muted,stage:old.stage||"menu"};
  if(["stop","unsubscribe","opt out","ఆపు"].includes(l))return {state:{...state,muted:true,stage:"menu"},reply:lang==="te"?"ఆటోమేటెడ్ ప్రత్యుత్తరాలు నిలిపివేశాము. మళ్లీ ప్రారంభించడానికి START పంపండి.":"Automated replies paused. Reply START to resume.",route:state.entity,kind:"opt-out"};
  if(state.muted && l!=="start")return {state,reply:null,route:state.entity,kind:"muted"};
  if(["start","hi","hello","menu","english","en","telugu","te","నమస్తే"].includes(l))return {state:{...state,muted:false,stage:"menu",entity:"group"},reply:menu(lang),route:"group",kind:"menu"};
  const found=identify(t);
  if(found){const reply=lang==="te"?`${found.name} ఎంచుకున్నారు. మీ సాధారణ అవసరాన్ని వివరించండి. మరింత సమాచారం: ${found.url}\nవ్యక్తిగత సున్నిత వివరాలు పంపవద్దు. MENU ద్వారా ఇతర సంస్థను ఎంచుకోండి.`:`You selected ${found.name}. Please describe your general enquiry in a few words. Website: ${found.url}\nDo not send sensitive personal details. Reply MENU to change entity.`;return {state:{...state,entity:found.code,stage:"enquiry"},reply,route:found.code,kind:"selection"};}
  if(["agent","human","help","person"].includes(l))return {state:{...state,stage:"human"},reply:lang==="te"?"మీ సహాయం అభ్యర్థన నమోదైంది. ఈ పైలట్‌లో ప్రత్యక్ష ప్రతినిధి అందుబాటులో ఉండకపోవచ్చు.":"Your request for human assistance has been recorded. Live agent availability is not yet guaranteed.",route:state.entity,kind:"human-request"};
  if(state.stage==="enquiry"){return {state:{...state,stage:"received"},reply:lang==="te"?"మీ విచారణ విభాగం నమోదైంది. పూర్తి సహాయం కోసం సంస్థ వెబ్‌సైట్‌ను ఉపయోగించండి.":"Your enquiry category has been recorded. Please use the entity website for detailed assistance. Reply MENU to choose another entity.",route:state.entity,kind:"enquiry"};}
  if(state.stage==="received"||state.stage==="human")return {state,reply:null,route:state.entity,kind:"follow-up"};
  return {state,reply:menu(lang),route:"group",kind:"menu"};
}
