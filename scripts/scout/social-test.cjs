"use strict";
const assert=require("node:assert/strict");
const {api}=require("./post-feed.cjs");
const {format}=require("./social.cjs");
(async()=>{
 const first={sourceURL:"https://www.instagram.com/p/DhgdbJXtkS1/",caption:{text:"Holiday guide"},timestamp:1798493044};
 const sample=format([first,first,{sourceURL:"https://example.org/p/DhgdbJXtkS1/"},{sourceURL:"https://www.instagram.com/reel/DheQi5KNTVV/"}],{YouTube:[]},false);
 assert.equal(sample.posts.length,2);
 assert.equal(sample.posts[1].label,"");
 assert.ok(sample.posts[1].published<sample.posts[0].published);
 assert.equal(sample.channels.find(x=>x.platform==="TikTok").state,"unavailable");
 const ok=data=>({ok:true,json:async()=>data});
 const t=await api("TikTok","test",async()=>ok({data:{videos:[{share_url:"https://www.tiktok.com/@grapevinerockslive/video/12345678901112?share=1"},{share_url:"https://www.tiktok.com/@another/video/12345678901111"}]}}));
 assert.equal(t.length,1);assert(!t[0].url.includes("?"));
 let pages=0;
 const f=await api("Facebook","test",async(u,opts)=>{
    assert.equal(new URL(u).origin,"https://graph.facebook.com");
    assert.equal(opts.redirect,"error");
    assert.equal(opts.headers.Authorization,"Bearer test");
    pages++;
    return ok({data:[{permalink_url:"https://www.facebook.com/GrapevineRocksLive/posts/abcde"+pages}],paging:pages===1?{next:"https://other.example/bad",cursors:{after:"safe"}}:{}});
 });
 assert.equal(f.length,2);
 const threads=await api("Threads","test",async()=>ok({data:[{username:"grapevinerockslive",permalink:"https://www.threads.net/@grapevinerockslive/post/Abcde12345",text:"New show"}]}));
 assert(threads[0].url.includes("threads.com"));
 await assert.rejects(api("Threads","test",async()=>ok({data:[{username:"other",permalink:"https://www.threads.net/@grapevinerockslive/post/Abcde12345"}]})));
 console.log("Social feed tests passed. Account identity, pagination, captionless media, URL cleanup and duplicate handling.");
})();
