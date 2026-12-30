// Public links only. The browser and both scheduled readers share the same
// allowlist. A social caption cannot supply a URL or a show schedule.
((scope)=>{
  "use strict";
  const accounts={
    shots:{id:"61592316285131",name:"Shots From Gary",url:"https://www.facebook.com/people/Shots-From-Gary/61592316285131/"},
    tolberts:{id:"61594420800966",name:"Tolberts Music By Gary",url:"https://www.facebook.com/people/Tolberts-Music-By-Gary/61594420800966/"},
    instagram:{name:"@shotsfromgary",url:"https://www.instagram.com/shotsfromgary/"}
  };
  function link({source,code,kind}){
    if(typeof code!=="string"||!Object.hasOwn(accounts,source))return "";
    if(source==="instagram")return /^[\w-]{5,20}$/.test(code)&&["p","reel"].includes(kind)
      ?"https://www.instagram.com/"+kind+"/"+code+"/":"";
    if(kind==="video"&&/^\d{10,21}$/.test(code))
      return "https://www.facebook.com/"+accounts[source].id+"/videos/"+code+"/";
    if(kind==="postPath"&&/^(?:\d{10,21}|pfbid[A-Za-z0-9]{10,120})$/.test(code))
      return "https://www.facebook.com/"+accounts[source].id+"/posts/"+code+"/";
    return /^(?:\d{10,21}|pfbid[A-Za-z0-9]{10,120})$/.test(code) && kind==="post"
      ?"https://www.facebook.com/permalink.php?story_fbid="+code+"&id="+accounts[source].id:"";
  }
  function merge(saved,fresh,now=Date.now()/1000){
    const posts=new Map();
    for(const row of [...saved,...fresh]){
      if(!row||!link(row)||!Number.isSafeInteger(row.published)||row.published<1451606400||row.published>now+300)continue;
      const {source,code,kind,published}=row;
      if(typeof row.title!=="string")continue;
      const title=Array.from(row.title.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g," ").replace(/\s+/g," ").trim()).slice(0,104).join("");
      if(!title||posts.has(source+code))continue;
      posts.set(source+code,{source,code,kind,published,title});
    }
    return [...posts.values()].sort((a,b)=>b.published-a.published||a.code.localeCompare(b.code)).slice(0,120);
  }
  const api={accounts,link,merge};
  if(typeof module!=="undefined")module.exports=api;
  else scope.GRLGary=api;
})(globalThis);
