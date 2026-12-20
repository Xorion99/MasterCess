self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>new Response('<html lang="it"><meta name="viewport" content="width=device-width"><body style="background:#0c1017;color:white;font:20px system-ui;padding:10%"><h1>MasterCess</h1>Sei offline. Nessun dato salvato. <a style="color:#f8cd4a" href="/">Riprova</a></body></html>',{headers:{'Content-Type':'text/html;charset=utf-8'}})))})
