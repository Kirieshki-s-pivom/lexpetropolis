/* Lex Petropolis — минимальный клиентский скрипт (работает и по file://) */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobileNavQuery = window.matchMedia('(max-width: 768px)');

  /* 1. Мобильное меню «Отдѣлы номера» */
  var nav = document.querySelector('.sections');
  var toggle = document.querySelector('.sections__toggle');

  if (nav && toggle) {
    var closeMenu = function () {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    };

    toggle.addEventListener('click', function () {
      var isOpen = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        closeMenu();
        toggle.focus();
      }
    });

    var handleNavMedia = function (e) {
      if (!e.matches) {
        closeMenu();
      }
    };

    if (mobileNavQuery.addEventListener) {
      mobileNavQuery.addEventListener('change', handleNavMedia);
    }
  }

  /* 2. Запасная подсветка активного пункта, если не задана в разметке */
  var navLinks = document.querySelectorAll('.sections__list a');
  var hasActive = document.querySelector('.sections__list a[aria-current="page"], .sections__list a.is-active');
  if (!hasActive && navLinks.length) {
    var currentFile = window.location.pathname.split('/').pop() || 'index.html';
    for (var i = 0; i < navLinks.length; i += 1) {
      var href = navLinks[i].getAttribute('href');
      if (href === currentFile) {
        navLinks[i].classList.add('is-active');
        navLinks[i].setAttribute('aria-current', 'page');
        break;
      }
    }
  }

  /* 3. Подсветка текущего подраздела в горизонтальном оглавлении */
  var tocObserver = null;
  var initTocHighlight = function () {
    if (tocObserver) {
      tocObserver.disconnect();
      tocObserver = null;
    }

    var tocLinks = document.querySelectorAll('.article-toc__list a[href^="#"]');
    if (!tocLinks.length || !('IntersectionObserver' in window)) {
      return;
    }

    var linkById = {};
    var targets = [];

    for (var j = 0; j < tocLinks.length; j += 1) {
      var id = tocLinks[j].getAttribute('href').slice(1);
      var target = document.getElementById(id);
      if (target) {
        linkById[id] = tocLinks[j];
        targets.push(target);
      }
    }

    if (!targets.length) {
      return;
    }

    var setCurrent = function (activeId) {
      for (var k = 0; k < tocLinks.length; k += 1) {
        tocLinks[k].classList.remove('is-current');
      }
      if (linkById[activeId]) {
        linkById[activeId].classList.add('is-current');
      }
    };

    tocObserver = new IntersectionObserver(
      function (entries) {
        for (var m = 0; m < entries.length; m += 1) {
          if (entries[m].isIntersecting) {
            setCurrent(entries[m].target.id);
            break;
          }
        }
      },
      { rootMargin: '-15% 0px -70% 0px', threshold: 0 }
    );

    for (var t = 0; t < targets.length; t += 1) {
      tocObserver.observe(targets[t]);
    }
  };

  initTocHighlight();

  /* 4. Плавающая кнопка «Наверхъ» */
  var toTopBtn = document.getElementById('back-to-top') || document.querySelector('.to-top');
  var mainEl = document.getElementById('main');

  if (toTopBtn) {
    var ticking = false;

    var updateToTop = function () {
      ticking = false;
      if (window.scrollY > 300) {
        toTopBtn.classList.add('is-visible');
      } else {
        toTopBtn.classList.remove('is-visible');
      }
    };

    window.addEventListener(
      'scroll',
      function () {
        if (!ticking) {
          window.requestAnimationFrame(updateToTop);
          ticking = true;
        }
      },
      { passive: true }
    );

    updateToTop();

    toTopBtn.addEventListener('click', function () {
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? 'auto' : 'smooth'
      });
      if (mainEl) {
        mainEl.setAttribute('tabindex', '-1');
        mainEl.focus({ preventScroll: true });
      }
    });
  }

  var safe = function (value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]; }); };

  var linkifyPlotParagraph = function (escapedText, used) {
    var rules = [
      { key: 'vasilevsky', term: 'Васильевского острова', href: 'petersburg.html#vasilevsky', text: 'Васильевского острова' },
      { key: 'ether', term: 'эфирного узла', href: 'magic.html#ether-node', text: 'эфирного узла' },
      { key: 'synod', term: 'священники Синода', href: 'empire.html#synod', text: 'священники Синода' },
      { key: 'blood', term: 'магию крови', href: 'magic.html#forbidden', text: 'магию крови' },
      { key: 'apparatus', term: 'Особое присутствие', href: 'empire.html#apparatus', text: 'Особое присутствие' },
      { key: 'sennaya', term: 'на Сенной', href: 'petersburg.html#sennaya', prefix: 'на ', text: 'Сенной' }
    ];
    var result = escapedText;
    for (var r = 0; r < rules.length; r += 1) {
      var rule = rules[r];
      if (!used[rule.key] && result.indexOf(rule.term) !== -1) {
        used[rule.key] = true;
        var replacement = (rule.prefix || '') + '<a class="xref" href="' + rule.href + '">' + rule.text + '</a>';
        result = result.replace(rule.term, replacement);
      }
    }
    return result;
  };

  /* 5. Главная полоса: свежий выпуск из локального массива LEX_NEWS */
  var frontNews = document.getElementById('front-news');
  var news = window.LEX_NEWS || [];
  if (frontNews && news.length) {
    var fresh = news[0];
    var frontFigure = fresh.image ? '<img src="'+safe(fresh.image)+'" alt="'+safe(fresh.imageCaption)+'">' : '<div class="figure-slot">Мѣсто для главной гравюры (3:2)</div>';
    var frontCap = fresh.imageCaption ? '<figcaption>'+safe(fresh.imageCaption)+'</figcaption>' : '';
    frontNews.innerHTML = '<header class="lead__header"><p class="kicker">'+safe(fresh.rubric)+'</p><h2 class="lead__title">'+safe(fresh.title)+'</h2><p class="lead__deck">'+safe(fresh.subtitle)+'</p></header><div class="lead__body"><figure class="figure-classic lead__figure">'+frontFigure+frontCap+'</figure><div class="lead__content"><div class="lead__copy">'+fresh.leadParagraphs.map(function (p) { return '<p>'+safe(p)+'</p>'; }).join('')+'</div><a class="btn-print" href="plot.html#'+encodeURIComponent(fresh.id)+'">ЧИТАТЬ МАТЕРІАЛЫ ДѢЛА →</a></div></div>';
  }

  /* 6. Архив выпусков: выбранный id синхронизирован с URL-хешем. */
  var archive = document.getElementById('plot-archive');
  if (archive && news.length) {
    var renderIssue = function () {
      var id = window.location.hash.slice(1);
      try { id = decodeURIComponent(id); } catch (ignore) { /* keep the raw hash */ }
      var selected = news.find(function (item) { return item.id === id; }) || news[0];
      var newest = news[0];
      var banner = selected.id !== newest.id ? '<div class="archive-banner"><span>Открытъ прошлый выпускъ № '+safe(selected.number)+'.</span><a href="plot.html#'+encodeURIComponent(newest.id)+'">Вернуться къ свѣжему выпуску</a></div>' : '';
      var usedLinks = {};
      var body = selected.paragraphs.map(function (p, i) { var safeText = linkifyPlotParagraph(safe(p), usedLinks); return '<p'+(i===0?' class="lead-para"':'')+'>'+safeText+'</p>'; }).join('');
      var list = news.map(function (item) { return '<li><a class="archive__link" href="plot.html#'+encodeURIComponent(item.id)+'"'+(item.id===selected.id?' aria-current="true"':'')+'>№ '+safe(item.number)+' • '+safe(item.date)+'</a></li>'; }).join('');
      var issueFigure = selected.image ? '<img src="'+safe(selected.image)+'" alt="'+safe(selected.imageCaption)+'">' : '<div class="figure-slot">Мѣсто для иллюстраціи (3:2)</div>';
      var issueCap = selected.imageCaption ? '<figcaption>'+safe(selected.imageCaption)+'</figcaption>' : '';
      var selectedIdAttr = safe(selected.id);
      archive.innerHTML = banner+'<header class="article__header"><p class="kicker">'+safe(selected.rubric)+'</p><p class="issue-meta">№ '+safe(selected.number)+' • '+safe(selected.date)+'</p><h1 class="article__title">'+safe(selected.title)+'</h1><p class="article__deck">'+safe(selected.subtitle)+'</p></header><nav class="article-toc" aria-label="Содержаніе отдѣла"><span class="article-toc__label">Содержаніе отдѣла</span><ul class="article-toc__list"><li><a href="#'+selectedIdAttr+'">Завязка основнаго сюжета</a></li><li><a href="#archive">Подшивка прошлыхъ выпусковъ</a></li></ul></nav><figure class="figure-classic">'+issueFigure+issueCap+'</figure><h2 id="'+selectedIdAttr+'">Завязка основнаго сюжета</h2>'+body+'<section class="archive" id="archive"><h2 class="archive__title">Подшивка прошлыхъ выпусковъ</h2>'+(news.length===1?'<p>Прошлые выпуски будутъ переноситься сюда автоматически.</p>':'')+'<ul class="archive__list">'+list+'</ul></section><nav class="pager" aria-label="Листать номеръ"><p class="pager__heading">Листать номеръ</p><div class="pager__links"><a class="pager__link" href="index.html">← Предыдущій отдѣлъ</a><a class="pager__link pager__link--center" href="index.html">На первую полосу</a><a class="pager__link pager__link--next" href="empire.html">Слѣдующій отдѣлъ →</a></div></nav>';
      initTocHighlight();
    };
    window.addEventListener('hashchange', renderIssue);
    renderIssue();
  }

  /* 7. Иллюстрации разделов из window.LEX_IMAGES */
  var slotFigures = document.querySelectorAll('figure.lore-figure[data-img-slot]');
  if (slotFigures.length) {
    var imagesMap = window.LEX_IMAGES || {};

    var renderSlot = function (fig) {
      var slotId = fig.getAttribute('data-img-slot') || '';
      var entry = imagesMap[slotId] || { type: 'classic', src: '', caption: '', location: '' };
      var initialClass = entry.type === 'panorama' ? 'figure-panorama' : 'figure-classic';
      var src = String(entry.src || '').trim();
      var caption = String(entry.caption || '').trim();

      var renderPlaceholder = function (isError) {
        var box = document.createElement('div');
        box.className = isError ? 'lore-slot-placeholder lore-slot-placeholder--error' : 'lore-slot-placeholder';
        box.setAttribute('role', 'img');
        box.setAttribute('aria-label', isError ? 'Иллюстрація не найдена: ' + slotId : 'Мѣсто для иллюстраціи: ' + slotId);

        var title = document.createElement('span');
        title.className = 'lore-slot-placeholder__title';
        if (isError) {
          title.textContent = 'Не удалось загрузить иллюстрацію (' + src + ')';
        } else {
          title.textContent = entry.type === 'panorama' ? 'Мѣсто для панорамной иллюстраціи' : 'Мѣсто для иллюстраціи';
        }

        var idHint = document.createElement('span');
        idHint.className = 'lore-slot-placeholder__id';
        idHint.textContent = 'Слотъ: ' + slotId;

        box.appendChild(title);
        box.appendChild(idHint);
        fig.appendChild(box);
      };

      fig.innerHTML = '';
      fig.classList.remove('figure-classic', 'figure-panorama', 'lore-figure--empty');
      fig.classList.add(initialClass);

      if (!src) {
        fig.classList.add('lore-figure--empty');
        renderPlaceholder(false);
        return;
      }

      var img = document.createElement('img');
      img.alt = caption || entry.location || slotId;
      img.loading = 'lazy';
      img.decoding = 'async';

      var applyRatioClass = function () {
        if (!img.naturalWidth || !img.naturalHeight) {
          return;
        }
        var ratio = img.naturalWidth / img.naturalHeight;
        fig.classList.remove('figure-panorama', 'figure-classic');
        fig.classList.add(ratio > 2.1 ? 'figure-panorama' : 'figure-classic');
      };

      img.onload = applyRatioClass;
      img.onerror = function () {
        fig.innerHTML = '';
        fig.classList.add('lore-figure--empty');
        renderPlaceholder(true);
      };

      img.src = src;
      fig.appendChild(img);

      if (img.complete && img.naturalWidth > 0) {
        applyRatioClass();
      }

      if (caption) {
        var figcap = document.createElement('figcaption');
        figcap.textContent = caption;
        fig.appendChild(figcap);
      }
    };

    for (var s = 0; s < slotFigures.length; s += 1) {
      renderSlot(slotFigures[s]);
    }
  }

})();
