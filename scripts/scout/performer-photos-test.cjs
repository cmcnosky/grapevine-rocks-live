const assert=require('node:assert/strict');
const {scout,serialize,structured,candidates}=require('./performer-photos.cjs');
const directory='https://wherethemusicsplaying.com';
const source=directory+'/artists/test-band';
const portrait=directory+'/api/artists/123456789012345678901234/avatar?v=abc';
const room={id:'tolberts',name:'Test room',address:'423 South Main Street, Grapevine, TX'};
const show={id:'test-1',artist:'Test Band',title:'Test Band',date:'2027-01-02',time:'19:30',venueId:room.id};
const event={
  '@type':'MusicEvent',name:show.artist,startDate:'2027-01-03T01:30:00.000Z',
  location:{address:{addressLocality:'Grapevine',addressRegion:'TX',streetAddress:'423 S Main St'}},
  performer:{name:show.artist,url:source}
};
const group={'@type':'MusicGroup',name:show.artist,url:source,event:[event],image:portrait};
const catalog={venues:[room],shows:[show]};
const page=g=>'<script type="application/ld+json">'+JSON.stringify({'@graph':[g]})+'</script>';
const fixture={today:show.date,known:()=>false,inspect:()=>({width:800,height:500,grade:'band-texture',position:'50% 35%'}),
  get:async(url,image)=>{assert.equal(url,image?portrait:source);return image?Buffer.from('fixture'):page(group);}};
const none=r=>assert.deepEqual(r.data,{});
(async()=>{
  const found=await scout(catalog,{},fixture);
  assert.equal(found.data[show.id].photo.src,portrait);
  assert.equal(found.data[show.id].photo.source,source);
  assert.equal(serialize(found.data),serialize((await scout(catalog,found.data,fixture)).data));
  const fail={...fixture,get:async()=>{throw Error('temporary outage');}};
  assert.deepEqual((await scout(catalog,found.data,fail)).data,found.data);
  for(const edit of [{date:'2027-01-03'},{time:'20:00'},{artist:'Different Band'},{venueId:'other'},
                     {status:'cancelled'},{artist:'Karaoke'},{photo:{src:'managed'}}]) {
    none(await scout({...catalog,shows:[{...show,...edit}]},found.data,fixture));
  }
  none(await scout(catalog,found.data,{...fixture,known:()=>true}));
  none(await scout(catalog,{}, {...fixture,inspect:()=>null}));
  for(const edit of [{url:source+'-tribute'},{image:'https://localhost/a.jpg'},{image:portrait.replace('/artists/','/venues/')},
    {event:[{...event,location:{address:{...event.location.address,streetAddress:'12 Main Street'}}}]},
    {event:[{...event,performer:[event.performer,event.performer]}]},
    {event:[{...event,eventStatus:'https://schema.org/EventCancelled'}]},
    {event:[{...event,startDate:'2027-01-02T19:30:00Z'}]}]) {
    none(await scout(catalog,{}, {...fixture,get:async(url,image)=>image?Buffer.from('image'):page({...group,...edit})}));
  }
  const official='https://tolbertsrestaurant.com/calendar/';
  const html=page({...event,image:'https://tolbertscms.com/wp-content/test-band.jpg'});
  assert.equal(candidates(structured(html),official,show,room).length,1);
  assert.equal(candidates(structured(html),official+'',show,{...room,address:'1 Main'}).length,0);
  assert.equal(candidates(structured(html),official.replace('.com/','.com.other.example/'),show,room).length,0);
  const denied=await scout({...catalog,shows:[{...show,sources:[{url:'http://127.0.0.1/'},{url:'https://tolbertsrestaurant.com@other.example/'}]}]}, {},fixture);
  assert.equal(denied.counts.pages,1);
  const repeat=await scout({...catalog,shows:[show,{...show,id:'test-2',time:'20:00'}]}, {},fixture);
  assert.deepEqual(Object.keys(repeat.data),[show.id]);
  console.log('Passed performer discovery, local booking, URL, quality, repeat, outage and owner safeguards.');
})().catch(error=>{console.error(error);process.exitCode=1;});
