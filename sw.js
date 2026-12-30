'use strict';
// Scoped to this installation folder, never to sibling GitHub Pages projects.
const VERSION='2026.12.30.2';
const ROOT=new URL(self.registration.scope);
const KEY='repodeck:'+ROOT.pathname+':';
const SHELL=KEY+'shell:'+VERSION,DATA=KEY+'data:v1',COVERS=KEY+'covers:v1';
const abs=path=>new URL(path,ROOT).href;
const INDEX=abs('index.html'),CONFIG=abs('repodeck.json');
const ASSETS=['index.html','manifest.webmanifest','favicon.svg','favicon.ico','icons/repodeck.svg','icons/favicon-32.png','icons/apple-touch-icon.png','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png'].map(abs);
const STATIC=new Set(ASSETS);
const covered=new Set();
async function timedFetch(input,init={},ms=10000){
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),ms);
  try{return await fetch(input,{...init,signal:controller.signal})}finally{clearTimeout(timer)}
}
async function validatedConfig(response){
  if(!response.ok)return null;
  try{const c=await response.clone().json();return c&&typeof c==='object'&&typeof c.base==='string'&&Array.isArray(c.items)?c:null}catch{return null}
}
async function rememberConfig(response){
  if(await validatedConfig(response)){
    try{await (await caches.open(DATA)).put(CONFIG,response.clone())}catch{}
    return true;
  }
  return false;
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(SHELL);
    await cache.addAll(ASSETS.map(x=>new Request(x,{cache:'reload'})));
    // This is optional: a new blank installation has no configuration yet.
    try{await rememberConfig(await timedFetch(CONFIG,{cache:'no-store',credentials:'same-origin'},6000))}catch{}
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith(KEY+'shell:')&&key!==SHELL)await caches.delete(key);
    await self.clients.claim();
  })());
});
async function lastConfig(){return (await caches.open(DATA)).match(CONFIG)}
async function configResponse(request){
  let response;
  try{response=await timedFetch(request,{cache:'no-store'});if(await rememberConfig(response))return response}catch{}
  const cached=await lastConfig();
  if(cached){let headers=new Headers(cached.headers);headers.set('X-RepoDeck-Cache','last-saved');return new Response(await cached.blob(),{status:200,headers})}
  return response||new Response('Configuration not available offline.',{status:503});
}
async function isDeckRoute(url){
  if(url.origin!==ROOT.origin||!url.pathname.startsWith(ROOT.pathname))return false;
  const relative=url.pathname.slice(ROOT.pathname.length);
  if(['','index.html','404.html'].includes(relative))return true;
  const slug=relative.replace(/\/$/,'');
  if(!/^[a-z0-9-]+$/.test(slug))return false;
  if(['all','games','tools'].includes(slug))return true;
  try{const c=await (await lastConfig())?.json();return !!c?.groups?.some(g=>g.slug===slug)}catch{return false}
}
async function navigate(request){
  if(!await isDeckRoute(new URL(request.url)))return fetch(request);
  // Keep the active app version consistent; updates activate on user request.
  return (await (await caches.open(SHELL)).match(INDEX))||fetch(request);
}
async function asset(request){
  return (await (await caches.open(SHELL)).match(new URL(request.url).origin+new URL(request.url).pathname))||fetch(request);
}
async function image(request){
  // The explicit warm-up job caches only published cover URLs. All other
  // image traffic is ordinary network traffic; don't accumulate picker files.
  try{return await fetch(request)}catch{
    return (await (await caches.open(COVERS)).match(request.url,{ignoreVary:true}))||Response.error();
  }
}
self.addEventListener('fetch',event=>{
  const request=event.request;if(request.method!=='GET')return;
  const url=new URL(request.url),canonical=url.origin+url.pathname;
  if(request.mode==='navigate'){event.respondWith(navigate(request));return}
  if(canonical===CONFIG){event.respondWith(configResponse(request));return}
  if(STATIC.has(canonical)){event.respondWith(asset(request));return}
  if(request.destination==='image'&&(url.protocol==='https:'||url.origin===ROOT.origin)){event.respondWith(image(request))}
});
function allowedCover(value){
  try{const u=new URL(value);return !u.username&&!u.password&&(u.protocol==='https:'||u.origin===ROOT.origin)&&u.origin!=='https://api.github.com'?u.href:null}catch{return null}
}
async function warmCovers(urls){
  const cache=await caches.open(COVERS);
  const unique=[...new Set(urls.map(allowedCover).filter(Boolean))].slice(0,100);
  let count=0,index=0;
  await Promise.all(Array.from({length:3},async()=>{
    while(index<unique.length){
      const href=unique[index++];
      try{
        if(await cache.match(href,{ignoreVary:true})){count++;continue}
        const response=await timedFetch(href,{mode:'no-cors',credentials:'omit'},10000);
        if(!response.ok&&response.type!=='opaque')continue;
        if(Number(response.headers.get('content-length')||0)>8*1024*1024)continue;
        await cache.put(href,response);count++;
      }catch{}
    }
  }));
  // Bounded cache; don't delete anything outside this deployment.
  const keys=await cache.keys();
  for(const request of keys.slice(0,Math.max(0,keys.length-120)))await cache.delete(request);
  return {cached:count,total:unique.length};
}
async function status(){
  const cache=await caches.open(SHELL);
  return {version:VERSION,shell:!!await cache.match(INDEX),config:!!await lastConfig()};
}
self.addEventListener('message',event=>{
  const data=event.data||{};
  if(!event.source?.url||!event.source.url.startsWith(ROOT.href))return;
  if(data.type==='ACTIVATE_UPDATE'){self.skipWaiting();return}
  if(data.type==='STATUS'){event.waitUntil(status().then(v=>event.ports[0]?.postMessage(v)));return}
  if(data.type==='WARM_COVERS'&&Array.isArray(data.urls)){
    // Bound work and avoid duplicate simultaneous cache passes.
    const urls=data.urls.filter(x=>typeof x==='string').slice(0,100);
    const key=JSON.stringify(urls);if(covered.has(key)){event.ports[0]?.postMessage({already:true});return}
    covered.add(key);
    event.waitUntil(warmCovers(urls).then(v=>event.ports[0]?.postMessage(v)).catch(()=>event.ports[0]?.postMessage({error:true})).finally(()=>covered.delete(key)));
  }
});
