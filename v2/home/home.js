/* ZETTA HOME — главная: интерактив блоков */
(function () {
	'use strict';

	/* «С чего начнём?» — карточки-табы: открыта всегда одна */
	/* data-home-tabs-animate — плавная смена высоты карточек (FLIP) + каскадное появление контента (v2) */
	var EASE = 'cubic-bezier(.32, .72, 0, 1)';
	var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	document.querySelectorAll('[data-home-tabs]').forEach(function (root) {
		var cards = Array.prototype.slice.call(root.querySelectorAll('.home-start__card'));
		var animate = root.hasAttribute('data-home-tabs-animate') && !reduceMotion && !!Element.prototype.animate;

		cards.forEach(function (card) {
			var toggle = card.querySelector('.home-start__toggle');
			toggle.addEventListener('click', function () {
				if (card.classList.contains('is-active')) return;

				// First: высоты до переключения
				var before = animate ? cards.map(function (c) { return c.getBoundingClientRect().height; }) : null;
				var prev = root.querySelector('.home-start__card.is-active');

				cards.forEach(function (other) {
					var isCurrent = other === card;
					other.classList.toggle('is-active', isCurrent);
					other.querySelector('.home-start__toggle').setAttribute('aria-expanded', String(isCurrent));
					other.querySelector('.home-start__body').hidden = !isCurrent;
				});

				if (!animate) return;

				// Last + Invert + Play: анимируем высоту от старой к новой
				cards.forEach(function (c, i) {
					var after = c.getBoundingClientRect().height;
					if (Math.abs(after - before[i]) < 1) return;
					c.classList.add('is-animating');
					var anim = c.animate(
						[{ height: before[i] + 'px' }, { height: after + 'px' }],
						{ duration: 560, easing: EASE }
					);
					anim.onfinish = anim.oncancel = function () { c.classList.remove('is-animating'); };
				});

				// Каскадное появление контента и «Подробнее» у свернувшейся карточки
				card.classList.remove('is-revealing');
				if (prev) prev.classList.remove('is-collapsing');
				void card.offsetWidth; // перезапуск CSS-анимации
				card.classList.add('is-revealing');
				if (prev) prev.classList.add('is-collapsing');
				setTimeout(function () {
					card.classList.remove('is-revealing');
					if (prev) prev.classList.remove('is-collapsing');
				}, 900);
			});
		});
	});

	/* FAQ (v2): плавное раскрытие, открыт только один вопрос.
	   Анимируется высота всей карточки (от высоты вопроса до полной) — без скачка в конце. */
	document.querySelectorAll('[data-home-faq]').forEach(function (list) {
		var items = Array.prototype.slice.call(list.querySelectorAll('details'));
		var canAnimate = !reduceMotion && !!Element.prototype.animate;

		function run(item, from, to, done) {
			if (item._faqAnim) item._faqAnim.cancel();
			var answer = item.querySelector('.home-faq__answer');
			var opening = to > from;
			var a = item.animate([{ height: from + 'px' }, { height: to + 'px' }],
				{ duration: opening ? 480 : 380, easing: EASE });
			answer.animate([{ opacity: opening ? 0 : 1 }, { opacity: opening ? 1 : 0 }],
				{ duration: opening ? 420 : 220, delay: opening ? 80 : 0, easing: 'ease-out', fill: 'backwards' });
			item._faqAnim = a;
			a.onfinish = function () { item._faqAnim = null; if (done) done(); };
		}

		function close(item) {
			if (!item.open || item.classList.contains('is-closing')) return;
			if (!canAnimate) { item.open = false; return; }
			item.classList.add('is-closing'); // иконка сразу возвращается в «+»
			var from = item.getBoundingClientRect().height;
			var to = item.querySelector('summary').getBoundingClientRect().height;
			run(item, from, to, function () {
				item.style.height = to + 'px'; // держим высоту, пока снимаем open, — без мигания
				item.open = false;
				item.classList.remove('is-closing');
				item.style.height = '';
			});
		}

		function open(item) {
			items.forEach(function (other) { if (other !== item) close(other); });
			if (!canAnimate) { item.open = true; return; }
			var from = item.getBoundingClientRect().height;
			item.classList.remove('is-closing');
			item.open = true;
			var to = item.getBoundingClientRect().height;
			run(item, from, to);
		}

		items.forEach(function (item) {
			item.querySelector('summary').addEventListener('click', function (e) {
				e.preventDefault();
				if (item.open && !item.classList.contains('is-closing')) close(item);
				else open(item);
			});
		});
	});

	/* Избранное (v2): переключение, пульс сердца с кольцом и отклик карточки */
	document.querySelectorAll('[data-home-fav]').forEach(function (btn) {
		var fill = document.createElement('span');
		fill.className = 'home-fav__fill';
		var ring = document.createElement('span');
		ring.className = 'home-fav__ring';
		btn.appendChild(fill);
		btn.appendChild(ring);
		var card = btn.closest('.home-concept');

		function restart(el, cls) {
			el.classList.remove(cls);
			void el.offsetWidth; // перезапуск CSS-анимации при быстрых повторных кликах
			el.classList.add(cls);
		}
		btn.addEventListener('animationend', function (e) { if (e.target === btn) btn.classList.remove('is-pop'); });
		if (card) card.addEventListener('animationend', function (e) {
			if (e.animationName === 'home-fav-glare') card.classList.remove('is-saved');
		});

		btn.addEventListener('click', function (e) {
			e.preventDefault();
			e.stopPropagation(); // карточка целиком — ссылка
			var on = btn.getAttribute('aria-pressed') !== 'true';
			btn.setAttribute('aria-pressed', on ? 'true' : 'false');
			btn.setAttribute('aria-label', on ? 'Убрать из избранного' : 'Добавить в избранное');
			if (!on) return; // снятие — без эффектов, сердце просто гаснет
			restart(btn, 'is-pop');
			if (card) restart(card, 'is-saved');
		});
	});

	/* Точечная сетка (финальный CTA, тёмная глава ЛК): подсветка следует за курсором */
	document.querySelectorAll('[data-home-dots]').forEach(function (section) {
		if (!window.matchMedia('(hover: hover)').matches) return;
		var cs = getComputedStyle(section);
		var x0 = parseFloat(cs.getPropertyValue('--gx')) / 100 || .72, y0 = parseFloat(cs.getPropertyValue('--gy')) / 100 || .4;
		var target = { x: x0, y: y0 }, cur = { x: x0, y: y0 }, raf = null;
		var k = reduceMotion ? 1 : .18;
		function tick() {
			cur.x += (target.x - cur.x) * k;
			cur.y += (target.y - cur.y) * k;
			section.style.setProperty('--gx', (cur.x * 100).toFixed(2) + '%');
			section.style.setProperty('--gy', (cur.y * 100).toFixed(2) + '%');
			raf = Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) > .0005 ? requestAnimationFrame(tick) : null;
		}
		section.addEventListener('pointermove', function (e) {
			var r = section.getBoundingClientRect();
			target.x = (e.clientX - r.left) / r.width;
			target.y = (e.clientY - r.top) / r.height;
			section.classList.add('is-pointer');
			if (!raf) raf = requestAnimationFrame(tick);
		});
		section.addEventListener('pointerleave', function () { section.classList.remove('is-pointer'); });
	});

	/* Макет личного кабинета (v2): вкладки «Ход проекта / Документы / Заказы» */
	document.querySelectorAll('[data-home-lk]').forEach(function (lk) {
		var tabs = Array.prototype.slice.call(lk.querySelectorAll('[role="tab"]'));
		var box = lk.querySelector('.home-lk__panels');
		var canAnimate = !reduceMotion && !!Element.prototype.animate;

		function activate(tab, focus) {
			if (tab.classList.contains('is-active')) return;
			var h0 = box.getBoundingClientRect().height;
			var next = null;
			tabs.forEach(function (t) {
				var on = t === tab;
				t.classList.toggle('is-active', on);
				t.setAttribute('aria-selected', String(on));
				t.tabIndex = on ? 0 : -1;
				var panel = document.getElementById(t.getAttribute('aria-controls'));
				panel.hidden = !on;
				if (on) next = panel;
			});
			if (focus) tab.focus();
			if (!canAnimate) return;
			// высота блока — плавно, содержимое — каскадом снизу
			var h1 = box.getBoundingClientRect().height;
			if (Math.abs(h1 - h0) > 1) {
				box.style.overflow = 'hidden';
				var a = box.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 480, easing: EASE });
				a.onfinish = a.oncancel = function () { box.style.overflow = ''; };
			}
			Array.prototype.slice.call(next.children).forEach(function (child, i) {
				child.animate(
					[{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
					{ duration: 420, delay: 60 + i * 60, easing: EASE, fill: 'backwards' }
				);
			});
			// строки списков — лёгким каскадом
			Array.prototype.slice.call(next.querySelectorAll('.home-lk__list > li')).forEach(function (li, i) {
				li.animate(
					[{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
					{ duration: 380, delay: 80 + i * 50, easing: EASE, fill: 'backwards' }
				);
			});
		}

		tabs.forEach(function (tab, i) {
			tab.addEventListener('click', function () { activate(tab); });
			tab.addEventListener('keydown', function (e) {
				var dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
				if (!dir) return;
				e.preventDefault();
				activate(tabs[(i + dir + tabs.length) % tabs.length], true);
			});
		});
	});

	/* Галерея Центра (v2): счётчик «N / всего» в мобильной ленте */
	document.querySelectorAll('[data-home-gallery]').forEach(function (gallery) {
		var track = gallery.querySelector('.home-gallery__track');
		var current = gallery.querySelector('[data-home-gallery-current]');
		if (!track || !current) return;
		var items = track.children;
		var ticking = false;
		function update() {
			ticking = false;
			var first = items[0];
			if (!first) return;
			var step = first.getBoundingClientRect().width + 8; // ширина фото + зазор
			var index = Math.round(track.scrollLeft / step);
			current.textContent = String(Math.min(index, items.length - 1) + 1);
		}
		track.addEventListener('scroll', function () {
			if (!ticking) { ticking = true; requestAnimationFrame(update); }
		}, { passive: true });
	});

	/* «Подборка к интерьеру» — точки на фото переключают карточку товара */
	document.querySelectorAll('[data-home-picks]').forEach(function (scene) {
		var section = scene.closest('section');
		var product = section && section.querySelector('[data-home-picks-product]');
		if (!product) return;

		var fields = {
			img: product.querySelector('[data-field="img"]'),
			price: product.querySelector('[data-field="price"]'),
			name: product.querySelector('[data-field="name"]')
		};
		var spots = Array.prototype.slice.call(scene.querySelectorAll('.home-hotspot'));
		// v2: товары в списке под фото — кнопки с тем же data-key, что у точек
		var items = Array.prototype.slice.call(section.querySelectorAll('.home-picks__list .home-mini[data-key]'));
		var animate = scene.hasAttribute('data-home-picks-animate') && !reduceMotion && !!Element.prototype.animate;
		var animTargets = [product.querySelector('.home-picks__product-img'), fields.price, fields.name].filter(Boolean);
		var swapping = null;

		function fill(spot) {
			fields.img.src = spot.dataset.img;
			fields.price.textContent = spot.dataset.price.replace(/ /g, '\u00a0');
			fields.name.textContent = spot.dataset.name;
		}

		// Смена карточки: старый товар уходит вниз в расфокус, новый проявляется (каскадом)
		function swap(spot) {
			if (!animate) { fill(spot); return; }
			if (swapping) swapping.forEach(function (a) { a.cancel(); });
			var out = animTargets.map(function (el, i) {
				return el.animate(
					[{ opacity: 1, transform: 'none', filter: 'blur(0)' },
					 { opacity: 0, transform: 'translateY(6px)', filter: 'blur(4px)' }],
					{ duration: 180, delay: i * 30, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' }
				);
			});
			swapping = out;
			out[out.length - 1].onfinish = function () {
				// высота названия меняется (1 ↔ 2 строки) — анимируем её, чтобы кнопки ниже съезжали плавно
				var nameEl = fields.name;
				var h0 = nameEl.getBoundingClientRect().height;
				fill(spot);
				var h1 = nameEl.getBoundingClientRect().height;
				if (Math.abs(h1 - h0) > 1) {
					nameEl.style.overflow = 'hidden';
					var grow = nameEl.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 420, easing: EASE });
					grow.onfinish = grow.oncancel = function () { nameEl.style.overflow = ''; };
				}
				var inn = animTargets.map(function (el, i) {
					return el.animate(
						[{ opacity: 0, transform: 'translateY(-6px)', filter: 'blur(4px)' },
						 { opacity: 1, transform: 'none', filter: 'blur(0)' }],
						{ duration: 420, delay: i * 50, easing: EASE, fill: 'backwards' }
					);
				});
				out.forEach(function (a) { a.cancel(); });
				swapping = inn;
			};
		}

		function select(key, source) {
			var spot = spots.filter(function (s) { return s.dataset.key === key; })[0];
			if (!spot || spot.classList.contains('is-active')) return;
			spots.forEach(function (s) {
				var isCurrent = s === spot;
				s.classList.toggle('is-active', isCurrent);
				s.setAttribute('aria-pressed', String(isCurrent));
			});
			items.forEach(function (it) {
				var isCurrent = it.dataset.key === key;
				it.classList.toggle('is-active', isCurrent);
				it.setAttribute('aria-pressed', String(isCurrent));
			});
			swap(spot);
			// клик в списке: на мобильном карточка товара выше списка — подкручиваем к ней, если она не видна
			if (source === 'list') {
				var r = product.getBoundingClientRect();
				if (r.top < 0 || r.top > window.innerHeight - 120) {
					product.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
				}
			}
		}

		spots.forEach(function (spot, i) {
			if (!spot.dataset.key) spot.dataset.key = 'spot-' + i; // v1: без ключей — работают только точки
			spot.addEventListener('click', function () { select(spot.dataset.key, 'spot'); });
		});
		items.forEach(function (it) {
			it.addEventListener('click', function () { select(it.dataset.key, 'list'); });
		});
	});
})();
