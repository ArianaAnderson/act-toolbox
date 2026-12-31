import { serveSite, openBrowser } from "/home/user/workspace/act/checks/tools.mjs";
import path from "node:path";
const site = await serveSite({files:{"/voice.wav":"/tmp/out.wav"}}); const b = await openBrowser(site,{allow:/^blob:|jsdelivr|huggingface|hf\.co|fonts/});
if(process.argv[2]==="paper"){for (const w of [1200, 375]) { const p = await b.newPage(w); await p.goto(site.url + "affect-paper/"); await p.waitForTimeout(800);
 console.log(w, await p.evaluate(()=>document.documentElement.scrollWidth));
 const y = await p.evaluate(()=>[...document.querySelectorAll("h2,h3")].filter(e=>/5\.8|^8\. |8\. Emotion/.test(e.textContent)).map(e=>e.getBoundingClientRect().top+scrollY-10));
 await p.setViewportSize({width:w,height:w>400?2300:1500});
 for (let i=0;i<y.length;i++){ await p.evaluate(v=>scrollTo(0,v),y[i]); await p.screenshot({path:`/tmp/pt/n${w}-${i}.png`}); } }}
else {const p=await b.newPage();await b.signIn(p);await p.goto(site.url+"voice-sample/");
 console.log(await p.evaluate(async()=>{const a=(await new OfflineAudioContext(1,1,16000).decodeAudioData(await(await fetch("/voice.wav")).arrayBuffer())).getChannelData(0);const s=a.slice(0,16000*8);return JSON.stringify([await ACTVoice.estimateAffect(s.slice()),(await ACTVoice.transcribe(s.slice())).text])}));}
await b.finish();
