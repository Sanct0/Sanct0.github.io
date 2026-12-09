/* =============================================================
   ОСНОВНОЙ АККОРДЕОН + ГОРИЗОНТАЛЬНЫЙ ТАЙМЛАЙН + СТАТЬИ УСТАВА
   ============================================================= */
document.addEventListener("DOMContentLoaded", () => {
  const headers = document.querySelectorAll(".accordion-header");

  headers.forEach((header) => {
    header.addEventListener("click", () => {
      const currentPanel = header.nextElementSibling;
      const isAlreadyOpen = header.classList.contains("active");

      headers.forEach((otherHeader) => {
        otherHeader.classList.remove("active");
        otherHeader.setAttribute("aria-expanded", "false");
        const otherPanel = otherHeader.nextElementSibling;
        if (otherPanel) otherPanel.classList.remove("open");
      });

      if (!isAlreadyOpen) {
        header.classList.add("active");
        header.setAttribute("aria-expanded", "true");
        currentPanel.classList.add("open");
      }
    });
  });

  const timeline = document.getElementById("h-timeline");
  const prevBtn = document.getElementById("tl-prev");
  const nextBtn = document.getElementById("tl-next");

  if (timeline && prevBtn && nextBtn) {
    const scrollAmount = 260;
    prevBtn.addEventListener("click", () => {
      timeline.scrollBy({ left: -scrollAmount, behavior: "smooth" });
    });
    nextBtn.addEventListener("click", () => {
      timeline.scrollBy({ left: scrollAmount, behavior: "smooth" });
    });
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest(".obs-article-trigger");
    if (!trigger) return;

    const content = trigger.nextElementSibling;
    if (!content || !content.classList.contains("obs-article-content")) return;

    const isOpen = trigger.classList.contains("active");

    document.querySelectorAll(".obs-article-trigger").forEach((otherTrigger) => {
      if (otherTrigger !== trigger) {
        otherTrigger.classList.remove("active");
        otherTrigger.setAttribute("aria-expanded", "false");
        const otherContent = otherTrigger.nextElementSibling;
        if (otherContent) otherContent.classList.remove("open");
      }
    });

    trigger.classList.toggle("active", !isOpen);
    trigger.setAttribute("aria-expanded", String(!isOpen));
    content.classList.toggle("open", !isOpen);
  });
});

/* =============================================================
   ФИЛЬТР ЦЕЛЕЙ (#goals-section)
   ============================================================= */
document.addEventListener('DOMContentLoaded', () => {
  const section = document.getElementById('goals-section');
  if (!section) return;

  const filterButtons = section.querySelectorAll('.obc-filter-btn');
  const goalCards = section.querySelectorAll('.obc-goal-card');

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const selectedFilter = btn.getAttribute('data-filter');
      let visibleIndex = 1;

      goalCards.forEach((card) => {
        const cardCategory = card.getAttribute('data-category');
        const numSpan = card.querySelector('.obc-goal-num');

        if (selectedFilter === 'all' || selectedFilter === cardCategory) {
          card.classList.remove('is-hidden');
          numSpan.textContent = String(visibleIndex).padStart(2, '0');
          visibleIndex++;
        } else {
          card.classList.add('is-hidden');
        }
      });
    });
  });
});

/* =============================================================
   ЧЛЕНСКИЙ СОСТАВ: КАРТА + ТАБЛИЦА + ZOOM/PAN
   ============================================================= */
document.addEventListener('DOMContentLoaded', () => {
  const membershipSection = document.querySelector('.membership');
  if (!membershipSection) return;

  const COUNTRIES = [
    { code: 'mn', name: 'Монголия', status: 'member' },
    { code: 'jp', name: 'Япония', status: 'member' },
    { code: 'kr', name: 'Республика Корея', status: 'member' },
    { code: 'mm', name: 'Мьянма', status: 'member' },
    { code: 'th', name: 'Таиланд', status: 'member' },
    { code: 'la', name: 'Лаос', status: 'member' },
    { code: 'kh', name: 'Камбоджа', status: 'member' },
    { code: 'vn', name: 'Вьетнам', status: 'member' },
    { code: 'lk', name: 'Шри-Ланка', status: 'member' },
    { code: 'bt', name: 'Бутан', status: 'member' },
    { code: 'np', name: 'Непал', status: 'member' },

    { code: 'cn', name: 'Китай', status: 'associate' },
    { code: 'kp', name: 'КНДР', status: 'associate' },
    { code: 'my', name: 'Малайзия', status: 'associate' },

    { code: 'ru', name: 'Россия', status: 'observer' },
    { code: 'us', name: 'США', status: 'observer' },
    { code: 'in', name: 'Индия', status: 'observer' },
    { code: 'id', name: 'Индонезия', status: 'observer' },
    { code: 'sg', name: 'Сингапур', status: 'observer' }
  ];

  const STATUS_LABELS = {
    member: 'Полноправный член',
    associate: 'Ассоциированное государство',
    observer: 'Государство-наблюдатель'
  };

  const mapHost = membershipSection.querySelector('[data-map-host]');
  const tbody = membershipSection.querySelector('[data-members-tbody]');
  const counterEl = membershipSection.querySelector('[data-table-counter]');
  const emptyEl = membershipSection.querySelector('[data-table-empty]');
  const searchInput = membershipSection.querySelector('[data-map-search]');
  const clearBtn = membershipSection.querySelector('[data-map-search-clear]');
  const resetBtn = membershipSection.querySelector('[data-map-reset]');
  const legendBtns = Array.from(membershipSection.querySelectorAll('.legend__item[data-status]'));
  const tooltip = membershipSection.querySelector('[data-map-tooltip]');
  const tooltipName = membershipSection.querySelector('[data-tooltip-name]');
  const tooltipStatus = membershipSection.querySelector('[data-tooltip-status]');

  const activeStatuses = new Set(['member', 'associate', 'observer']);
  let searchQuery = '';
  const nodesByCode = new Map();

  // --- ZOOM & PAN ---
  const mapWrap = membershipSection.querySelector('[data-map-wrap]');
  const zoomInBtn = membershipSection.querySelector('[data-zoom-in]');
  const zoomOutBtn = membershipSection.querySelector('[data-zoom-out]');
  const zoomResetBtn = membershipSection.querySelector('[data-zoom-reset]');

  if (mapWrap && mapHost) {
    const MIN_SCALE = 1;
    const MAX_SCALE = 6;
    let scale = 1;
    let panX = 0;
    let panY = 0;

    function clampPan() {
      const rect = mapWrap.getBoundingClientRect();
      const maxPanX = 0;
      const minPanX = rect.width * (1 - scale);
      const maxPanY = 0;
      const minPanY = rect.height * (1 - scale);
      panX = Math.min(maxPanX, Math.max(minPanX, panX));
      panY = Math.min(maxPanY, Math.max(minPanY, panY));
    }

    function applyTransform() {
      clampPan();
      mapHost.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
    }

    function zoomAt(nextScale, clientX, clientY) {
      const clampedScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, nextScale));
      if (clampedScale === scale) return;
      const rect = mapWrap.getBoundingClientRect();
      const originX = clientX - rect.left;
      const originY = clientY - rect.top;
      const ratio = clampedScale / scale;
      panX = originX - (originX - panX) * ratio;
      panY = originY - (originY - panY) * ratio;
      scale = clampedScale;
      if (scale === 1) { panX = 0; panY = 0; }
      applyTransform();
    }

    function zoomByStep(factor) {
      const rect = mapWrap.getBoundingClientRect();
      zoomAt(scale * factor, rect.left + rect.width / 2, rect.top + rect.height / 2);
    }

    function resetZoom() {
      scale = 1; panX = 0; panY = 0;
      applyTransform();
    }

    zoomInBtn?.addEventListener('click', () => zoomByStep(1.4));
    zoomOutBtn?.addEventListener('click', () => zoomByStep(1 / 1.4));
    zoomResetBtn?.addEventListener('click', resetZoom);
    resetBtn?.addEventListener('click', resetZoom);

    mapWrap.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2;
      zoomAt(scale * factor, e.clientX, e.clientY);
    }, { passive: false });

    const activePointers = new Map();
    let lastPanPoint = null;
    let lastPinchDist = 0;

    function getPinchDistance() {
      const pts = Array.from(activePointers.values());
      const dx = pts[0].clientX - pts[1].clientX;
      const dy = pts[0].clientY - pts[1].clientY;
      return Math.hypot(dx, dy);
    }
    function getPinchCenter() {
      const pts = Array.from(activePointers.values());
      return { x: (pts[0].clientX + pts[1].clientX) / 2, y: (pts[0].clientY + pts[1].clientY) / 2 };
    }

    mapWrap.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.map-zoom-controls')) return;
      activePointers.set(e.pointerId, e);
      mapWrap.setPointerCapture(e.pointerId);
      if (activePointers.size === 1) {
        lastPanPoint = { x: e.clientX, y: e.clientY };
        if (scale > 1) mapWrap.classList.add('is-dragging');
      } else if (activePointers.size === 2) {
        mapWrap.classList.add('is-dragging');
        lastPinchDist = getPinchDistance();
      }
    });

    mapWrap.addEventListener('pointermove', (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, e);
      if (activePointers.size === 1 && lastPanPoint && scale > 1) {
        const dx = e.clientX - lastPanPoint.x;
        const dy = e.clientY - lastPanPoint.y;
        panX += dx; panY += dy;
        lastPanPoint = { x: e.clientX, y: e.clientY };
        applyTransform();
      } else if (activePointers.size === 2) {
        const newDist = getPinchDistance();
        if (lastPinchDist > 0) {
          const center = getPinchCenter();
          zoomAt(scale * (newDist / lastPinchDist), center.x, center.y);
        }
        lastPinchDist = newDist;
      }
    });

    function handlePointerUp(e) {
      activePointers.delete(e.pointerId);
      if (mapWrap.hasPointerCapture(e.pointerId)) mapWrap.releasePointerCapture(e.pointerId);
      if (activePointers.size === 1) {
        const remaining = Array.from(activePointers.values())[0];
        lastPanPoint = { x: remaining.clientX, y: remaining.clientY };
        lastPinchDist = 0;
      } else if (activePointers.size === 0) {
        lastPanPoint = null;
        lastPinchDist = 0;
        mapWrap.classList.remove('is-dragging');
      }
    }

    mapWrap.addEventListener('pointerup', handlePointerUp);
    mapWrap.addEventListener('pointercancel', handlePointerUp);

    window.addEventListener('resize', () => {
      if (scale > 1) applyTransform();
    });
  }

  let svg = mapHost.querySelector('svg svg') || mapHost.querySelector('svg');
  if (svg && svg.parentElement.tagName.toLowerCase() === 'svg') {
    const outerSvg = svg.parentElement;
    svg.setAttribute('viewBox', outerSvg.getAttribute('viewBox') || '0 0 2754 1398');
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    outerSvg.replaceWith(svg);
  }

  function bindCountry(country) {
    if (!svg) return;
    const code = country.code.toLowerCase();
    const targets = [];

    const mainEl = code === 'cn'
      ? (svg.querySelector('#cnx') || svg.querySelector('#cn'))
      : svg.querySelector(`#${CSS.escape(code)}`);

    if (mainEl) targets.push(mainEl);

    const circleEl = svg.querySelector(`#${CSS.escape(code + '_')}`);
    if (circleEl && circleEl.classList.contains('circlexx')) targets.push(circleEl);

    nodesByCode.set(code, targets);

    targets.forEach((el) => {
      el.classList.add('obs-country', `is-${country.status}`);
      if (el.classList.contains('circlexx')) el.classList.add('obs-circle-visible');

      el.addEventListener('mouseenter', () => setHighlight(code, true));
      el.addEventListener('mouseleave', () => {
        setHighlight(code, false);
        hideTooltip();
      });
      el.addEventListener('mousemove', (e) => moveTooltip(e, country));
      el.addEventListener('click', () => {
        const row = tbody.querySelector(`tr[data-code="${code}"]`);
        if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }

  COUNTRIES.forEach(bindCountry);

  function setHighlight(code, state) {
    const targets = nodesByCode.get(code) || [];
    targets.forEach((el) => el.classList.toggle('is-highlighted', state));
    const row = tbody.querySelector(`tr[data-code="${code}"]`);
    if (row) row.classList.toggle('is-highlighted', state);
  }

  function moveTooltip(e, country) {
    if (!tooltip) return;
    tooltipName.textContent = country.name;
    tooltipStatus.textContent = STATUS_LABELS[country.status];
    tooltip.hidden = false;
    tooltip.classList.add('is-visible');

    const wrapRect = mapHost.getBoundingClientRect();
    tooltip.style.left = `${e.clientX - wrapRect.left + 14}px`;
    tooltip.style.top = `${e.clientY - wrapRect.top + 14}px`;
  }

  function hideTooltip() {
    if (!tooltip) return;
    tooltip.classList.remove('is-visible');
    tooltip.hidden = true;
  }

  function render() {
    const q = searchQuery.trim().toLowerCase();
    const filtered = COUNTRIES.filter((c) => {
      const matchStatus = activeStatuses.has(c.status);
      const matchText = !q || c.name.toLowerCase().includes(q) || c.code.includes(q);
      return matchStatus && matchText;
    });

    const visibleCodes = new Set(filtered.map((c) => c.code));

    nodesByCode.forEach((targets, code) => {
      const isVisible = visibleCodes.has(code);
      targets.forEach((el) => el.classList.toggle('is-dimmed', !isVisible));
    });

    tbody.innerHTML = filtered
      .map((c) => `
        <tr data-code="${c.code}">
          <td>${c.name}</td>
          <td><code>${c.code.toUpperCase()}</code></td>
          <td><span class="status-pill status-pill--${c.status}">${STATUS_LABELS[c.status]}</span></td>
        </tr>`)
      .join('');

    tbody.querySelectorAll('tr[data-code]').forEach((row) => {
      const code = row.dataset.code;
      row.addEventListener('mouseenter', () => setHighlight(code, true));
      row.addEventListener('mouseleave', () => setHighlight(code, false));
    });

    if (counterEl) counterEl.textContent = `${filtered.length} из ${COUNTRIES.length}`;
    if (emptyEl) emptyEl.hidden = filtered.length > 0;
  }

  legendBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const status = btn.dataset.status;
      if (activeStatuses.has(status)) {
        activeStatuses.delete(status);
        btn.classList.remove('is-active');
        btn.setAttribute('aria-pressed', 'false');
      } else {
        activeStatuses.add(status);
        btn.classList.add('is-active');
        btn.setAttribute('aria-pressed', 'true');
      }
      render();
    });
  });

  searchInput?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    render();
  });

  clearBtn?.addEventListener('click', () => {
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    render();
  });

  resetBtn?.addEventListener('click', () => {
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    activeStatuses.clear();
    ['member', 'associate', 'observer'].forEach((s) => activeStatuses.add(s));
    legendBtns.forEach((btn) => {
      btn.classList.add('is-active');
      btn.setAttribute('aria-pressed', 'true');
    });
    render();
  });

  render();
});

/* =============================================================
   АККОРДЕОН СТРУКТУРНЫХ БЛОКОВ (.obc-accordion-header)
   ============================================================= */
document.addEventListener('DOMContentLoaded', () => {
  const accordionHeaders = document.querySelectorAll('.obc-accordion-header');

  accordionHeaders.forEach(header => {
    header.addEventListener('click', () => {
      const isExpanded = header.getAttribute('aria-expanded') === 'true';
      const content = header.nextElementSibling;
      header.setAttribute('aria-expanded', !isExpanded);
      if (content) content.classList.toggle('is-hidden', isExpanded);
    });
  });
});

/* =============================================================
   ФИНАНСОВАЯ ДИАГРАММА + ТАБЛИЦА (#obsFinChart)
   ============================================================= */
document.addEventListener('DOMContentLoaded', () => {
  const chart = document.getElementById('obsFinChart');
  const table = document.getElementById('obsFinTable');
  if (!chart || !table) return;

  const segments = chart.querySelectorAll('.obs-fin-seg');
  const rows = table.querySelectorAll('tbody tr');
  const buttons = document.querySelectorAll('.obs-fin-btn');
  const steps = document.querySelectorAll('.obs-fin-step');

  const setHover = (idx, state) => {
    segments.forEach(s => { if (s.dataset.idx === idx) s.classList.toggle('is-hovered', state); });
    rows.forEach(r => { if (r.dataset.idx === idx) r.classList.toggle('is-hovered', state); });
  };

  [...segments, ...rows].forEach(el => {
    el.addEventListener('mouseenter', () => setHover(el.dataset.idx, true));
    el.addEventListener('mouseleave', () => setHover(el.dataset.idx, false));
  });

  const chartData = [
    { pct: '60%', usd: '4,8 млн' },
    { pct: '25%', usd: '2,0 млн' },
    { pct: '10%', usd: '0,8 млн' },
    { pct: '5%',  usd: '0,4' }
  ];

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const unit = btn.dataset.unit;

      segments.forEach((seg, i) => {
        seg.textContent = unit === 'money' ? chartData[i].usd : chartData[i].pct;
      });

      document.querySelectorAll('.obs-col-pct').forEach(el => {
        el.style.display = unit === 'money' ? 'none' : '';
      });
      document.querySelectorAll('.obs-col-usd').forEach(el => {
        el.style.display = unit === 'percent' ? 'none' : '';
      });
    });
  });

  steps.forEach(step => {
    step.addEventListener('click', () => {
      steps.forEach(s => s.classList.remove('active'));
      step.classList.add('active');
    });
  });
});

/* =============================================================
   НАПРАВЛЕНИЯ ДЕЯТЕЛЬНОСТИ (.obc-tab)
   ============================================================= */
document.addEventListener("DOMContentLoaded", () => {
  const obcActivitiesData = [
    {
      id: "norm",
      title: "Нормотворчество",
      instruments: [
        "Конвенция о защите буддийского наследия (принята в 2003 г.)",
        "Межгосударственные декларации по ключевым вопросам развития",
        "Рекомендательные резолюции высших органов ОБС"
      ],
      note: "Правовая база формируется на основе консенсуса государств-членов."
    },
    {
      id: "peace",
      title: "Миротворчество",
      instruments: [
        "Добрые услуги Генерального секретаря и специальных посланников",
        "Дипломатическое посредничество в урегулировании споров",
        "Гражданские миссии наблюдателей исключительно по согласию сторон"
      ],
      note: "Важный принцип: деятельность осуществляется строго без военных контингентов."
    },
    {
      id: "politics",
      title: "Политический диалог",
      instruments: [
        "Регулярные саммиты глав государств и правительств",
        "Согласование общих позиций и координация голосований в ООН"
      ],
      note: "Выработка консолидированного голоса буддийского мира на глобальной арене."
    },
    {
      id: "economy",
      title: "Экономическое сотрудничество",
      instruments: [
        "Развитие трансграничного паломнического туризма",
        "Облегчение визового режима для граждан и паломников",
        "Льготные кредиты и гранты Фонда развития ОБС"
      ],
      note: "Приоритет — инфраструктура паломнических маршрутов и устойчивый рост."
    },
    {
      id: "culture",
      title: "Культурно-гуманитарное направление",
      instruments: [
        "Оцифровка и сохранение древних буддийских рукописей",
        "Международные образовательные стипендии и обмены",
        "Межгосударственные культурные фестивали",
        "Оперативная гуманитарная помощь при стихийных бедствиях"
      ],
      note: "Воплощение девиза «Мудрость. Сострадание. Согласие» в гуманитарной практике."
    },
    {
      id: "ecology",
      title: "Экология",
      instruments: [
        "Программы защиты гималайских ледников",
        "Сохранение экосистемы бассейна реки Меконг",
        "Инициатива экологической сертификации «Зелёные монастыри»"
      ],
      note: "Гармоничное сосуществование с природой как часть учения и устойчивого развития."
    },
    {
      id: "interfaith",
      title: "Межрелигиозный диалог",
      instruments: [
        "Международные форумы с участием представителей разных конфессий",
        "Совместные гуманитарные и миротворческие инициативы"
      ],
      note: "Укрепление глобального доверия и предотвращение межконфессиональной розни."
    }
  ];

  const tabs = document.querySelectorAll(".obc-tab");
  const panel = document.getElementById("obc-display-panel");
  const tagEl = document.getElementById("obc-card-tag");
  const titleEl = document.getElementById("obc-card-title");
  const listEl = document.getElementById("obc-instruments-list");
  const noteEl = document.getElementById("obc-card-note");
  const prevBtn = document.getElementById("obc-prev-btn");
  const nextBtn = document.getElementById("obc-next-btn");

  if (!panel || !tagEl || !titleEl || !listEl || !noteEl || !prevBtn || !nextBtn) return;

  let currentIndex = 0;

  function renderActivity(index) {
    const item = obcActivitiesData[index];
    if (!item) return;

    currentIndex = index;
    panel.classList.add("is-updating");

    tabs.forEach((tab, idx) => {
      const isSelected = idx === index;
      tab.classList.toggle("is-active", isSelected);
      tab.setAttribute("aria-selected", isSelected);
    });

    setTimeout(() => {
      tagEl.textContent = `НАПРАВЛЕНИЕ 0${index + 1} / 0${obcActivitiesData.length}`;
      titleEl.textContent = item.title;
      noteEl.textContent = item.note;

      listEl.innerHTML = item.instruments
        .map((inst) => `
          <li class="obc-instrument-item">
            <span class="obc-wheel-bullet" aria-hidden="true">☸</span>
            <span>${inst}</span>
          </li>`)
        .join("");

      panel.classList.remove("is-updating");
    }, 150);
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => renderActivity(idx));
  });

  prevBtn.addEventListener("click", () => {
    const prevIndex = (currentIndex - 1 + obcActivitiesData.length) % obcActivitiesData.length;
    renderActivity(prevIndex);
  });

  nextBtn.addEventListener("click", () => {
    const nextIndex = (currentIndex + 1) % obcActivitiesData.length;
    renderActivity(nextIndex);
  });

  renderActivity(0);
});

/* =============================================================
   ФИЛЬТР ПРОЕКТОВ (#projects)
   ============================================================= */
document.addEventListener('DOMContentLoaded', () => {
  const section = document.querySelector('#projects');
  if (!section) return;

  const filterButtons = section.querySelectorAll('.obc-filter-btn');
  const cards = section.querySelectorAll('.obc-card');

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const selectedCategory = btn.dataset.filter;

      cards.forEach((card) => {
        const cardCategory = card.dataset.category;
        if (selectedCategory === 'all' || cardCategory === selectedCategory) {
          card.classList.remove('is-hidden');
        } else {
          card.classList.add('is-hidden');
        }
      });
    });
  });

  cards.forEach((card) => {
    const toggleBtn = card.querySelector('.obc-toggle-btn');
    if (!toggleBtn) return;

    toggleBtn.addEventListener('click', () => {
      const isOpen = card.classList.toggle('is-open');
      toggleBtn.setAttribute('aria-expanded', isOpen);
      toggleBtn.innerHTML = isOpen
        ? 'Скрыть результат <span class="obc-arrow">▾</span>'
        : 'Результат по замыслу <span class="obc-arrow">▾</span>';
    });
  });
});

/* =============================================================
   i18n + WARM-CACHE (мультиязычность с автопереводом)
   ============================================================= */
(() => {
  /* -------- 1. Статический словарь критичных UI-элементов -------- */
  const dictionary = {
    ru: {
      site_title: "Официальный буддийский портал",
      org_full: "Организация буддийского сотрудничества",
      org_short: "ОБС",
      org_subtitle: "Международная межправительственная организация буддийских стран",
      search_placeholder: "Поиск по сайту...",
      lang_ru: "Русский", lang_en: "English", lang_zh: "中文", lang_bo: "བོད་ཡིག",
      accessibility: "Версия для слабовидящих",
      login: "Личный кабинет",
      footer_copyright: "© 2024 ОБС. Все права защищены.",
      footer_contacts: "Контакты", footer_sitemap: "Карта сайта", footer_privacy: "Политика конфиденциальности",
      btn_reset: "Сбросить", btn_clear: "Очистить", btn_download: "Скачать", btn_read_more: "Подробнее",
      btn_show_result: "Результат по замыслу", btn_hide_result: "Скрыть результат",
      section_history: "История", section_charter: "Устав", section_goals: "Цели",
      section_membership: "Членский состав", section_activities: "Направления деятельности",
      section_projects: "Проекты", section_structure: "Структура", section_finance: "Финансирование",
      map_search_placeholder: "Поиск по карте...",
      legend_member: "Полноправный член",
      legend_associate: "Ассоциированное государство",
      legend_observer: "Государство-наблюдатель",
      map_counter_template: "{n} из {total}",
      fin_unit_all: "Все", fin_unit_percent: "%", fin_unit_money: "$"
    },
    en: {
      site_title: "Official Buddhist Portal",
      org_full: "Organization for Buddhist Cooperation",
      org_short: "OBC",
      org_subtitle: "International intergovernmental organization of Buddhist countries",
      search_placeholder: "Search the portal...",
      lang_ru: "Русский", lang_en: "English", lang_zh: "中文", lang_bo: "བོད་ཡིག",
      accessibility: "Accessibility mode", login: "Personal account",
      footer_copyright: "© 2024 OBC. All rights reserved.",
      footer_contacts: "Contacts", footer_sitemap: "Sitemap", footer_privacy: "Privacy policy",
      btn_reset: "Reset", btn_clear: "Clear", btn_download: "Download", btn_read_more: "Read more",
      btn_show_result: "Intended outcome", btn_hide_result: "Hide outcome",
      section_history: "History", section_charter: "Charter", section_goals: "Goals",
      section_membership: "Membership", section_activities: "Areas of activity",
      section_projects: "Projects", section_structure: "Structure", section_finance: "Financing",
      map_search_placeholder: "Search on the map...",
      legend_member: "Full member", legend_associate: "Associate state", legend_observer: "Observer state",
      map_counter_template: "{n} of {total}",
      fin_unit_all: "All", fin_unit_percent: "%", fin_unit_money: "$"
    },
    zh: {
      site_title: "官方佛教门户网站",
      org_full: "佛教合作组织", org_short: "OBC",
      org_subtitle: "佛教国家国际政府间组织",
      search_placeholder: "搜索网站内容...",
      lang_ru: "Русский", lang_en: "English", lang_zh: "中文", lang_bo: "བོད་ཡིག",
      accessibility: "无障碍模式", login: "个人中心",
      footer_copyright: "© 2024 OBC。版权所有。",
      footer_contacts: "联系方式", footer_sitemap: "网站地图", footer_privacy: "隐私政策",
      btn_reset: "重置", btn_clear: "清空", btn_download: "下载", btn_read_more: "了解更多",
      btn_show_result: "预期结果", btn_hide_result: "隐藏结果",
      section_history: "历史", section_charter: "章程", section_goals: "目标",
      section_membership: "成员", section_activities: "活动方向",
      section_projects: "项目", section_structure: "结构", section_finance: "财务",
      map_search_placeholder: "在地图上搜索...",
      legend_member: "正式成员", legend_associate: "联系国", legend_observer: "观察员国",
      map_counter_template: "{n} / {total}",
      fin_unit_all: "全部", fin_unit_percent: "%", fin_unit_money: "$"
    },
    bo: {
      site_title: "གཞུང་འབྲེལ་ནང་བསྟན་དྲ་བ།",
      org_full: "ནང་བསྟན་མཉམ་ལས་ཚོགས་པ།", org_short: "OBC",
      org_subtitle: "ནང་བསྟན་རྒྱལ་ཁབ་ཀྱི་རྒྱལ་སྤྱིའི་གཞུང་འབྲེལ་ཚོགས་པ།",
      search_placeholder: "དྲ་བའི་ནང་འཚོལ་བ...",
      section_charter: "སྒྲིག་ཡིག", section_goals: "དམིགས་ཡུལ།",
      section_membership: "ཚོགས་མི།", section_activities: "བྱེད་སྒོ།",
      section_projects: "རྣམ་གྲངས།"
    }
  };

  /* -------- 2. Конфигурация -------- */
  const STORAGE_KEY      = "site_selected_lang";
  const CACHE_KEY        = "obs_translate_cache_v1";
  const CACHE_TTL        = 30 * 24 * 60 * 60 * 1000;
  const DEFAULT_LANG     = "ru";
  const AUTO_LANGS       = ["en", "zh"];
  const SUPPORTED_LANGS  = Object.keys(dictionary);

  /* -------- 3. Кэш -------- */
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}") || {}; } catch { cache = {}; }
  const saveCache = () => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch {} };

  function hash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    return h.toString(36);
  }

  /* -------- 4. API перевода -------- */
  const API_URL = "https://translate.googleapis.com/translate_a/single";

  function chunkText(text, maxLen = 900) {
    if (text.length <= maxLen) return [text];
    const out = [];
    let buf = "";
    for (const s of text.split(/(?<=[.!?])\s+/)) {
      if ((buf + " " + s).length > maxLen && buf) { out.push(buf); buf = s; }
      else buf += (buf ? " " : "") + s;
    }
    if (buf) out.push(buf);
    return out;
  }

  async function apiTranslate(text, targetLang) {
    if (!text || !text.trim() || targetLang === "ru") return text;
    if (!AUTO_LANGS.includes(targetLang)) return null;

    const key = `${targetLang}:${hash(text)}`;
    const hit = cache[key];
    if (hit && Date.now() - hit.t < CACHE_TTL) return hit.v;

    try {
      const parts = chunkText(text);
      const out = [];
      for (const p of parts) {
        const url = `${API_URL}?client=gtx&sl=ru&tl=${targetLang}&dt=t&q=${encodeURIComponent(p)}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        out.push((data[0] || []).map(seg => seg[0] || "").join(""));
        await new Promise(r => setTimeout(r, 0));
      }
      const result = out.join(" ");
      if (result && result !== text) {
        cache[key] = { v: result, t: Date.now() };
        saveCache();
        return result;
      }
    } catch (e) {
      console.warn("[i18n] translate error:", e);
    }
    return null;
  }

  /* -------- 5. Сохранение оригиналов -------- */
  const textOriginals = new WeakMap();
  const attrOriginals = new WeakMap();

  const saveOriginalText = (node) => {
    if (!textOriginals.has(node)) textOriginals.set(node, node.textContent);
    return textOriginals.get(node);
  };
  const saveOriginalAttr = (el, attr) => {
    if (!attrOriginals.has(el)) attrOriginals.set(el, {});
    const m = attrOriginals.get(el);
    if (!(attr in m)) m[attr] = el.getAttribute(attr);
    return m[attr];
  };

  /* -------- 6. Обход DOM -------- */
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "SVG", "PATH", "G", "TEXT"]);

  function collectTextNodes(root) {
    const out = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (p.closest("[data-i18n]")) return NodeFilter.FILTER_REJECT;
        if (SKIP_TAGS.has(p.tagName)) return NodeFilter.FILTER_REJECT;
        if (!node.textContent.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let n; while ((n = walker.nextNode())) out.push(n);
    return out;
  }

  function collectAttrElements(root) {
    const out = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
      acceptNode(node) {
        if (SKIP_TAGS.has(node.tagName)) return NodeFilter.FILTER_REJECT;
        if (node.closest("[data-i18n]")) return NodeFilter.FILTER_REJECT;
        if (["placeholder", "title", "aria-label", "alt"].some(a => node.hasAttribute(a)))
          return NodeFilter.FILTER_ACCEPT;
        return NodeFilter.FILTER_REJECT;
      }
    });
    let n; while ((n = walker.nextNode())) out.push(n);
    return out;
  }

  /* -------- 7. Очередь -------- */
  let cancelled = false;
  const queue = [];
  let busy = false;

  async function pump() {
    if (busy) return;
    busy = true;
    while (queue.length && !cancelled) {
      const task = queue.shift();
      try { await task(); } catch (e) { console.warn(e); }
    }
    busy = false;
  }
  const enqueue = (fn) => { queue.push(fn); pump(); };

  /* -------- 8. Перевод узлов и атрибутов -------- */
  async function translateNode(node, lang) {
    if (node.__trLang === lang) return;
    const original = saveOriginalText(node);
    if (!original.trim()) return;
    const translated = await apiTranslate(original, lang);
    if (translated && !cancelled) {
      node.textContent = translated;
      node.__trLang = lang;
      tick();
    }
  }

  async function translateAttrs(el, lang) {
    if (el.__trLang === lang) return;
    for (const attr of ["placeholder", "title", "aria-label", "alt"]) {
      if (!el.hasAttribute(attr)) continue;
      const orig = saveOriginalAttr(el, attr);
      if (!orig) continue;
      const tr = await apiTranslate(orig, lang);
      if (tr && !cancelled) el.setAttribute(attr, tr);
    }
    el.__trLang = lang;
    tick();
  }

  /* -------- 9. Восстановление оригиналов -------- */
  function restoreAll() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (textOriginals.has(n)) {
        n.textContent = textOriginals.get(n);
        delete n.__trLang;
      }
    }
    document.querySelectorAll("*").forEach(el => {
      if (attrOriginals.has(el)) {
        const m = attrOriginals.get(el);
        for (const a in m) el.setAttribute(a, m[a]);
        delete el.__trLang;
      }
    });
  }

  /* -------- 10. Прогресс-бар -------- */
  let bar = null, totalTasks = 0, doneTasks = 0;

  function createBar() {
    bar = document.createElement("div");
    bar.id = "obs-i18n-progress";
    bar.style.cssText =
      "position:fixed;top:0;left:0;height:3px;width:0;background:#f39200;" +
      "z-index:99999;pointer-events:none;transition:width .25s ease,opacity .3s;display:none";
    document.body.appendChild(bar);
  }
  function startProgress(total) {
    totalTasks = total; doneTasks = 0;
    bar.style.display = "block";
    bar.style.opacity = "1";
    bar.style.width = "0%";
  }
  function tick() {
    doneTasks++;
    const pct = totalTasks ? Math.min(100, (doneTasks / totalTasks) * 100) : 100;
    bar.style.width = pct + "%";
    if (pct >= 100) {
      bar.style.opacity = "0";
      setTimeout(() => { bar.style.display = "none"; bar.style.width = "0%"; }, 400);
    }
  }

  /* -------- 11. Применение языка -------- */
  function applyStaticDict(lang) {
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const k = el.dataset.i18n;
      const v = dictionary[lang]?.[k] ?? dictionary.ru?.[k];
      if (v) el.textContent = v;
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
      const k = el.dataset.i18nPlaceholder;
      const v = dictionary[lang]?.[k] ?? dictionary.ru?.[k];
      if (v) el.setAttribute("placeholder", v);
    });
  }

  function updateSwitcher(lang) {
    document.querySelectorAll(".lang-switcher a[data-lang]").forEach(a => {
      a.classList.toggle("active", a.dataset.lang === lang);
    });
  }

  async function applyLanguage(lang) {
    const target = SUPPORTED_LANGS.includes(lang) ? lang : DEFAULT_LANG;
    document.documentElement.lang = target;
    try { localStorage.setItem(STORAGE_KEY, target); } catch {}

    cancelled = true;
    queue.length = 0;

    restoreAll();
    applyStaticDict(target);
    updateSwitcher(target);

    if (target !== "ru" && AUTO_LANGS.includes(target)) {
      cancelled = false;

      const textNodes = collectTextNodes(document.body);
      const attrEls   = collectAttrElements(document.body);
      startProgress(textNodes.length + attrEls.length);

      textNodes.forEach(node => enqueue(() => translateNode(node, target)));
      attrEls.forEach(el => enqueue(() => translateAttrs(el, target)));
    }

    window.dispatchEvent(new CustomEvent("site:languageChanged", { detail: { language: target } }));
  }

  /* -------- 12. Инициализация -------- */
  function getInitialLang() {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s && SUPPORTED_LANGS.includes(s)) return s;
    } catch {}
    const nav = (navigator.language || "").slice(0, 2).toLowerCase();
    return SUPPORTED_LANGS.includes(nav) ? nav : DEFAULT_LANG;
  }

  /* Предзагрузка warm-cache с сервера (шаг 2) */
  async function preloadCache() {
    const lang = getInitialLang();
    if (lang === "ru" || !AUTO_LANGS.includes(lang)) return;
    try {
      const res = await fetch(`/i18n/i18n-cache-${lang}.json`, { cache: "force-cache" });
      if (!res.ok) return;
      const remote = await res.json();
      // Локальный кэш имеет приоритет — remote только добивает недостающее
      for (const k in remote) if (!cache[k]) cache[k] = remote[k];
      saveCache();
      console.info(`[i18n] warm-cache ${lang}: ${Object.keys(remote).length} записей`);
    } catch (e) {
      console.warn("[i18n] warm-cache недоступен:", e);
    }
  }

  async function init() {
    createBar();
    await preloadCache();          // ← загрузка готового кэша (50–150 мс)
    applyLanguage(getInitialLang());

    document.querySelectorAll(".lang-switcher a[data-lang]").forEach(a => {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        applyLanguage(a.dataset.lang);
      });
    });

    // Динамический контент (раскрытые аккордеоны, отрисованные строки таблиц)
    if ("MutationObserver" in window) {
      const mo = new MutationObserver((muts) => {
        const lang = document.documentElement.lang;
        if (lang === "ru" || !AUTO_LANGS.includes(lang)) return;
        for (const m of muts) {
          m.addedNodes.forEach(node => {
            if (node.nodeType !== 1) return;
            if (node.closest && node.closest("[data-i18n]")) return;
            collectTextNodes(node).forEach(t => enqueue(() => translateNode(t, lang)));
            collectAttrElements(node).forEach(el => enqueue(() => translateAttrs(el, lang)));
          });
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
  }

  /* -------- 13. Публичный API -------- */
  window.SiteI18n = {
    setLanguage: applyLanguage,
    getLanguage: () => document.documentElement.lang || DEFAULT_LANG,
    clearCache: () => { cache = {}; try { localStorage.removeItem(CACHE_KEY); } catch {} },
    exportCache: () => {
      const raw = localStorage.getItem(CACHE_KEY) || "{}";
      const lang = document.documentElement.lang || DEFAULT_LANG;
      const blob = new Blob([raw], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `i18n-cache-${lang}.json`;
      a.click();
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
document.addEventListener('DOMContentLoaded', () => {
  const membership = document.querySelector('.membership');
  if (!membership) return;

  const layout = membership.querySelector('.membership__layout') || membership;
  const mapWrap = membership.querySelector('[data-map-wrap]') || membership.querySelector('.map-wrap');
  const zoomControls = membership.querySelector('.map-zoom-controls');
  const legend = membership.querySelector('.legend');
  const tableHead = membership.querySelector('.table-head');
  const tableCard = tableHead ? tableHead.closest('.card') : null;

  // 1. Выносим кнопки зума в .map-wrap, чтобы они стояли неподвижно в углу карты
  if (mapWrap && zoomControls && zoomControls.parentElement !== mapWrap) {
    mapWrap.appendChild(zoomControls);
  }

  // 2. Переносим панель фильтров (.legend) прямо между картой и таблицей
  if (legend) {
    if (tableCard && tableCard.parentElement === layout) {
      layout.insertBefore(legend, tableCard);
    } else if (tableHead) {
      tableHead.parentElement.insertBefore(legend, tableHead);
    }
  }
});
document.addEventListener("DOMContentLoaded", () => {
  const docLinks = document.querySelectorAll("a[data-doc]");
  if (!docLinks.length) return;

  // Справочник файлов и имён при скачивании для каждого документа
  const DOCS_CONFIG = {
    declaration: {
      ru: { path: "docs/declaration-ru.pdf", name: "Lumbini-Declaration-RU.pdf" },
      en: { path: "docs/declaration-en.pdf", name: "Lumbini-Declaration-EN.pdf" },
      zh: { path: "docs/declaration-zh.pdf", name: "Lumbini-Declaration-ZH.pdf" },
      bo: { path: "docs/declaration-bo.pdf", name: "Lumbini-Declaration-BO.pdf" }
    },
    charter: {
      ru: { path: "docs/charter-ru.pdf", name: "OBC-Charter-RU.pdf" },
      en: { path: "docs/charter-en.pdf", name: "OBC-Charter-EN.pdf" },
      zh: { path: "docs/charter-zh.pdf", name: "OBC-Charter-ZH.pdf" },
      bo: { path: "docs/charter-bo.pdf", name: "OBC-Charter-BO.pdf" }
    },
    privileges: {
      ru: { path: "docs/privileges-ru.pdf", name: "OBC-Privileges-RU.pdf" },
      en: { path: "docs/privileges-en.pdf", name: "OBC-Privileges-EN.pdf" },
      zh: { path: "docs/privileges-zh.pdf", name: "OBC-Privileges-ZH.pdf" },
      bo: { path: "docs/privileges-bo.pdf", name: "OBC-Privileges-BO.pdf" }
    }
  };

  function updateAllDocLinks(lang) {
    const code = (lang || "ru").trim().toLowerCase();

    docLinks.forEach((link) => {
      const docKey = link.dataset.doc;
      const docVersions = DOCS_CONFIG[docKey];
      if (!docVersions) return;

      const file = docVersions[code] || docVersions.ru;
      link.href = file.path;
      link.setAttribute("download", file.name);
    });
  }

  // 1. Устанавливаем ссылки при загрузке страницы
  const savedLang =
    localStorage.getItem("site_selected_lang") ||
    localStorage.getItem("obc_lang") ||
    document.documentElement.lang ||
    "ru";
  updateAllDocLinks(savedLang);

  // 2. Следим за сменой языка на теге <html>
  const observer = new MutationObserver(() => {
    updateAllDocLinks(document.documentElement.lang);
  });
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"]
  });

  // 3. Обновляем при клике на любую кнопку переключателя языка
  document.addEventListener("click", (e) => {
    const langEl = e.target.closest("[data-lang]");
    if (langEl) {
      updateAllDocLinks(langEl.dataset.lang);
    }
  });
});
