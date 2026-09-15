// Owner-provided Plausible site ID. Never attach account, photo, payment or OAuth data.
export const ANALYTICS_HEAD = `<!-- Privacy-friendly analytics by Plausible -->
<script async src="https://plausible.shipsolo.io/js/pa-lCvv98N5Qz2jlddHZwQQq.js"></script>
<script>
  window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};
  plausible.init({
    formSubmissions:false,fileDownloads:false,outboundLinks:false,
    transformRequest:function(event){
      var page=new URL(event.u,location.origin);
      if(page.pathname.indexOf('/api')===0||page.pathname.indexOf('/auth/')===0)return null;
      var path=page.pathname.replace(/\\/$/,'')||'/';
      var allowed=['/','/pricing','/about','/faq','/terms','/privacy','/refund','/cookies','/contact'];
      var clean=new URL(allowed.indexOf(path)>=0?path:'/404',location.origin);
      ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(function(key){
        var value=page.searchParams.get(key);
        if(value&&/^[a-zA-Z0-9_.-]{1,100}$/.test(value))clean.searchParams.set(key,value);
      });
      event.u=clean.href;
      if(event.r){try{event.r=new URL(event.r).origin;}catch(e){event.r=null;}}
      delete event.p;delete event.$;
      return event;
    }
  });
</script>`;
