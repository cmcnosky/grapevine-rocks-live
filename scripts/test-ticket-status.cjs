/* Offline fixture. Does not change GRL settings or contact ticket services. */
const {readFileSync}=require("node:fs");
const vm=require("node:vm");
const assert=require("node:assert/strict");
const path=require("node:path");
const read=file=>readFileSync(path.join(__dirname,"..",file),"utf8");
const realCatalog=JSON.parse(read("owner-content.json"));
const showId="third-rail-graceland-ninjaz-2026-12-12";
const otherId="third-rail-reanimate-1988-2026-12-18";
const oldClosedId="third-rail-gen-x-blossoms-2026-12-11";
const withOther="https://www.eventbrite.com/e/fixture-123";
const fixed=Date.parse("2026-12-11T21:15:00Z");
class FixedDate extends Date{constructor(...args){super(...(args.length?args:[fixed]));}static now(){return fixed}}
async function render(tickets,catalog=realCatalog){
  const main={innerHTML:"",querySelector:()=>null};
  const document={querySelector:id=>id==="#main"?main:null,querySelectorAll:()=>[],addEventListener(){}};
  const window={setTimeout,clearTimeout,location:new URL("https://cmcnosky.github.io/grapevine-rocks-live/"),GRL_CATALOG_URL:"https://publishing.invalid/public/catalog.json",dispatchEvent(){},
    fetch:async url=>({ok:true,json:async()=>String(url).includes("monetization.json")?{version:1,sponsor:null,features:[],venues:[],tickets,intake:{}}:catalog})};
  const ctx=vm.createContext({window,document,URL,URLSearchParams,AbortController,Date:FixedDate,setTimeout,clearTimeout,console,CustomEvent:class {}});
  vm.runInContext(read("commercial.js"),ctx);
  vm.runInContext(read("guide.js"),ctx);
  await Promise.all([window.GRLCommercial.ready,window.GRLGuide.ready]);
  assert.equal(window.GRLGuide.render("show",showId),true);
  return {publicClient:window.GRLCommercial,html:main.innerHTML};
}
(async()=>{
  const base=await render([]);
  assert.match(base.html,/grl-ticket-action/);
  assert.match(base.publicClient.ticket(otherId),/eventbrite/);
  assert.equal(base.publicClient.closedSales(oldClosedId),"Online ticket sales closed");
  const closed=await render([{showId,mode:"closed"}]);
  assert.match(closed.html,/Graceland Ninjaz/);
  assert.match(closed.html,/Online ticket sales closed/);
  assert.doesNotMatch(closed.html,/grl-ticket-action/);
  assert.match(closed.publicClient.ticket(otherId),/eventbrite/);
  const hidden=await render([{showId,mode:"hidden"}]);
  assert.match(hidden.html,/Graceland Ninjaz/);
  assert.doesNotMatch(hidden.html,/grl-ticket-action|Online ticket sales closed/);
  const explicit=await render([{showId,mode:"link",url:withOther}]);
  assert(explicit.html.includes(withOther));
  const legacy=await render([{showId,url:withOther}]);
  assert(legacy.html.includes(withOther));
  const restored=await render([]);
  assert.equal(restored.publicClient.ticket(showId),base.publicClient.ticket(showId));
  const malformed=await render([{showId,mode:"link",url:"javascript:alert(1)"}]);
  assert.doesNotMatch(malformed.html,/javascript:/);
  console.log("Ticket status tests passed: show retained, default restored, invalid URL rejected, other links unchanged.");
})().catch(e=>{console.error(e);process.exitCode=1;});
