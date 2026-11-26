/*
 * ZETTA HOME — карта Центра (v2).
 * OpenStreetMap: MapLibre GL + бесплатные векторные тайлы OpenFreeMap (стиль Positron).
 * Без ключей и рекламы. Библиотека грузится лениво, когда карта подходит к экрану.
 */
(function () {
	'use strict';

	var MAPLIBRE_VER = '4.7.1';
	var MAPLIBRE_JS = 'https://unpkg.com/maplibre-gl@' + MAPLIBRE_VER + '/dist/maplibre-gl.js';
	var MAPLIBRE_CSS = 'https://unpkg.com/maplibre-gl@' + MAPLIBRE_VER + '/dist/maplibre-gl.css';
	var STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

	var nodes = document.querySelectorAll('[data-home-map]');
	if (!nodes.length) return;

	var loading = null;
	function loadLib() {
		if (window.maplibregl) return Promise.resolve();
		if (loading) return loading;
		loading = new Promise(function (resolve, reject) {
			var css = document.createElement('link');
			css.rel = 'stylesheet';
			css.href = MAPLIBRE_CSS;
			document.head.appendChild(css);
			var js = document.createElement('script');
			js.src = MAPLIBRE_JS;
			js.onload = resolve;
			js.onerror = reject;
			document.head.appendChild(js);
		});
		return loading;
	}

	// Подписи на русском: name:ru → name
	function russifyLabels(map) {
		var layers = map.getStyle().layers || [];
		layers.forEach(function (layer) {
			if (layer.type !== 'symbol' || !layer.layout || !layer.layout['text-field']) return;
			map.setLayoutProperty(layer.id, 'text-field', ['coalesce', ['get', 'name:ru'], ['get', 'name']]);
		});
	}

	/*
	 * Палитры карты. Тема задаётся атрибутом data-theme="light|dark" на .home-place__map.
	 * Перекрашиваем слои Positron по типу и id.
	 */
	var PALETTES = {
		// Светлая — нейтрали проекта: background/page/default #f2f3f5, surface/neutral, border/neutral/weak,
		// text&icon/neutral/medium и strong (составные цвета = токен поверх #f2f3f5).
		light: {
			land: '#e8eaee',
			landuse: '#e3e6eb',
			park: '#dde1e8',
			water: '#c9cfd9',
			building: '#d9dde4',
			buildingOutline: '#ccd2dc',
			road: '#f7f8fa',
			roadMajor: '#ffffff',
			roadCasing: '#d3d8e1',
			rail: '#c5cbd6',
			boundary: '#a6adba',
			label: 'rgba(2, 18, 45, .6)',
			labelMajor: 'rgba(22, 24, 28, .85)',
			halo: '#e8eaee'
		},
		// Тёмная — на нейтралях проекта: #16181c (surface/secondary) и #f2f3f5 (strong-invert)
		dark: {
			land: '#16181c',
			landuse: '#1a1c21',
			park: '#1c1f24',
			water: '#262a31',
			building: '#202328',
			buildingOutline: '#2a2d33',
			road: '#2c2f35',
			roadMajor: '#3a3d44',
			roadCasing: '#121417',
			rail: '#30333a',
			boundary: '#3d4048',
			label: 'rgba(242, 243, 245, .55)',
			labelMajor: 'rgba(242, 243, 245, .85)',
			halo: '#16181c'
		}
	};
	var PALETTE = PALETTES.light;
	function setPaint(map, id, prop, value) {
		try { map.setPaintProperty(id, prop, value); } catch (e) { /* свойство не у этого слоя */ }
	}
	function recolor(map) {
		var layers = map.getStyle().layers || [];
		layers.forEach(function (l) {
			var id = l.id.toLowerCase();
			var src = (l['source-layer'] || '').toLowerCase();
			if (l.type === 'background') {
				setPaint(map, l.id, 'background-color', PALETTE.land);
			} else if (l.type === 'fill') {
				if (src === 'water' || /water|ocean|lake|river/.test(id)) setPaint(map, l.id, 'fill-color', PALETTE.water);
				else if (src === 'building' || /building/.test(id)) {
					setPaint(map, l.id, 'fill-color', PALETTE.building);
					setPaint(map, l.id, 'fill-outline-color', PALETTE.buildingOutline);
				} else if (/park|wood|grass|forest|landcover|cemetery|pitch/.test(id) || src === 'park' || src === 'landcover') setPaint(map, l.id, 'fill-color', PALETTE.park);
				else setPaint(map, l.id, 'fill-color', PALETTE.landuse);
			} else if (l.type === 'line') {
				if (src === 'waterway' || /water|river/.test(id)) setPaint(map, l.id, 'line-color', PALETTE.water);
				else if (/rail|transit/.test(id)) setPaint(map, l.id, 'line-color', PALETTE.rail);
				else if (/boundary|admin/.test(id)) setPaint(map, l.id, 'line-color', PALETTE.boundary);
				else if (/casing|outline/.test(id)) setPaint(map, l.id, 'line-color', PALETTE.roadCasing);
				else if (/motorway|trunk|primary|major/.test(id)) setPaint(map, l.id, 'line-color', PALETTE.roadMajor);
				else if (src === 'transportation' || /road|highway|street|path|bridge|tunnel/.test(id)) setPaint(map, l.id, 'line-color', PALETTE.road);
			} else if (l.type === 'symbol') {
				if (/housenumber/.test(id)) { map.setLayoutProperty(l.id, 'visibility', 'none'); return; }
				var major = /place|city|town|suburb|motorway|trunk|primary/.test(id);
				setPaint(map, l.id, 'text-color', major ? PALETTE.labelMajor : PALETTE.label);
				setPaint(map, l.id, 'text-halo-color', PALETTE.halo);
			}
		});
	}

	function init(el) {
		var lat = parseFloat(el.dataset.lat);
		var lng = parseFloat(el.dataset.lng);
		var zoom = parseFloat(el.dataset.zoom) || 15;
		var wrap = el.closest('.home-place__map');
		var theme = (wrap && wrap.dataset.theme) || 'light';
		PALETTE = PALETTES[theme] || PALETTES.light;

		var map = new maplibregl.Map({
			container: el,
			style: STYLE_URL,
			center: [lng, lat],
			zoom: zoom,
			minZoom: 10,
			maxZoom: 18,
			dragRotate: false,
			pitchWithRotate: false,
			touchPitch: false,
			cooperativeGestures: true, // колесо листает страницу, масштаб — с Ctrl/⌘; на телефоне — двумя пальцами
			attributionControl: false,
			locale: {
				'CooperativeGesturesHandler.WindowsHelpText': 'Чтобы изменить масштаб, прокручивайте с зажатым Ctrl',
				'CooperativeGesturesHandler.MacHelpText': 'Чтобы изменить масштаб, прокручивайте с зажатым ⌘',
				'CooperativeGesturesHandler.MobileHelpText': 'Двигайте карту двумя пальцами',
				'NavigationControl.ZoomIn': 'Приблизить',
				'NavigationControl.ZoomOut': 'Отдалить'
			}
		});
		map.touchZoomRotate.disableRotation();
		map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
		map.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-right');

		// Метка: плашка с логотипом над акцентной точкой; нижний край метки — центр точки
		var marker = document.createElement('div');
		marker.className = 'home-map-marker';
		marker.setAttribute('aria-hidden', 'true');
		if (el.dataset.logo) {
			var badge = document.createElement('span');
			badge.className = 'home-map-marker__badge';
			var logo = document.createElement('img');
			logo.src = el.dataset.logo;
			logo.alt = '';
			logo.width = 120;
			logo.height = 20;
			badge.appendChild(logo);
			marker.appendChild(badge);
		}
		var pin = document.createElement('span');
		pin.className = 'home-map-pin';
		marker.appendChild(pin);
		new maplibregl.Marker({ element: marker, anchor: 'bottom', offset: [0, 11] }).setLngLat([lng, lat]).addTo(map);

		map.on('load', function () {
			russifyLabels(map);
			recolor(map);
			el.classList.add('is-ready');
		});
	}

	function start(el) {
		loadLib().then(function () { init(el); }).catch(function () {
			el.classList.add('is-failed'); // остаётся фон-заглушка и карточка с маршрутом
		});
	}

	if ('IntersectionObserver' in window) {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (!entry.isIntersecting) return;
				io.unobserve(entry.target);
				start(entry.target);
			});
		}, { rootMargin: '400px 0px' });
		nodes.forEach(function (el) { io.observe(el); });
	} else {
		nodes.forEach(start);
	}
})();
