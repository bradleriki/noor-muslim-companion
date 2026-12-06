import React, { useEffect, useMemo, useState } from 'react';
import { geoAzimuthalEquidistant, geoPath, geoInterpolate, geoDistance, geoGraticule10, geoCircle } from 'd3-geo';
import { feature, mesh } from 'topojson-client';

/* =============================================================
   QIBLA MAP
   An offline world map (Natural Earth 1:110m, bundled) showing your
   location, Makkah and the great-circle route between them.

   The projection is azimuthal equidistant, centred on the route's midpoint,
   so the shortest path to the Kaaba draws as a straight line. This is the
   direction the Qibla compass points.
   ============================================================= */

const W = 600;
const H = 320;
const PAD = 44;
const EARTH_KM = 6371;
const MIN_RADIUS_DEG = 3;   // don't zoom in further than ~330 km around the route

let worldPromise = null;
function loadWorld() {
  if (!worldPromise) {
    worldPromise = import('world-atlas/countries-110m.json').then(m => {
      const topo = m.default || m;
      return {
        land: feature(topo, topo.objects.countries),
        borders: mesh(topo, topo.objects.countries, (a, b) => a !== b)
      };
    });
    worldPromise.catch(() => { worldPromise = null; });
  }
  return worldPromise;
}

export default function QiblaMap({ lat, lon, kaabaLat, kaabaLon, bearing }) {
  const [world, setWorld] = useState(null);
  useEffect(() => {
    let alive = true;
    loadWorld().then(w => { if (alive) setWorld(w); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const geo = useMemo(() => {
    const you = [lon, lat];
    const kaaba = [kaabaLon, kaabaLat];
    const km = geoDistance(you, kaaba) * EARTH_KM;
    const mid = geoInterpolate(you, kaaba)(0.5);
    const route = { type: 'LineString', coordinates: [you, kaaba] };

    const projection = geoAzimuthalEquidistant().rotate([-mid[0], -mid[1]]);
    const extent = [[PAD, PAD], [W - PAD, H - PAD]];
    projection.fitExtent(extent, route);
    // Very close to Makkah: show the surrounding region rather than a few streets.
    const minView = geoCircle().center(mid).radius(MIN_RADIUS_DEG)();
    const zoomed = projection.scale();
    projection.fitExtent(extent, minView);
    if (zoomed < projection.scale()) projection.fitExtent(extent, route);

    const path = geoPath(projection);
    return {
      km,
      path,
      route: path(route),
      graticule: path(geoGraticule10()),
      sphere: path({ type: 'Sphere' }),
      you: projection(you),
      kaaba: projection(kaaba)
    };
  }, [lat, lon, kaabaLat, kaabaLon]);

  const land = useMemo(() => (world ? geo.path(world.land) : null), [world, geo]);
  const borders = useMemo(() => (world ? geo.path(world.borders) : null), [world, geo]);

  const atKaaba = geo.km < 1;
  const [yx, yy] = geo.you;
  const [kx, ky] = geo.kaaba;
  // Put each label on the far side of its marker from the other marker:
  // above/below normally, beside when the two markers are close together.
  const close = Math.hypot(kx - yx, ky - yy) < 70;
  const label = (from, to) => (close
    ? { x: from[0] + (from[0] >= to[0] ? 22 : -22), y: from[1] + 5, textAnchor: from[0] >= to[0] ? 'start' : 'end' }
    : { x: from[0], y: from[1] + (from[1] > to[1] ? 24 : -16), textAnchor: 'middle' });

  return (
    <div className="qibla-map-card">
      <svg className="qibla-map" viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`Map showing the route from your location to Makkah, ${Math.round(geo.km)} kilometres away`}>
        <defs>
          <clipPath id="qibla-map-clip"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#qibla-map-clip)">
          <rect width={W} height={H} className="qm-sea" />
          <path d={geo.sphere} className="qm-sphere" />
          <path d={geo.graticule} className="qm-graticule" />
          {land && <path d={land} className="qm-land" />}
          {borders && <path d={borders} className="qm-borders" />}

          {!atKaaba && (
            <>
              <path d={geo.route} className="qm-route-shadow" />
              <path d={geo.route} className="qm-route" />
            </>
          )}

          {/* Makkah: the Kaaba */}
          <g transform={`translate(${kx} ${ky})`}>
            <circle r="17" className="qm-kaaba-halo" />
            <rect x="-9" y="-9" width="18" height="18" rx="1.5" className="qm-kaaba" />
            <rect x="-9" y="-4.5" width="18" height="3" className="qm-kaaba-band" />
          </g>
          <text {...label(geo.kaaba, geo.you)} className="qm-label">Makkah</text>

          {/* You */}
          {!atKaaba && (
            <>
              <g transform={`translate(${yx} ${yy})`}>
                <circle r="16" className="qm-you-pulse" />
                <circle r="7.5" className="qm-you" />
              </g>
              <text {...label(geo.you, geo.kaaba)} className="qm-label">You</text>
            </>
          )}
        </g>
      </svg>

      <div className="qibla-map-stats">
        <div>
          <div className="qm-stat">{atKaaba ? '0' : Math.round(geo.km).toLocaleString()} <small>km</small></div>
          <div className="qm-stat-label">Distance to Makkah</div>
        </div>
        <div>
          <div className="qm-stat">{Math.round(bearing)}<small>°</small></div>
          <div className="qm-stat-label">Qibla from true north</div>
        </div>
      </div>
      <div className="qm-note">
        The dashed line is the shortest route over the globe, which is the direction you face.
      </div>
    </div>
  );
}
