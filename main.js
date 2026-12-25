(function(){
  "use strict";

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


  /* ============================================================
     ANALÍTICA AQUADEFENSA — HubSpot + dataLayer
     Los eventos se registran como páginas virtuales /_evento/...
     para que sean visibles incluso sin un plan Enterprise.
     ============================================================ */
  function analyticsSlug(value){
    return String(value || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
  }

  function analyticsText(el){
    return String((el && (el.getAttribute('aria-label') || el.textContent)) || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 100);
  }

  function aqdTrack(eventName, data, options){
    data = data || {};
    options = options || {};
    var eventSlug = analyticsSlug(eventName);
    if(!eventSlug) return;

    if(options.oncePerSession){
      var storageKey = 'aqd:event:' + window.location.pathname + ':' + eventSlug;
      try {
        if(window.sessionStorage.getItem(storageKey)) return;
        window.sessionStorage.setItem(storageKey, '1');
      } catch(ignore){}
    }

    (window.dataLayer = window.dataLayer || []).push(Object.assign({
      event: eventName,
      aqd_page: window.location.pathname,
      aqd_title: document.title
    }, data));

    var eventPath = '/_evento/' + eventSlug;
    if(data.plan) eventPath += '/' + analyticsSlug(data.plan);
    if(data.avance) eventPath += '/' + analyticsSlug(data.avance);

    var realPath = window.location.pathname + window.location.search;
    var hsq = window._hsq = window._hsq || [];
    hsq.push(['setPath', eventPath]);
    hsq.push(['trackPageView']);
    hsq.push(['setPath', realPath]);

    if(window.console) console.log('[AQD]', eventName, data);
  }
  window.aqdTrack = aqdTrack;

  document.addEventListener('click', function(event){
    var link = event.target.closest ? event.target.closest('a[href]') : null;
    if(!link) return;

    var href = link.getAttribute('href') || '';
    var label = analyticsText(link);
    var locationName = link.id || (link.classList.contains('wa-float') ? 'flotante' : 'contenido');

    if(/(?:wa\.me|api\.whatsapp\.com)/i.test(href)){
      aqdTrack('whatsapp_click', { ubicacion: locationName, cta: label });
    } else if(/(?:^|\/)cotizador(?:\.html)?(?:\/?$|\/?[?#])|#cotizador$/i.test(href)){
      aqdTrack('cotizador_cta_click', { ubicacion: locationName, cta: label });
    } else if(/^mailto:/i.test(href)){
      aqdTrack('correo_click', { ubicacion: locationName, cta: label });
    }
  });

  var quoteStartBox = document.getElementById('quoteBox');
  if(quoteStartBox){
    var registerQuoteStart = function(event){
      if(event.type === 'click' && event.target.closest && event.target.closest('a[href]')) return;
      aqdTrack('cotizador_inicio', {}, { oncePerSession:true });
      quoteStartBox.removeEventListener('input', registerQuoteStart);
      quoteStartBox.removeEventListener('change', registerQuoteStart);
      quoteStartBox.removeEventListener('click', registerQuoteStart);
    };
    quoteStartBox.addEventListener('input', registerQuoteStart);
    quoteStartBox.addEventListener('change', registerQuoteStart);
    quoteStartBox.addEventListener('click', registerQuoteStart);
  }

  /* Header scroll state */
  var header = document.getElementById('siteHeader');
  if(header){
    var onScroll = function(){
      if(window.scrollY > 40){ header.classList.add('scrolled'); }
      else{ header.classList.remove('scrolled'); }
    };
    document.addEventListener('scroll', onScroll, {passive:true});
    onScroll();
  }

  /* Mobile nav */
  var menuToggle = document.getElementById('menuToggle');
  var mobileNav = document.getElementById('mobileNav');
  if(menuToggle && mobileNav){
    menuToggle.addEventListener('click', function(){
      var open = mobileNav.classList.toggle('open');
      menuToggle.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mobileNav.querySelectorAll('a').forEach(function(a){
      a.addEventListener('click', function(){
        mobileNav.classList.remove('open');
        menuToggle.classList.remove('open');
      });
    });
  }

  /* Ember particle field (ambient, decorative) */
  var field = document.getElementById('emberField');
  if(field && !reduceMotion){
    var count = window.innerWidth < 700 ? 16 : 30;
    for(var i=0;i<count;i++){
      var d = document.createElement('span');
      d.className = 'ember-dot';
      var size = 2 + Math.random()*3;
      d.style.width = size+'px';
      d.style.height = size+'px';
      d.style.left = (Math.random()*100)+'%';
      d.style.setProperty('--drift', (Math.random()*80-40)+'px');
      d.style.animationDuration = (7 + Math.random()*9)+'s';
      d.style.animationDelay = (Math.random()*12)+'s';
      field.appendChild(d);
    }
  }

  /* Scroll reveal */
  var revealEls = document.querySelectorAll('.reveal');
  if(revealEls.length){
    if('IntersectionObserver' in window && !reduceMotion){
      var io = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if(entry.isIntersecting){
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, {threshold:.15, rootMargin:'0px 0px -40px 0px'});
      revealEls.forEach(function(el){ io.observe(el); });
    } else {
      revealEls.forEach(function(el){ el.classList.add('is-visible'); });
    }
  }

  /* FAQ accordion */
  document.querySelectorAll('.faq-item').forEach(function(item){
    var q = item.querySelector('.faq-q');
    var a = item.querySelector('.faq-a');
    if(!q || !a) return;
    q.addEventListener('click', function(){
      var isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(function(other){
        if(other !== item){
          other.classList.remove('open');
          other.querySelector('.faq-a').style.maxHeight = null;
        }
      });
      if(isOpen){
        item.classList.remove('open');
        a.style.maxHeight = null;
      } else {
        item.classList.add('open');
        a.style.maxHeight = a.scrollHeight + 'px';
      }
    });
  });

  /* ============================================================
     PROCESS MOCKUP (Cómo funciona) — auto-playing step sequence
     ============================================================ */
  var scene = document.getElementById('processScene');
  var steps = document.querySelectorAll('.process-step');
  if(scene && steps.length){
    var stepCount = steps.length;
    var current = 0;
    var stageEls = scene.querySelectorAll('[data-min-stage]');
    function setStage(n){
      scene.setAttribute('data-stage', n);
      steps.forEach(function(s, idx){
        s.classList.toggle('active', idx === n);
      });
      stageEls.forEach(function(el){
        var min = parseInt(el.getAttribute('data-min-stage'), 10);
        el.classList.toggle('on', n >= min);
      });
    }
    setStage(0);
    steps.forEach(function(s, idx){
      s.addEventListener('click', function(){
        current = idx;
        setStage(current);
        restart();
      });
    });
    var timer = null;
    function tick(){
      current = (current + 1) % stepCount;
      setStage(current);
    }
    function restart(){
      if(timer) clearInterval(timer);
      if(!reduceMotion){ timer = setInterval(tick, 2600); }
    }
    restart();
  }

})();
