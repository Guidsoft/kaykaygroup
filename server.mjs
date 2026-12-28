import {createService} from './service.mjs';
const {server}=createService();
const port=Number(process.env.PORT||3000);
server.listen(port,'0.0.0.0',()=>console.log('Kay Kay Group Connect listening'));
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>server.close(()=>process.exit(0)));
