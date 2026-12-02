/* Loaded before the application so stale unload listeners cannot overwrite a confirmed remote import. */
window.addEventListener('pagehide',e=>{if(window.__learningSyncReloading)e.stopImmediatePropagation();},true);
window.addEventListener('beforeunload',e=>{if(window.__learningSyncReloading)e.stopImmediatePropagation();},true);
document.addEventListener('visibilitychange',e=>{if(window.__learningSyncReloading)e.stopImmediatePropagation();},true);
