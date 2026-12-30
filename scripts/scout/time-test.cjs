"use strict";
const assert=require("node:assert/strict");
const {update}=require("./refresh.cjs"),{audit}=require("./audit.cjs");
const today="2026-12-30",date="2027-01-09";
const base={edition:{startDate:today,endDate:date},shows:[],venues:["willhoites","piaf","tolberts","palace-theatre"].map(id=>({id}))};
const venue={date,venueId:"willhoites",time:"20:00",endTime:"23:00",artist:"Tom Loris",title:"Tom Loris",sourceURL:"https://www.willhoites.com/events/tom"};
const social={...venue,artist:"DJ Tom Loris",title:"DJ Tom Loris",time:"21:00",endTime:"00:00",sourceURL:"https://www.instagram.com/p/test1234/",evidence:"grl-explicit",posted:"2026-12-29"};
const regional={...venue,sourceURL:"https://happeningnext.com/event/tom",time:"18:00",endTime:"19:30",evidence:"venue-address-date"};
const booking={...regional,booking:"KenRan Productions",time:"19:00"};
function resolve(items,catalog=base,decisions=[]){return update(catalog,{items},today,decisions)}
function orders(a){return a.length?a.flatMap((x,i)=>orders(a.filter((_,j)=>i!==j)).map(rest=>[x,...rest])):[[]]}
const published=resolve([venue]);
for(const items of orders([venue,social,regional,booking])){
  const log=[],result=resolve(items,base,log);
  assert.deepEqual(result,published);
  assert.equal(log[0].time,"20:00");assert.equal(log[0].other.length,3);
  assert.equal(resolve(items,result),null);
  const check=audit({items,checks:[]},result,today);
  assert.equal(check.rows.find(x=>x.name.includes("Willhoite")).gaps,0);
}
const agency=resolve([social,regional,booking]);
assert.equal(agency.shows[0].time,"19:00");
assert.equal(resolve([social,regional],agency),null);
const changed=resolve([venue],agency);
assert.equal(changed.shows[0].id,agency.shows[0].id);
assert.equal(changed.shows[0].time,"20:00");
assert.equal(resolve([{...venue,time:"20:30"}],changed).shows[0].time,"20:30");
assert.equal(resolve([social],published),null);
const tied={...social,time:"19:30",sourceURL:"https://www.instagram.com/p/test1235/"};
const first=resolve([social,tied]);
assert.deepEqual(first,resolve([tied,social]));
assert.equal(resolve([tied],resolve([social])),null);
assert.equal(resolve([{...tied,posted:today}],resolve([social])).shows[0].time,"19:30");
assert.equal(resolve([social],resolve([{...tied,posted:today}])),null);
const stale={...published,shows:[{...published.shows[0],time:"21:00",sourceStatus:"Times differ — recheck",sourceNote:"9 or 8",timeBasis:"guide"}]};
const fixed=resolve([social,venue],stale).shows[0];
assert.equal(fixed.time,"20:00");assert(!fixed.sourceNote);assert(!/differ/i.test(fixed.sourceStatus));
for(const fields of [{timeLocked:true},{id:"manual"},{status:"cancelled"}]){
  const locked={...published,shows:[{...published.shows[0],...fields}]};
  assert.equal(resolve([{...venue,time:"21:00"},social],locked),null);
}
assert.equal(resolve([venue,social],{...base,edition:{...base.edition,notices:[{venueId:"willhoites",date,title:"Closed"}]}}),null);
assert.equal(resolve([venue,{...social,action:"cancel"}]),null);
assert.equal(resolve([{...venue,sourceURL:"https://willhoites.com.fake.org/"},social]).shows[0].time,"21:00");
assert.equal(resolve([{...venue,time:"25:00"},social]).shows[0].time,"21:00");
assert.equal(resolve([venue,{...venue,venueId:"piaf",sourceURL:"https://piafkitchen.com/calendar"}]).shows.length,2);
assert.equal(resolve([{...venue,endTime:""},social]).shows[0].endTime,"");
assert.equal(resolve([venue,{...social,time:venue.time}]).shows[0].endTime,"23:00");
const log=[];
assert.equal(resolve([{...venue,endTime:"23:59"}],resolve([{...venue,endTime:"00:00"}]),log),null);
assert.deepEqual(log,[]);
const tickets={...venue,venueId:"palace-theatre",sourceURL:"https://tickets.grapevineticketline.com/event/1234"};
const matinee={...tickets,time:"14:00",endTime:"16:00"};
const pair=resolve([tickets,matinee]);
assert.equal(pair.shows.length,2);
assert.equal(resolve([matinee,tickets],pair),null);
console.log("Time choices passed all 24 input orders, stale posts, editor locks, closures, multiple sets, midnight and replay.");
const earlier={...venue,time:"13:00",endTime:"15:00",sourceURL:"https://www.willhoites.com/events/early"};
assert.equal(resolve([earlier,venue]).shows.length,2);
assert.equal(resolve([{...tickets,time:"19:45"}],resolve([tickets])).shows[0].time,"19:45");
// Counting yesterday's copy as a new vote flipped the choice on a second pass.
const previous=resolve([{...social,time:"18:00",endTime:""}]);
const samePage=[{...social,time:"19:30"},{...venue,time:"19:30",endTime:""},{...venue,time:"18:00",endTime:"23:59"}];
const selected=resolve(samePage,previous);
assert.equal(selected.shows[0].time,"19:30");
assert.equal(resolve(samePage,selected),null);
