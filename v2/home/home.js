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

	/* Хиро: параллакс от курсора. Фото (задний план) смещается против курсора,
	   карточки и CTA (передний план) — за ним. Значения --px/--py от −1 до 1, плавно догоняют курсор. */
	document.querySelectorAll('[data-home-parallax]').forEach(function (media) {
		if (reduceMotion) return;
		var mq = window.matchMedia('(hover: hover) and (min-width: 1024px)');
		// Плавность: «пружина» с затуханием, не зависящая от частоты кадров.
		// Цель сначала мягко догоняется (aim), а уже за ней — само смещение (cur): двойное сглаживание
		// убирает рывки при резком входе курсора и на быстрых движениях.
		var TAU_AIM = .18, TAU = .45; // секунды
		var target = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, cur = { x: 0, y: 0 }, raf = null, last = 0;
		function tick(now) {
			var dt = last ? Math.min((now - last) / 1000, .05) : 1 / 60;
			last = now;
			var ka = 1 - Math.exp(-dt / TAU_AIM), k = 1 - Math.exp(-dt / TAU);
			aim.x += (target.x - aim.x) * ka;
			aim.y += (target.y - aim.y) * ka;
			cur.x += (aim.x - cur.x) * k;
			cur.y += (aim.y - cur.y) * k;
			media.style.setProperty('--px', cur.x.toFixed(4));
			media.style.setProperty('--py', cur.y.toFixed(4));
			var moving = Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) > .0008;
			if (moving) raf = requestAnimationFrame(tick); else { raf = null; last = 0; }
		}
		function go() { if (!raf) raf = requestAnimationFrame(tick); }
		media.addEventListener('pointermove', function (e) {
			if (!mq.matches || e.pointerType === 'touch') return;
			var r = media.getBoundingClientRect();
			target.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2));
			target.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2));
			go();
		});
		media.addEventListener('pointerleave', function () { target.x = 0; target.y = 0; go(); });
		mq.addEventListener && mq.addEventListener('change', function () { target.x = target.y = 0; go(); });
	});

	/* Хиро: наклон карточек-«мыслей» к курсору (3D-tilt) + блик по стеклу.
	   Реагируют на курсор во всей зоне фото: каждая карточка поворачивается в его сторону
	   (до 7°, чем дальше курсор — тем сильнее), блик смещается к курсору. Только десктоп с мышью. */
	document.querySelectorAll('[data-home-tilt]').forEach(function (list) {
		if (reduceMotion) return;
		var media = list.closest('.home-hero__media') || list;
		var mq = window.matchMedia('(hover: hover) and (min-width: 1024px)');
		var MAX = 7; // градусов

		var cards = Array.prototype.slice.call(list.querySelectorAll('.home-hero__thought')).map(function (item) {
			var link = item.querySelector('.home-hero__thought-link');
			var glare = document.createElement('span');
			glare.className = 'home-hero__thought-glare';
			glare.setAttribute('aria-hidden', 'true');
			link.appendChild(glare);
			return { item: item, link: link, target: { x: 0, y: 0 }, cur: { x: 0, y: 0 } };
		});
		var raf = null;

		function tick() {
			raf = null;
			var moving = false;
			cards.forEach(function (c) {
				c.cur.x += (c.target.x - c.cur.x) * .1;
				c.cur.y += (c.target.y - c.cur.y) * .1;
				if (Math.abs(c.target.x - c.cur.x) + Math.abs(c.target.y - c.cur.y) > .001) moving = true;
				var rest = !c.target.x && !c.target.y && Math.abs(c.cur.x) + Math.abs(c.cur.y) < .002;
				// курсор справа от карточки — правый край уходит вглубь; снизу — нижний
				c.item.style.transform = rest ? '' :
					'perspective(800px) rotateX(' + (-c.cur.y * MAX).toFixed(2) + 'deg) rotateY(' + (c.cur.x * MAX).toFixed(2) + 'deg)';
				c.link.style.setProperty('--glare-x', ((c.cur.x + 1) * 50).toFixed(1) + '%');
				c.link.style.setProperty('--glare-y', ((c.cur.y + 1) * 50).toFixed(1) + '%');
			});
			if (moving) raf = requestAnimationFrame(tick);
		}
		function go() { if (!raf) raf = requestAnimationFrame(tick); }

		media.addEventListener('pointermove', function (e) {
			if (!mq.matches || e.pointerType === 'touch') return;
			var m = media.getBoundingClientRect();
			// нормируем на половину размеров фото: курсор у противоположного края — полный наклон
			var nx = m.width / 2, ny = m.height / 2;
			cards.forEach(function (c) {
				var r = c.item.getBoundingClientRect();
				var dx = (e.clientX - (r.left + r.width / 2)) / nx;
				var dy = (e.clientY - (r.top + r.height / 2)) / ny;
				c.target.x = Math.max(-1, Math.min(1, dx));
				c.target.y = Math.max(-1, Math.min(1, dy));
			});
			go();
		});
		media.addEventListener('pointerleave', function () {
			cards.forEach(function (c) { c.target.x = 0; c.target.y = 0; });
			go();
		});
	});

	/* Калькулятор: ползунок площади синхронизирован с полем; заливка дорожки — через --fill */
	document.querySelectorAll('[data-home-area]').forEach(function (row) {
		var field = row.querySelector('input[type="number"]');
		var range = row.querySelector('input[type="range"]');
		if (!field || !range) return;
		function paint() {
			var min = +range.min, max = +range.max;
			row.style.setProperty('--fill', ((range.value - min) / (max - min) * 100).toFixed(1) + '%'); // на контейнере — для заливки и ручки
		}
		range.addEventListener('input', function () { field.value = range.value; paint(); });
		field.addEventListener('input', function () {
			var v = parseFloat(field.value);
			if (!isNaN(v)) { range.value = v; paint(); }
		});
		// после ручного ввода — в пределы 10–400 и целое число
		field.addEventListener('change', function () {
			var min = +field.min, max = +field.max, v = Math.round(parseFloat(field.value));
			if (isNaN(v)) v = +range.value;
			field.value = Math.min(max, Math.max(min, v));
			range.value = field.value;
			paint();
		});
		paint();
	});

	/* «Как выбирается подрядчик»: покраска стены курсором.
	   Две совпадающие картинки — до (img) и после (data-after). На canvas по маске мазков рисуется «после»:
	   где прошёл курсор-валик, стена становится покрашенной. Отпечаток валика генерируется кодом: плотная середина,
	   рваные «сухие» края с зазубринами и пропусками (как граница краски на фото). Валик всегда стоит поперёк
	   движения: ведём влево-вправо — он вертикальный, вверх-вниз — горизонтальный; угол сглаживается.
	   Без курсора (телефон, планшет) стена прокрашивается сама, когда блок появляется на экране.
	   Покраска остаётся; когда блок уходит с экрана, стена снова «грунтуется» для следующего раза. */
	document.querySelectorAll('[data-home-paint]').forEach(function (media) {
		var img = media.querySelector('img');
		var canvas = media.querySelector('canvas');
		if (!img || !canvas || !canvas.getContext) return;
		var ctx = canvas.getContext('2d');
		var mask = document.createElement('canvas');
		var mctx = mask.getContext('2d');
		var rollerLen = 0, dir = { x: 0, y: -1 }; // длина валика, сглаженное направление
		var after = new Image();
		var ready = false, dirty = false, raf = null, last = null, painted = false, inView = false;
		var W = 0, H = 0, dpr = 1, cover = null;
		var hover = window.matchMedia('(hover: hover) and (pointer: fine)');

		function objectPos() {
			var pos = getComputedStyle(img).objectPosition.split(' ');
			return { x: parseFloat(pos[0]) / 100 || .5, y: parseFloat(pos[1]) / 100 || .5 };
		}
		// object-fit: cover — те же координаты, что у img, чтобы «после» совпало пиксель в пиксель
		function computeCover() {
			var iw = after.naturalWidth, ih = after.naturalHeight, op = objectPos();
			var k = Math.max(W / iw, H / ih), dw = iw * k, dh = ih * k;
			cover = { x: (W - dw) * op.x, y: (H - dh) * op.y, w: dw, h: dh };
		}
		// 1D-шум (значения в узлах + сглаживание) — для плавной неровности края вдоль мазка
		function noise1d(n, seed) {
			var pts = [], i;
			for (i = 0; i <= n + 1; i++) pts.push(Math.abs(Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1);
			return function (t) {
				t = ((t % 1) + 1) % 1;
				var x = t * n, i0 = Math.floor(x), f = x - i0, s = f * f * (3 - 2 * f);
				return pts[i0] * (1 - s) + pts[i0 + 1] * s;
			};
		}
		// 2D-шум пятнами (ячейка ~cell px) — для «сухих» пропусков у края
		function blotches(w, h, cell, seed) {
			var cw = Math.ceil(w / cell) + 2, ch = Math.ceil(h / cell) + 2, g = [];
			for (var i = 0; i < cw * ch; i++) g.push(Math.abs(Math.sin((i + 1) * 91.17 + seed * 17.31) * 43758.5453) % 1);
			return function (x, y) {
				var gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
				fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
				var a = g[y0 * cw + x0], b = g[y0 * cw + x0 + 1], c = g[(y0 + 1) * cw + x0], d = g[(y0 + 1) * cw + x0 + 1];
				return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
			};
		}
		// край валика: полоса ширины E, плотная у середины мазка и «сухая» пятнами к наружному краю (x = E)
		function makeEdge(E, T, seed) {
			var c = document.createElement('canvas');
			c.width = E; c.height = T;
			var g = c.getContext('2d'), data = g.createImageData(E, T), d = data.data;
			var n = blotches(E, T, Math.max(3, E * .09), seed);
			for (var y = 0; y < T; y++) for (var x = 0; x < E; x++) {
				var out = x / (E - 1);                         // 0 — внутрь, 1 — наружу
				var keep = n(x, y) > .25 + .75 * out * out;    // чем дальше наружу, тем больше пропусков
				d[(y * E + x) * 4 + 3] = keep ? 255 : 0;
			}
			g.putImageData(data, 0, 0);
			return c;
		}
		var edges = [], edgeW = 0, coreT = 0, travel = 0, wobA = noise1d(24, 3), wobB = noise1d(24, 9);
		// середина отпечатка с «сухими» пропусками — чем меньше краски на валике, тем больше пропусков
		function makeCore(L, T, dry, seed) {
			var c = document.createElement('canvas');
			c.width = L; c.height = T;
			var g = c.getContext('2d'), data = g.createImageData(L, T), d = data.data;
			var n = blotches(L, T, Math.max(3, L * .05), seed);
			for (var y = 0; y < T; y++) for (var x = 0; x < L; x++) d[(y * L + x) * 4 + 3] = n(x, y) > dry ? 255 : 0;
			g.putImageData(data, 0, 0);
			return c;
		}
		var cores = [];
		function makeBrush() {
			rollerLen = Math.max(28, Math.round(H * .135)); // ширина мазка ≈ длина валика на фото (~13.5% высоты кадра)
			coreT = Math.max(6, Math.round(rollerLen * .2));
			edgeW = Math.max(6, Math.round(rollerLen * .14));
			edges = [];
			for (var i = 0; i < 6; i++) edges.push(makeEdge(edgeW, coreT, i + 1));
			// 4 уровня высыхания × 3 варианта шума
			cores = [0, .3, .5, .66].map(function (dry, lvl) {
				var set = [];
				for (var k = 0; k < 3; k++) set.push(makeCore(rollerLen, coreT, dry, 20 + lvl * 3 + k));
				return set;
			});
		}
		function resize() {
			var r = img.getBoundingClientRect();
			if (!r.width) return;
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			W = Math.round(r.width * dpr); H = Math.round(r.height * dpr);
			canvas.width = mask.width = W; canvas.height = mask.height = H;
			canvas.style.width = r.width + 'px'; canvas.style.height = r.height + 'px';
			if (ready) { computeCover(); makeBrush(); }
			painted = false; dirty = true; schedule();
		}
		function render() {
			raf = null;
			if (!ready || !dirty) return;
			dirty = false;
			ctx.globalCompositeOperation = 'source-over';
			ctx.clearRect(0, 0, W, H);
			ctx.drawImage(mask, 0, 0);
			ctx.globalCompositeOperation = 'source-in';
			ctx.drawImage(after, cover.x, cover.y, cover.w, cover.h);
		}
		function schedule() { if (!raf) raf = requestAnimationFrame(render); }

		// отпечаток: сплошная середина + два «сухих» края; положение краёв плавно гуляет вдоль мазка (как у настоящего валика)
		function stamp(x, y) {
			var ang = Math.atan2(dir.y, dir.x) + Math.PI / 2;  // валик поперёк движения
			var half = rollerLen / 2, k = travel / (rollerLen * 6);
			var oa = (wobA(k) - .5) * edgeW * 1.2, ob = (wobB(k) - .5) * edgeW * 1.2;
			var ea = edges[(Math.random() * edges.length) | 0], eb = edges[(Math.random() * edges.length) | 0];
			mctx.save();
			mctx.translate(x, y);
			mctx.rotate(ang);
			// запас краски: плотность и «сухость» отпечатка
			var lvl = load > .7 ? 0 : load > .45 ? 1 : load > .25 ? 2 : 3;
			mctx.globalAlpha = .45 + .55 * load;
			var innerA = -half + edgeW + oa, innerB = half - edgeW + ob;
			if (lvl === 0) { mctx.fillStyle = '#000'; mctx.fillRect(innerA, -coreT / 2, innerB - innerA, coreT); }
			else { var cs = cores[lvl]; mctx.drawImage(cs[(Math.random() * cs.length) | 0], innerA, -coreT / 2, innerB - innerA, coreT); }
			mctx.drawImage(eb, innerB, -coreT / 2);           // край B — наружу по +x
			mctx.scale(-1, 1);
			mctx.drawImage(ea, -innerA, -coreT / 2);          // край A — зеркально, наружу по −x
			mctx.restore();
		}
		// краска на валике: 1 — полный, к концу мазка заканчивается; пауза или отрыв курсора — «набрать» снова
		var load = 1, lastMove = 0, PAINT_LENGTH = 9; // запаса хватает примерно на 9 длин валика
		var axisA = -Math.PI, ROTATE_TAU = .12; // ось движения как удвоенный угол (старт — вертикальное движение); постоянная времени поворота, с
		function strokeTo(x, y) {
			var now = performance.now();
			if (now - lastMove > 600) last = null;        // пауза — новый мазок с полным валиком
			lastMove = now;
			if (!last) { last = { x: x, y: y, t: now }; load = 1; return; }
			var dx = x - last.x, dy = y - last.y, dist = Math.sqrt(dx * dx + dy * dy);
			if (dist < 1) return;
			// Поворот валика сглаживается по времени (~0.35 с до цели), а не по числу событий мыши.
			// Сглаживаем ось движения, а не направление: смена «влево ↔ вправо» не крутит валик на 180°.
			// Ось храним как удвоенный угол 2φ — так противоположные направления совпадают.
			// Поворачиваем по кратчайшей дуге угла (а не смешиванием векторов, которое при развороте на 90° давало рывок).
			var dt = Math.min(now - (last.t || now), 34) / 1000;
			var target = 2 * Math.atan2(dy, dx), k = 1 - Math.exp(-dt / ROTATE_TAU);
			var delta = Math.atan2(Math.sin(target - axisA), Math.cos(target - axisA)); // в (−π, π]
			axisA += delta * k;
			var mov = axisA / 2;
			dir.x = Math.cos(mov); dir.y = Math.sin(mov);
			var step = Math.max(2, coreT * .3), n = Math.ceil(dist / step);
			for (var i = 1; i <= n; i++) {
				travel += dist / n;
				load = Math.max(.08, load - dist / n / (rollerLen * PAINT_LENGTH));
				stamp(last.x + dx * i / n, last.y + dy * i / n);
			}
			last = { x: x, y: y, t: now };
			dirty = true; schedule();
			if (!painted) { painted = true; media.classList.add('is-painted'); }
		}
		function reset() {
			mctx.clearRect(0, 0, W, H);
			painted = false; last = null; dirty = true; schedule();
			media.classList.remove('is-painted');
		}

		// курсор — валик: картинка повёрнута поперёк движения, барабан — в точке курсора
		var roller = media.querySelector('.home-contractor__roller');
		var DRUM = { len: 140 / 164, cx: .5, cy: 25 / 212 }; // доля длины барабана от ширины картинки и центр барабана
		var visAng = 0, visT = 0; // угол картинки валика — плавно следует за осью, без перескоков ручки
		function placeRoller(cx, cy) {
			if (!roller) return;
			var w = rollerLen / dpr / DRUM.len;
			// у оси валика два равноправных угла (ang и ang ± π — ручка с одной или другой стороны).
			// Берём тот, что ближе к текущему положению картинки: ручка не перескакивает на другую сторону
			// при смене «влево ↔ вправо». Если ручка ушла вверх (перевёрнута) — плавно доворачиваем её вниз.
			var ang = Math.atan2(dir.y, dir.x) + Math.PI / 2;
			var wrap = function (a) { return Math.atan2(Math.sin(a), Math.cos(a)); };
			var a1 = ang, a2 = ang + Math.PI;
			var target = Math.abs(wrap(a1 - visAng)) <= Math.abs(wrap(a2 - visAng)) ? a1 : a2;
			if (Math.cos(target) < -.35) target += Math.PI;           // ручка вверх — разворачиваем вниз
			var now = performance.now(), dt = Math.min(now - (visT || now), 34) / 1000;
			visT = now;
			visAng += wrap(target - visAng) * (1 - Math.exp(-dt / .14));
			roller.style.width = w + 'px';
			roller.style.transform = 'translate(' + (cx - w * DRUM.cx) + 'px,' + (cy - w * 212 / 164 * DRUM.cy) + 'px) rotate(' + visAng + 'rad)';
		}
		media.addEventListener('pointermove', function (e) {
			if (!ready || e.pointerType === 'touch') return;
			var r = img.getBoundingClientRect();
			var cx = e.clientX - r.left, cy = e.clientY - r.top;
			strokeTo(cx * dpr, cy * dpr);
			placeRoller(cx, cy);
			media.classList.add('is-rolling');
		});
		media.addEventListener('pointerleave', function () { last = null; media.classList.remove('is-rolling'); });

		// без курсора — стена прокрашивается сама: вертикальные проходы валика слева направо
		var autoRaf = null;
		function autoPaint() {
			if (reduceMotion || !ready || painted) return;
			var x0 = W * .04, x1 = W * .76, top = H * .05, bot = H * .84;
			// строго вертикальные проходы (валик горизонтальный) с перекрытием ~30% длины валика; между проходами валик отрывается
			var passes = Math.ceil((x1 - x0) / (rollerLen * .7)) + 1, dur = Math.min(3600, 320 * passes), t0 = null, cur = -1;
			function frame(t) {
				if (!t0) t0 = t;
				var p = Math.min(1, (t - t0) / dur), total = p * passes;
				var i = Math.floor(Math.min(total, passes - .0001)), f = total - i;
				if (i !== cur) { cur = i; last = null; }
				var x = x0 + (x1 - x0) * i / (passes - 1);
				var y = (i % 2 === 0) ? bot - (bot - top) * f : top + (bot - top) * f;
				strokeTo(x, y);
				if (p < 1) autoRaf = requestAnimationFrame(frame); else { autoRaf = null; last = null; }
			}
			last = null; dir.x = 0; dir.y = -1; axisA = -Math.PI;
			autoRaf = requestAnimationFrame(frame);
		}

		function start() {
			if (ready || after.src) return;
			after.onload = function () {
				ready = true; resize();
				if (!hover.matches && inView) autoPaint();
			};
			after.src = media.getAttribute('data-after');
		}

		if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (entries) {
				entries.forEach(function (e) {
					inView = e.isIntersecting;
					if (inView) { start(); if (ready && !hover.matches) autoPaint(); }
					else if (ready && painted) { if (autoRaf) cancelAnimationFrame(autoRaf); autoRaf = null; reset(); }
				});
			}, { threshold: .35 }).observe(media);
		} else start();
		window.addEventListener('resize', function () { if (ready) resize(); });
		if (img.complete) resize(); else img.addEventListener('load', resize);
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

	/* Точечная сетка (финальный CTA): подсветка следует за курсором */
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
		var dots = section.querySelector('.home-dots') || section;
		section.addEventListener('pointermove', function (e) {
			var r = dots.getBoundingClientRect(); // координаты — относительно сетки (она может лежать в карточке)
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

	/* Видео с заставкой (v2): пока не нажали play — беззвучная петля; по клику — полное видео со звуком и управлением.
	   Возврат к петле: когда видео досмотрели до конца или оно стоит на паузе 10 с без действий пользователя. */
	document.querySelectorAll('[data-home-video]').forEach(function (btn) {
		var teaser = btn.querySelector('video');
		var IDLE_MS = 10000;
		// беззвучная петля не нужна тем, кто просит меньше движения
		if (teaser && reduceMotion) { teaser.removeAttribute('autoplay'); teaser.pause(); }

		btn.addEventListener('click', function () {
			if (teaser) teaser.pause(); // петля не крутится в фоне, пока смотрят полное видео
			var box = document.createElement('div');
			box.className = btn.className + ' is-playing';
			var full = document.createElement('video');
			full.className = 'home-video__img';
			full.src = btn.getAttribute('data-home-video');
			if (teaser && teaser.poster) full.poster = teaser.poster;
			full.controls = true;
			full.playsInline = true;
			full.autoplay = true;
			full.setAttribute('aria-label', btn.getAttribute('aria-label').replace('Смотреть видео: ', ''));
			box.appendChild(full);
			btn.replaceWith(box);
			var p = full.play();
			if (p && p.catch) p.catch(function () {}); // браузер может не дать стартовать со звуком — останутся кнопки управления
			full.focus();

			var idle = null;
			function stopIdle() { clearTimeout(idle); idle = null; }
			// пауза — ждём 10 с; любое действие с видео (перемотка, громкость, клик, клавиши) начинает отсчёт заново
			function armIdle() { stopIdle(); if (full.paused && !full.ended) idle = setTimeout(restore, IDLE_MS); }

			function restore() {
				stopIdle();
				full.pause();
				full.removeAttribute('src'); // освобождаем полное видео — браузер перестаёт его докачивать
				full.load();
				box.replaceWith(btn);
				btn.classList.add('is-returning'); // мягкое проявление заставки
				setTimeout(function () { btn.classList.remove('is-returning'); }, 700);
				if (teaser && !reduceMotion) {
					teaser.currentTime = 0;
					var tp = teaser.play();
					if (tp && tp.catch) tp.catch(function () {});
				}
			}

			full.addEventListener('ended', restore);
			full.addEventListener('pause', armIdle);
			full.addEventListener('play', stopIdle);
			['seeked', 'volumechange', 'ratechange'].forEach(function (ev) { full.addEventListener(ev, armIdle); });
			['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(function (ev) {
				box.addEventListener(ev, armIdle, { passive: true });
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
