import 'maplibre-gl/dist/maplibre-gl.css';
import rtlPluginUrl from '../../node_modules/@mapbox/mapbox-gl-rtl-text/dist/mapbox-gl-rtl-text.js?url';

const PROJECT_CENTER = [42.538917, 18.2322205];
const LIBERTY_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const DIRECTIONS_URL = 'https://maps.app.goo.gl/9ahdZTE9Ap43PWke9';
const NEARBY_PLACES = [
  { id: 'tharwat', name: 'ممشى مخطط ثروات', time: '1 دقيقة', center: [42.5432, 18.2342] },
  { id: 'muhtadeen', name: 'مسجد المهتدين', time: '1 دقيقة', center: [42.5411, 18.2296] },
  { id: 'lara', name: 'لارا بوتيك', time: '2 دقيقة', center: [42.5368, 18.231] },
  { id: 'bishri', name: 'جامع محمد البشري', time: '5 دقائق', center: [42.5312, 18.237] },
  { id: 'mansak', name: 'حي المنسك', time: '5 دقائق', center: [42.546, 18.2275] },
  {
    id: 'hospital',
    name: 'مستشفى عسير المركزي',
    time: '15 دقيقة',
    center: [42.52433, 18.19952],
  },
];

function setupNearbyPlaces(map, maplibregl) {
  const markers = new Map();
  const buttons = document.querySelectorAll('[data-map-place]');

  const activate = (place) => {
    markers.forEach((marker, id) => marker.classList.toggle('is-active', id === place.id));
    buttons.forEach((button) =>
      button.classList.toggle('is-active', button.dataset.mapPlace === place.id)
    );
    map.easeTo({
      center: place.center,
      zoom: place.id === 'hospital' ? 14.4 : 16.1,
      duration: 1100,
    });
  };

  NEARBY_PLACES.forEach((place) => {
    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = 'nearby-marker';
    marker.setAttribute('aria-label', `${place.name}، ${place.time}`);

    const dot = document.createElement('i');
    dot.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'nearby-marker__label';
    const name = document.createElement('strong');
    name.textContent = place.name;
    const time = document.createElement('small');
    time.textContent = place.time;
    label.append(name, time);
    marker.append(dot, label);
    marker.addEventListener('click', () => activate(place));
    markers.set(place.id, marker);

    new maplibregl.Marker({ element: marker, anchor: 'bottom' }).setLngLat(place.center).addTo(map);
  });

  buttons.forEach((button) => {
    const place = NEARBY_PLACES.find((item) => item.id === button.dataset.mapPlace);
    if (place) button.addEventListener('click', () => activate(place));
  });
}

function darkenLiberty(style) {
  style.layers = style.layers.map((layer) => {
    const id = layer.id.toLowerCase();
    const paint = { ...(layer.paint || {}) };
    if (layer.type === 'background') paint['background-color'] = '#06101c';
    if (layer.type === 'fill') {
      paint['fill-color'] = id.includes('water')
        ? '#102f4a'
        : id.includes('park') || id.includes('wood') || id.includes('landcover')
          ? '#0b241f'
          : id.includes('building')
            ? '#172a3d'
            : '#0b1825';
      if ('fill-outline-color' in paint) paint['fill-outline-color'] = '#263d54';
    }
    if (layer.type === 'fill-extrusion') paint['fill-extrusion-color'] = '#172a3d';
    if (layer.type === 'line') {
      paint['line-color'] = id.includes('water')
        ? '#28577f'
        : id.includes('road') || id.includes('motorway') || id.includes('street')
          ? '#4b6076'
          : '#293d52';
    }
    if (layer.type === 'symbol') {
      if ('text-color' in paint) {
        paint['text-color'] = id.includes('water') ? '#83bff0' : '#d4deea';
      }
      if ('text-halo-color' in paint) paint['text-halo-color'] = '#06101c';
      if ('text-halo-width' in paint)
        paint['text-halo-width'] = Math.max(1, Number(paint['text-halo-width']) || 1);
    }
    if (layer.type === 'raster') {
      paint['raster-brightness-max'] = 0.42;
      paint['raster-saturation'] = -0.72;
    }
    return { ...layer, paint };
  });
  return style;
}

async function getLibertyStyle() {
  const response = await fetch(LIBERTY_STYLE, { mode: 'cors' });
  if (!response.ok) throw new Error(`OpenFreeMap style request failed: ${response.status}`);
  return darkenLiberty(await response.json());
}

export function setupProjectMap() {
  const shell = document.querySelector('[data-map-shell]');
  const container = document.querySelector('#project-map');
  const loading = document.querySelector('[data-map-loading]');
  const fallback = document.querySelector('[data-map-fallback]');
  if (!shell || !container) return;

  let initialized = false;
  let waitingForSlide = false;
  let map = null;
  let mapLibraryPromise = null;
  let mapStylePromise = null;
  const loadMapLibrary = () => {
    mapLibraryPromise ||= import('maplibre-gl');
    return mapLibraryPromise;
  };
  const loadMapStyle = () => {
    mapStylePromise ||= getLibertyStyle();
    return mapStylePromise;
  };
  const fail = () => {
    if (loading) loading.hidden = true;
    if (fallback) fallback.hidden = false;
    container.setAttribute('aria-hidden', 'true');
  };

  const initialize = async () => {
    if (initialized) return;
    initialized = true;

    let loaded = false;
    const timeout = window.setTimeout(() => {
      if (!loaded) fail();
    }, 10000);

    try {
      const [{ default: maplibregl }, style] = await Promise.all([
        loadMapLibrary(),
        loadMapStyle(),
      ]);
      if (maplibregl.getRTLTextPluginStatus() === 'unavailable') {
        await maplibregl.setRTLTextPlugin(rtlPluginUrl, false);
      }
      container.dataset.rtlText = maplibregl.getRTLTextPluginStatus();
      map = new maplibregl.Map({
        container,
        style,
        center: PROJECT_CENTER,
        zoom: 14.8,
        pitch: 34,
        bearing: -11,
        cooperativeGestures: true,
        reduceMotion: false,
        attributionControl: true,
        locale: {
          'NavigationControl.ZoomIn': 'تكبير',
          'NavigationControl.ZoomOut': 'تصغير',
          'NavigationControl.ResetBearing': 'إعادة اتجاه الشمال',
          'CooperativeGesturesHandler.WindowsHelpText': 'استخدم Ctrl مع التمرير لتكبير الخريطة',
          'CooperativeGesturesHandler.MacHelpText': 'استخدم ⌘ مع التمرير لتكبير الخريطة',
          'CooperativeGesturesHandler.MobileHelpText': 'استخدم إصبعين لتحريك الخريطة',
        },
      });

      map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-left');

      map.on('styleimagemissing', (e) => {
        const id = e.id;
        if (!map.hasImage(id)) {
          const empty = new Uint8Array(4).fill(0);
          map.addImage(id, { width: 1, height: 1, data: empty });
        }
      });
      const marker = document.createElement('a');
      marker.className = 'sapphire-marker';
      marker.href = DIRECTIONS_URL;
      marker.target = '_blank';
      marker.rel = 'noreferrer';
      marker.setAttribute('aria-label', 'موقع مشروع سافاير');
      new maplibregl.Marker({ element: marker, anchor: 'bottom' })
        .setLngLat(PROJECT_CENTER)
        .addTo(map);
      setupNearbyPlaces(map, maplibregl);

      map.once('style.load', () => {
        loaded = true;
        window.clearTimeout(timeout);
        if (loading) loading.hidden = true;
        if (fallback) fallback.hidden = true;
        container.removeAttribute('aria-hidden');
        map.resize();
        map.easeTo({ center: PROJECT_CENTER, zoom: 15.35, pitch: 38, duration: 1500 });
      });
      let startupErrors = 0;
      map.on('error', () => {
        if (!loaded && ++startupErrors >= 3) {
          window.clearTimeout(timeout);
          fail();
        }
      });
    } catch {
      window.clearTimeout(timeout);
      fail();
    }
  };

  const initializeWhenSettled = () => {
    if (!document.documentElement.classList.contains('is-slide-transitioning')) {
      initialize();
      return;
    }
    if (waitingForSlide) return;
    waitingForSlide = true;
    document.addEventListener(
      'cinematic-slide-settled',
      () => {
        waitingForSlide = false;
        window.setTimeout(initialize, 220);
      },
      { once: true }
    );
  };

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        initializeWhenSettled();
        observer.disconnect();
      }
    },
    { rootMargin: '0px' }
  );
  observer.observe(shell);

  const resizeObserver = new ResizeObserver(() => map?.resize());
  resizeObserver.observe(shell);
}
