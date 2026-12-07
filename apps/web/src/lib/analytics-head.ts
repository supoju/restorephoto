import {FLOW_SCHEMA,PLAUSIBLE_FLOW_CONSENT_KEY} from './photo-flow-analytics';
// Owner-provided Plausible site ID. Never attach account, photo, payment or OAuth data.
export const ANALYTICS_HEAD = `<!-- Privacy-friendly analytics by Plausible -->
<script async src="https://plausible.shipsolo.io/js/pa-lCvv98N5Qz2jlddHZwQQq.js"></script>
<script>
  window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};
  plausible.init({
    captureOnLocalhost:window.__fprAnalyticsTest===true,
    formSubmissions:false,fileDownloads:false,outboundLinks:false,
    transformRequest:function(event){
      var test=window.__fprAnalyticsTest===true;
      var nav=window.navigator||{};
      if(nav.globalPrivacyControl===true)return null;
      if(!test&&(!['restorephoto.org','www.restorephoto.org'].includes(location.hostname)||nav.webdriver||window.Cypress||window._phantom||window.__nightmare))return null;
      var schemas=${JSON.stringify(FLOW_SCHEMA)};
      var schema=schemas[event.n];
      if(!schema&&!['pageview','engagement'].includes(event.n))return null;
      if(schema){try{if(localStorage.getItem('restorephoto-ga4-consent-v2')!=='granted'||localStorage.getItem('${PLAUSIBLE_FLOW_CONSENT_KEY}')!=='granted')return null;}catch(e){return null;}}
      var props={test_mode:test?'true':'false'};
      if(schema)Object.keys(schema).forEach(function(key){if(event.p&&schema[key].indexOf(event.p[key])>=0)props[key]=event.p[key];});
      var page=new URL(event.u,location.origin);
      if(page.pathname.indexOf('/api')===0||page.pathname.indexOf('/auth/')===0)return null;
      var path=page.pathname.replace(/\\/$/,'')||'/';
      var allowed=['/','/pricing','/about','/faq','/terms','/privacy','/refund','/cookies','/contact','/examples','/guides','/restore-blurry-face-photo','/restore-old-family-photos','/guides/how-to-scan-old-photos','/guides/how-to-restore-old-photos','/tools/crop-rotate-photo','/restore-scratched-photos','/restore-faded-photos','/restore-old-wedding-photos'];
      var clean=new URL(allowed.indexOf(path)>=0?path:'/404',location.origin);
      ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(function(key){
        var value=page.searchParams.get(key);
        if(value&&/^[a-zA-Z0-9_.-]{1,100}$/.test(value))clean.searchParams.set(key,value);
      });
      event.u=clean.href;
      if(event.r){try{var ref=new URL(event.r);event.r=['http:','https:'].includes(ref.protocol)&&!ref.username&&!ref.password&&ref.origin!==location.origin?ref.origin:null;}catch(e){event.r=null;}}
      event.p=props;delete event.$;
      return event;
    }
  });
</script>`;
