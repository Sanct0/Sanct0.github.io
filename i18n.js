(function () {
  const LANG_INDEX = { ru: -1, en: 0, zh: 1, bo: 2 };
  const originalNodes = new WeakMap();
  let currentLang = localStorage.getItem("obc_lang") || "ru";

  // Собираем все текстовые узлы на странице и запоминаем исходный русский текст
  function collectTextNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) {
      const trimmed = node.nodeValue.trim();
      if (!trimmed) continue;
      if (!originalNodes.has(node)) {
        originalNodes.set(node, node.nodeValue);
      }
      nodes.push(node);
    }
    return nodes;
  }

  function translateText(rawText, lang) {
    if (lang === "ru") return rawText;
    const idx = LANG_INDEX[lang];
    if (idx === undefined) return rawText;

    const trimmed = rawText.trim();
    if (OBC_LOCALES[trimmed] && OBC_LOCALES[trimmed][idx]) {
      return rawText.replace(trimmed, OBC_LOCALES[trimmed][idx]);
    }
    return rawText;
  }

  function applyLanguage(lang) {
    currentLang = lang;
    localStorage.setItem("obc_lang", lang);
    document.documentElement.lang = lang;

    // 1. Переводим текстовые узлы
    const nodes = collectTextNodes(document.body);
    nodes.forEach((node) => {
      const orig = originalNodes.get(node);
      node.nodeValue = translateText(orig, lang);
    });

    // 2. Переводим placeholder у поля поиска
    document.querySelectorAll("input[placeholder]").forEach((input) => {
      if (!input.dataset.origPlaceholder) {
        input.dataset.origPlaceholder = input.placeholder;
      }
      input.placeholder = translateText(input.dataset.origPlaceholder, lang);
    });

    // 3. Обновляем активный класс у кнопок переключателя языка
    document.querySelectorAll("[data-lang], .lang-btn").forEach((btn) => {
      const btnLang = (btn.dataset.lang || btn.textContent).trim().toLowerCase();
      btn.classList.toggle("active", btnLang === lang);
    });
  }

  // Привязываем клики ко всем кнопкам RU / EN / ZH / BO
  document.addEventListener("DOMContentLoaded", () => {
    collectTextNodes(document.body);

    document.querySelectorAll("a, button, span").forEach((el) => {
      const code = el.textContent.trim().toLowerCase();
      if (["ru", "en", "zh", "bo"].includes(code) && el.children.length === 0) {
        el.style.cursor = "pointer";
        el.dataset.lang = code;
        el.addEventListener("click", (e) => {
          e.preventDefault();
          applyLanguage(code);
        });
      }
    });

    if (currentLang !== "ru") {
      applyLanguage(currentLang);
    }
  });

  // Делаем функцию доступной глобально, если захотите вызывать её вручную
  window.setOBCLanguage = applyLanguage;
})();