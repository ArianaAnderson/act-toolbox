// Run the website's own emotion estimate in Chromium on saved sound.
// Exploratory: kept as a record of how the final models were chosen, not needed
// to use or retrain them. See README.md in this folder.

// run the site's own estimateAffect in Chromium on given wavs (16k mono float32 raw)
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import {execSync} from 'child_process';
const pw=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const b=await pw.chromium.launch({channel:'chromium'});const ty={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const ctx=await b.newContext(process.argv[3]==='phone'?{userAgent:'Mozilla/5.0 (iPhone) Mobile'}:{});const p=await ctx.newPage();p.on('console',m=>console.error('C',m.text().slice(0,300)));
await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(/script\.google/.test(u.host))return r.abort();return r.continue()});
await p.goto('http://localhost:8137/act-toolbox/tests/?next=voice-sample');await p.fill('#participant-id','TEST01');await p.click('#btn-continue');await p.waitForSelector('#btn-mic');
const out=[];for(const f of fs.readdirSync(process.argv[2]).filter(f=>f.endsWith('.f32')).sort()){const d=fs.readFileSync(process.argv[2]+'/'+f).toString('base64');const t=Date.now();
const r=await p.evaluate(async d=>{const s=Uint8Array.from(atob(d),c=>c.charCodeAt(0));return (await ACTVoice.estimateAffect(new Float32Array(s.buffer),()=>{})).affect},d);out.push([f,r,(Date.now()-t)/1000]);}
console.log(JSON.stringify(out));await b.close();
