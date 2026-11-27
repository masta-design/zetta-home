/*
 * ZETTA HOME — появление крупных блоков при прокрутке (v2).
 * Apple-like: мягкий подъём, проявление и уход расфокуса. Один раз за загрузку страницы.
 * Анимируются только крупные блоки; мелкие элементы (кнопки, строки, точки) — нет.
 */
(function () {
	'use strict';

	var html = document.documentElement;
	function unpend() { html.classList.remove('home-reveal-pending'); }

	if (!('IntersectionObserver' in window)) return unpend();
	if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return unpend();

	// Крупные блоки страницы
	var SELECTORS = [
		// хиро анимируется отдельно — CSS-интро .home-hero--intro
		'.home-start__head', '.home-start__cards',
		'.home-how__heading', '.home-how__lead', '.home-how__media', '.home-how__steps',
		'.home-ideas__intro', '.home-ideas__main', '.home-concepts__title', '.home-concepts .home-concept', '.home-concepts__more',
		'.home-plaque',
		'.home-split-head',
		'.home-picks__scene', '.home-picks__product', '.home-picks__list', '.home-picks__auto-title', '.home-picks__auto-text',
		'.home-furnish__intro', '.home-furnish .home-category',
		'.home-gallery', '.home-center__step',
		'.home-calc__params', '.home-calc__result', // калькулятор — два острова, появляются каскадом
		'.home-contractor__media', '.home-offers', '.home-vs',
		'.home-manage__text', '.home-manage__demo',
		'.home-about2__media', '.home-about2__content',
		'.home-faq__intro', '.home-faq__list', '.home-final__text', '.home-final__actions'
	];

	var STAGGER = 90;     // мс между блоками, появившимися одновременно
	var MAX_STAGGER = 4;  // не больше 4 шагов задержки

	var root = document.querySelector('.home');
	if (!root) return unpend();

	// Элементы внутри горизонтальной карусели (мобильная лента категорий) анимируем целиком — лентой
	function resolveTarget(el) {
		var list = el.closest('.home-furnish__list');
		if (list && getComputedStyle(list).display !== 'contents') return list;
		return el;
	}

	var targets = [];
	root.querySelectorAll(SELECTORS.join(',')).forEach(function (el) {
		var t = resolveTarget(el);
		if (targets.indexOf(t) === -1) targets.push(t);
	});

	function finish(el) {
		// снимаем служебные классы — элемент возвращается к обычным стилям (ховеры, transform и т. п.)
		el.classList.remove('home-reveal', 'is-revealed');
		el.style.removeProperty('transition-delay');
	}

	function reveal(el, delay) {
		if (delay) el.style.transitionDelay = delay + 'ms';
		el.classList.add('is-revealed');
		var done = false;
		function end(e) {
			// ждём именно подъём (transform, 1.1 с) — он длиннее прозрачности и расфокуса (0.9 с), иначе в конце был бы микрорывок
			if (done || (e && (e.target !== el || e.propertyName !== 'transform'))) return;
			done = true;
			el.removeEventListener('transitionend', end);
			finish(el);
		}
		el.addEventListener('transitionend', end);
		setTimeout(end, 1400 + (delay || 0)); // страховка, если transitionend не придёт
	}

	var io = new IntersectionObserver(function (entries) {
		var visible = entries.filter(function (e) { return e.isIntersecting; });
		// порядок каскада — сверху вниз, слева направо
		visible.sort(function (a, b) {
			return (a.boundingClientRect.top - b.boundingClientRect.top) || (a.boundingClientRect.left - b.boundingClientRect.left);
		});
		visible.forEach(function (entry, i) {
			io.unobserve(entry.target);
			reveal(entry.target, Math.min(i, MAX_STAGGER) * STAGGER);
		});
	}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

	targets.forEach(function (el) {
		// блоки, уже оставшиеся выше экрана (восстановленная прокрутка), показываем сразу
		if (el.getBoundingClientRect().bottom < 0) return;
		el.classList.add('home-reveal');
		io.observe(el);
	});
	unpend(); // теперь блоки скрыты классом home-reveal
})();
