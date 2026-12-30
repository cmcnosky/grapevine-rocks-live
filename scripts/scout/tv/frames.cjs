"use strict";
// Only inspect muted public GRL embeds. No sound, video files, account cookies
// or provider CDN URLs are needed. The saved asset is a single still.
const {chromium}=require("playwright-core");
const path=require("node:path");
const os=require("node:os");
const fs=require("node:fs");
const open=()=>chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||"chrome",
  args:["--mute-audio","--disable-quic"],env:{HOME:os.homedir(),PATH:process.env.PATH,TMPDIR:os.tmpdir()}});
const owner="grapevinerockslive";
const validCode=code=>/^[\w-]{5,20}$/.test(code);
async function readReel(browser,code,visit){
  if(!validCode(code))throw Error("Invalid post");
  const page=await browser.newPage({viewport:{width:720,height:1450},deviceScaleFactor:1});
  page.setDefaultTimeout(10500);
  try{
    const url="https://www.instagram.com/reel/"+code+"/embed/captioned/";
    await page.goto(url,{waitUntil:"domcontentloaded",timeout:20000});
    const selector=page.locator(".UsernameText").first();
    await selector.waitFor({state:"attached"});
    if(page.url().split("?")[0]!==url || (await selector.textContent()).trim().toLowerCase()!==owner)
      throw Error("GRL byline missing");
    const caption=await page.evaluate(()=>document.querySelector(".Caption")?.innerText||"");
    return await visit(caption.replace(/^grapevinerockslive\s*/i,"").trim(),()=>frames(page));
  }finally{await page.close().catch(()=>{})}
}
async function frames(page){
  const v=page.locator("video").first();
  await v.waitFor({state:"attached"});
  await v.evaluate(el=>el.muted=true);
  const box=await v.boundingBox();
  if(!box)throw Error("Video unavailable");
  await page.mouse.click(box.x+box.width/2,box.y+box.height*.44);
  await page.mouse.move(5,5);
  await page.waitForFunction(()=>document.querySelector("video")?.readyState>=2);
  const [w,h,duration]=await v.evaluate(v=>{
    v.pause();return [v.videoWidth,v.videoHeight,v.duration];
  });
  if(!Number.isFinite(duration)||duration<1||w<250||h<200||w>4096||h>4096)throw Error("No usable video");
  const scale=Math.min(1,900/w,1450/h);
  const width=Math.round(w*scale),height=Math.round(h*scale);
  await page.setViewportSize({width:Math.max(720,width),height:Math.max(1450,height)});
  const canvas=await page.evaluateHandle(({width,height})=>{
    const c=document.createElement("canvas");c.width=width;c.height=height;
    c.style.cssText="position:fixed;top:0;left:0;z-index:2147483647;display:block";
    document.body.append(c);return c;
  },{width,height});
  const grab=async time=>{
    await v.evaluate(async (v,{t,c})=>{
      v.pause();
      if(Math.abs(v.currentTime-t)>.01)await new Promise((ok,bad)=>{
        const timer=setTimeout(()=>bad(Error("Seek unavailable")),6400);
        v.addEventListener("seeked",()=>{clearTimeout(timer);ok()},{once:true});
        v.currentTime=t;
      });
      c.getContext("2d").drawImage(v,0,0,c.width,c.height);
    },{t:time,c:canvas});
    return page.screenshot({type:"jpeg",quality:91,clip:{x:0,y:0,width,height}});
  };
  return {width,height,duration,grab};
}
// Score in a separate offline page. Use the small location-only model to keep
// heads in the crop. No identities, descriptors or landmarks are collected.
async function scorer(browser){
  const page=await browser.newPage();
  const pkg=path.join(__dirname,"node_modules/@vladmandic/face-api");
  await page.route("**/*",r=>r.abort());
  await page.addScriptTag({path:path.join(pkg,"dist/face-api.js")});
  const bin=fs.readFileSync(path.join(pkg,"model/tiny_face_detector_model.bin"));
  await page.evaluate(async ({data,weights})=>{
    await faceapi.tf.setBackend("cpu");
    const buf=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    faceapi.nets.tinyFaceDetector.loadFromWeightMap(faceapi.tf.io.decodeWeights(buf.buffer,weights));
  },{data:bin.toString("base64"),weights:require(path.join(pkg,"model/tiny_face_detector_model-weights_manifest.json"))[0].weights});
  return bytes=>page.evaluate(async data=>{
    const img=new Image();img.src="data:image/jpeg;base64,"+data;await img.decode();
    const scale=240/Math.max(img.width,img.height);
    const c=document.createElement("canvas"),w=c.width=Math.round(img.width*scale),h=c.height=Math.round(img.height*scale);
    const g=c.getContext("2d");g.drawImage(img,0,0,w,h);
    const a=g.getImageData(0,0,w,h).data;
    const lum=new Float32Array(w*h);
    let sum=0,contrast=0,edge=0,n=0;
    for(let i=0;i<lum.length;i++){
      const j=i*4,L=lum[i]=.299*a[j]+.587*a[j+1]+.114*a[j+2];
      if(i<w*h*.12||i>w*h*.85||i%w<w*.12||i%w>w*.88)continue;
      n++;sum+=L;contrast+=L*L;edge+=Math.min(55,Math.abs(L-lum[i-1])+Math.abs(L-lum[i-w]));
    }
    const light=sum/n,spread=Math.sqrt(Math.max(0,contrast/n-light*light));
    if(spread<11||light<12||light>247||edge/n<2)return null;
    const faces=await faceapi.detectAllFaces(img,new faceapi.TinyFaceDetectorOptions({inputSize:320,scoreThreshold:.6}));
    const face=faces.sort((a,b)=>b.score*b.box.width-a.score*a.box.width)[0];
    let score=Math.min(18,edge/n)+Math.min(60,spread)*.15-Math.abs(114-light)*.07;
    let x=50,y=39;
    if(face){
      const b=face.box;
      x=Math.round(100*(b.x+b.width/2)/img.width);y=Math.round(100*(b.y+b.height*.48)/img.height);
      if(x>9&&x<91&&y>9&&y<87)score+=22*face.score+Math.min(12,36*b.width/img.width)-Math.abs(x-50)*.25;
    }
    return {score:Math.round(score*10)/10,x,y};
  },bytes.toString("base64"));
}
async function choose(source,score,save){
  let best;
  for(const fraction of [.13,.26,.4,.54,.68,.81]){
    const at=+(source.duration*fraction).toFixed(2);
    try{
      const bytes=await source.grab(at),quality=await score(bytes);
      if(!quality)continue;
      const sample={...quality,at,bytes};
      if(save)save(sample);
      if(!best||sample.score>best.score)best=sample;
    }catch{continue}
  }
  return best;
}
module.exports={open,readReel,scorer,choose,validCode};
