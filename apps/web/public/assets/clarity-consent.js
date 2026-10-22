/* Microsoft Clarity: public anonymous pages only, unified Cookie settings v2. */
(function(){
 'use strict';
 var key='restorephoto-clarity-consent-v2',started=false,stopped=false,revision=0;
 var paths=['/examples','/guides','/restore-blurry-face-photo','/restore-old-family-photos','/guides/how-to-scan-old-photos','/','/pricing','/about','/faq','/privacy','/terms','/refund','/cookies'];
 function publicPath(p){return paths.indexOf(p.replace(/\/$/,'')||'/')>=0;}
 if(!publicPath(location.pathname)||location.search||(location.hash&&!/^#[a-zA-Z0-9_-]{1,80}$/.test(location.hash)))return;
 try{if(document.referrer){var ref=new URL(document.referrer);if(ref.search||ref.hash||ref.username||ref.password||(ref.origin===location.origin?!publicPath(ref.pathname):ref.pathname!=='/'))return;}}catch(_){return;}
 function preference(){try{return localStorage.getItem(key);}catch(_){return null;}}
 function stop(){stopped=true;revision++;if(started&&window.clarity){window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'denied'});window.clarity('stop');}}
 async function start(){
  if(started||stopped||preference()!=='granted')return;
  var ticket=++revision;
  try{var response=await fetch('/api/auth/account',{credentials:'same-origin',cache:'no-store'});var account=await response.json();if(!response.ok||account.authenticated!==false||ticket!==revision||stopped||preference()!=='granted')return;}catch(_){return;}
  started=true;
  (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src='https://www.clarity.ms/tag/'+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,'clarity','script','z0ovzaxork');
  window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'granted'});
 }
 function boot(){
  document.body.setAttribute('data-clarity-mask','true');
  function sync(){if(navigator.globalPrivacyControl===true){stop();return;}if(preference()==='granted')void start();else if(started)stop();else revision++;}
  window.addEventListener('fpr:cookie-consent',sync);
  window.addEventListener('storage',function(e){if(e.key===key||e.key===null)sync();});
  document.addEventListener('change',function(e){if(e.target&&e.target.matches('input[type=file]'))stop();},true);
  // Programmatic/local-editor handoff must stop before a private preview is rendered.
  window.addEventListener('restorephoto:private-preview',stop);
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(a&&(a.pathname.indexOf('/api/')===0||a.pathname.indexOf('/auth/')===0))stop();},true);
  window.addEventListener('fpr:auth-changed',stop);
  sync();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
