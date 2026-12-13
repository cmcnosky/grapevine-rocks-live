// Offline test. Keep the fractional-time case in a bounded VM to catch stalled iterations.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.resolve(__dirname, "../insights.js"),"utf8");
function run(navigator) {
  const sent=[], handlers={};
  let now=10;
  const mock = {
    navigator,URL,location:{pathname:"/grapevine-rocks-live/",hash:"#guide"},
    GRLCommerceURL:"https://example.invalid/public/monetization.json",
    IntersectionObserver:class {observe() {} disconnect() {}},
    performance:{now:()=>now}, crypto:require("node:crypto").webcrypto,
    document:{hasFocus:()=>true,addEventListener(){},getElementById(){},querySelector(){},querySelectorAll:()=>[]},
    setInterval:f=>handlers.tick=f,addEventListener:(k,fn)=>handlers[k]=fn,
    fetch:async(url,options)=>{sent.push(JSON.parse(options.body));return {ok:true}},
    handlers, enter:ms=>{now+=ms}
  };
  mock.window=mock;
  const context=vm.createContext(mock);
  vm.runInContext(source,context,{timeout:800});
  if (mock.GRLTrack) vm.runInContext(
    'enter(1250);handlers.tick();enter(750);handlers.blur();enter(7500);handlers.focus();enter(78000);handlers.tick();handlers.pagehide()',
    context,{timeout:800});
  return sent.flatMap(batch=>batch.items);
}
const active=run({});
assert.equal(active.filter(x=>x.metric==="activeSeconds").reduce((n,x)=>n+x.total,0),62);
assert.equal(active.filter(x=>x.metric==="page").length,1);
for (const settings of [{globalPrivacyControl:true},{doNotTrack:"1"},{webdriver:true}]) assert.deepEqual(run(settings),[]);
console.log("Activity timing, idle cutoff, focus, opt-out, and flush tests passed.");
