import {spawn} from 'node:child_process';
let server;
const compiler=spawn(process.execPath,['node_modules/typescript/bin/tsc','-p','tsconfig.build.json','--watch','--preserveWatchOutput'],{stdio:['inherit','pipe','inherit']});
compiler.stdout.on('data',async chunk=>{process.stdout.write(chunk);if(String(chunk).includes('Found 0 errors')){if(server){const old=server;await new Promise(resolve=>{old.once('exit',resolve);old.kill('SIGTERM');});}server=spawn(process.execPath,['dist/src/main.js'],{stdio:'inherit'});}});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{compiler.kill(signal);server?.kill(signal);});
