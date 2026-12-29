import {recorded,voiceVersion} from './voice/library.js';

const cacheName = 'brujula-shell-v7-'+voiceVersion;
const shell = ['./','./index.html','./style.css','./app.js','./catalog.js','./expansion.js','./core.js','./ui.js','./play.js','./projects.js','./family.js','./manifest.webmanifest','./atlas.jpg','./wetland.jpg','./game-guide.js','./lab.js','./quest.js','./quest-data.js','./games.js','./arcade.js','./arcade-games.js','./adventure.js','./icon-192.png','./icon-512.png','./narration.js','./voice/library.js',...Object.values(recorded).map(file=>'./voice/'+file)];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('brujula-shell-') && key !== cacheName).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    if (request.mode === 'navigate') {
      return (await cache.match('./')) ?? Response.error();
    }
    return (await cache.match(request, {ignoreSearch:true})) ?? fetch(request);
  }));
});