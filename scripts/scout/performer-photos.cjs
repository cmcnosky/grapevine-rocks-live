// Read the public catalog only. Never update the owner's data or copy source photos.
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const file = path.join(root, 'performer-matches.js');
const directory = 'https://wherethemusicsplaying.com';
const official = new Map(Object.entries({
  'tolberts': ['tolbertsrestaurant.com','tolbertscms.com'],
  'hotel-vin-lobby': ['www.hotelvin.com'],
  'third-rail': ['www.harvesthall.com'],
  'willhoites': ['www.willhoites.com'],
  'chez-fabien': ['chezfabienbistro.com'],
  'piaf': ['piafkitchen.com'],
  'hop-and-sting': ['hopandsting.myshopify.com'],
  'bohemian-bull': ['www.bohemianbull.com'],
  'rock-and-brews': ['www.rockandbrews.com'],
  'grape-vine-springs': ['www.grapevinespringswinery.com']
}));
const norm = s => String(s||'').trim().normalize('NFKC').replace(/\s+/g,' ').toLocaleLowerCase('en-US');
const slug = s => norm(s).normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const list = a => Array.isArray(a) ? a : a ? [a] : [];
const chicago = new Intl.DateTimeFormat('sv-SE', { timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23' });
function localTime(iso) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(iso) || isNaN(Date.parse(iso))) return '';
  return /(?:Z|[+-]\d\d:?\d\d)$/i.test(iso) ? chicago.format(new Date(iso)) : iso.slice(0,16).replace('T',' ');
}
function street(value) {
  const short = {north:'n',south:'s',east:'e',west:'w',street:'st',road:'rd',drive:'dr',avenue:'ave',highway:'hwy',boulevard:'blvd'};
  return norm(value).split(',')[0].replace(/\./g,'').replace(/\b[a-z]+\b/g, s=>short[s]||s);
}
function sameBooking(e,s,room) {
  const acts = list(e?.performer), addr = e?.location?.address;
  return ['MusicEvent','Event'].includes(e?.['@type']) && acts.length===1 &&
    (!e.eventStatus || /\/EventScheduled$/.test(e.eventStatus)) &&
    norm(acts[0]?.name)===norm(s.artist) && localTime(e.startDate)===s.date+' '+s.time &&
    norm(addr?.addressLocality)==='grapevine' && ['tx','texas'].includes(norm(addr.addressRegion)) &&
    /^\d+ /.test(street(room?.address)) && street(addr.streetAddress)===street(room.address);
}
function trustworthy(url,venueId) {
  try {
    const u = new URL(url);
    return u.protocol==='https:' && !u.port && !u.username && !u.password &&
      official.get(venueId)?.includes(u.hostname);
  } catch { return false; }
}
function structured(html) {
  const items = [];
  for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { for (const x of list(JSON.parse(m[1]))) items.push(...list(x?.['@graph'] || x)); }
    catch { /* Ignore a malformed JSON-LD block, never execute page scripts. */ }
  }
  return items.filter(Boolean);
}
function candidates(items,source,s,room) {
  const result = [];
  for (const x of items) {
    if(source.startsWith(directory+'/artists/')) {
      if (!['MusicGroup','Person'].includes(x['@type']) || norm(x.name)!==norm(s.artist) ||
          x.url!==source || !list(x.event).some(e=>sameBooking(e,s,room) && list(e.performer)[0].url===source)) continue;
      if (/^https:\/\/wherethemusicsplaying\.com\/api\/artists\/[a-f0-9]{24}\/(?:avatar|banner)(?:\?v=[a-z0-9]+)?$/.test(x.image)) {
        result.push({src:x.image,source,credit:"Where the Music's Playing"});
      }
    } else if(trustworthy(source,s.venueId) && sameBooking(x,s,room)) {
      const images = list(list(x.performer)[0].image);
      if(norm(x.name)===norm(s.artist)) images.push(...list(x.image));
      for(const asset of images) {
        const src = typeof asset==='string' ? asset : asset?.url;
        if(trustworthy(src,s.venueId) && !/logo|flyer|placeholder|generic|poster|graphic|default|social-meta/i.test(src))
          result.push({src,source,credit:room.name});
      }
    }
  }
  return result;
}
async function read(url,photo) {
  const res = await fetch(url,{redirect:'error',signal:AbortSignal.timeout(9500)});
  if(res.status===404 || res.status===410) return null;
  if(!res.ok) throw Error('HTTP '+res.status);
  const type = res.headers.get('content-type') || '';
  if(!(photo ? /^image\/(?:jpeg|png|webp)\b/i : /^text\/html\b/i).test(type)) throw Error('Unexpected media type');
  const max=photo ? 8000000 : 3000000, chunks=[];
  let size=0;
  for await(const b of res.body) {
    size+=b.length;
    if(size>max) throw Error('Oversized response');
    chunks.push(b);
  }
  return photo ? Buffer.concat(chunks) : Buffer.concat(chunks).toString();
}
function check(bytes) {
  const proc=spawnSync('python3',[path.join(__dirname,'check-portrait.py')],{
    input:bytes,timeout:16000,encoding:'utf8',env:{...process.env,OMP_THREAD_LIMIT:'1'}
  });
  if(proc.status!==0) throw Error('Portrait inspection failed');
  return JSON.parse(proc.stdout);
}
function curated() {
  global.window={};
  require('../../listing-photos.js');
  require('../../show-media.js');
  const lib=window.GRLShowMedia;
  const approved=new Set(Object.keys(window.GRLPhotos.artists).map(norm));
  return s=>{
    const key=norm(s.artist), act=lib.artists[lib.aliases?.[key]||key];
    const program=lib.programs[s.venueId+'/'+norm(s.title)];
    const valid=entry=>entry && (!entry.eventId || entry.eventId===s.id);
    return approved.has(key) || (valid(act) && !act.venuePhoto && !act.artwork && (act.photo || act.archive)) ||
      (valid(program) && (program.performerPhoto || program.archive)) || valid(lib.eventPhotos[s.venueId+'/'+key]);
  };
}
const generic=/\b(?:karaoke|trivia|bingo|dj night|open (?:mic|jam)|bluegrass jam|game night|valenwine trail|legends show|uso blue star|tba|tbd|live music|various artists|open stage)\b/i;
async function pool(items,fn) {
  const queue=items[Symbol.iterator]();
  await Promise.all(Array.from({length:3},async()=>{for(const item of queue) await fn(item);}));
}
async function scout(catalog,old,options={}) {
  const {today=chicago.format(Date.now()).slice(0,10),get=read,inspect=check,known=curated()}=options;
  const rooms=new Map(catalog.venues.map(v=>[v.id,v]));
  const matches=new Map(), pages=new Map(), portraits=new Map(), bookings=[];
  const counts={upcoming:0,existing:0,unnamedOrProgram:0,searched:0,pages:0,errors:0,inspected:0,matched:0,retained:0};
  if (!catalog.shows.length || !rooms.size) throw Error('No catalog to scan');
  for(const s of catalog.shows) {
    if(!s.id || !s.date || !s.time || s.confirmed===false || s.cancelled || /cancel/i.test(s.status) || !rooms.has(s.venueId)) continue;
    const artist=norm(s.artist), prev=old[s.id];
    const stamp={artist,venueId:s.venueId,date:s.date,time:s.time};
    const same=prev && Object.entries(stamp).every(([k,v])=>prev[k]===v);
    if(s.date<today) { if(same) matches.set(s.id,prev); continue; }
    counts.upcoming++;
    if(s.photo?.src || s.artistPhotoUrl || known(s)) {counts.existing++;continue;}
    if(!slug(artist) || generic.test(artist)) {counts.unnamedOrProgram++;continue;}
    counts.searched++;
    const urls=new Set([directory+'/artists/'+slug(artist)]);
    for(const {url} of list(s.sources)) if(trustworthy(url,s.venueId)) urls.add(url);
    for(const url of urls) pages.set(url,[]);
    bookings.push({s,stamp,urls,previous:same ? prev : null});
  }
  counts.pages=pages.size;
  await pool(pages.keys(),async url=>{
    try { pages.set(url,structured(await get(url,false)||'')); }
    catch { counts.errors++; }
  });
  for(const b of bookings) {
    b.photos=[];
    for(const url of b.urls) {
      for(const p of candidates(pages.get(url),url,b.s,rooms.get(b.s.venueId))) {
        if(!portraits.has(p.src)) portraits.set(p.src,{artists:new Set()});
        portraits.get(p.src).artists.add(b.stamp.artist);
        b.photos.push(p);
      }
    }
  }
  await pool(portraits.entries(),async ([url,item])=>{
    if(item.artists.size!==1) return;
    try {
      const bytes=await get(url,true);
      if(bytes) {counts.inspected++; item.info=await inspect(bytes);}
    } catch { counts.errors++; item.outage=true; }
  });
  for(const {s,stamp,photos,previous} of bookings) {
    const chosen=photos.find(p=>portraits.get(p.src).info);
    if(chosen) {
      matches.set(s.id,{...stamp,photo:{...chosen,alt:s.artist,...portraits.get(chosen.src).info}});
      counts.matched++;
    } else if(previous && (!portraits.has(previous.photo.src) || portraits.get(previous.photo.src).outage)) {
      matches.set(s.id,previous); counts.retained++;
    }
  }
  return {data:Object.fromEntries([...matches].sort(([a],[b])=>a.localeCompare(b))),counts};
}
function serialize(data) {
  return 'window.GRLPerformerMatches = '+JSON.stringify(data,null,2).replace(/</g,'\\u003c')+';\n';
}
if(require.main===module) (async()=>{
  const old=JSON.parse(fs.readFileSync(file,'utf8').replace(/^window\.GRLPerformerMatches = /,'').replace(/;\s*$/,''));
  const {data,counts}=await scout(require('../../owner-content.json'),old);
  const report='GRL performer photos · '+Object.entries(counts).map(([k,v])=>k+' '+v).join(' · ');
  console.log(report);
  if(process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,report+'\n');
  if(counts.pages && counts.errors>=counts.pages && !counts.inspected) throw Error('No sources available. Kept previous publication.');
  fs.writeFileSync(file,serialize(data));
})().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={scout,read,check,structured,candidates,serialize};
