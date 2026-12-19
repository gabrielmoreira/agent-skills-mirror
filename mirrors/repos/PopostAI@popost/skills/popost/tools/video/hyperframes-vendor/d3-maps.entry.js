// The parts of d3 and topojson the registry's maps use, as one classic script: window.d3 and window.topojson.
import { geoPath, geoAlbersUsa, geoNaturalEarth1, geoMercator, geoGraticule10, geoInterpolate, geoCentroid, geoBounds, geoConicConformal, geoIdentity, geoEqualEarth } from 'd3-geo';
import { select, selectAll, create } from 'd3-selection';
import { feature, mesh, merge, neighbors } from 'topojson-client';
// A square-root scale of one domain and one range (d3.scaleSqrt as the maps call it: domain, range, then a value).
const scaleSqrt = () => {
  let d = [0, 1], r = [0, 1];
  const s = (x) => r[0] + ((r[1] - r[0]) * (Math.sqrt(x) - Math.sqrt(d[0]))) / (Math.sqrt(d[1]) - Math.sqrt(d[0]));
  s.domain = (v) => (v ? ((d = v), s) : d);
  s.range = (v) => (v ? ((r = v), s) : r);
  return s;
};
window.d3 = { geoPath, geoAlbersUsa, geoNaturalEarth1, geoMercator, geoGraticule10, geoInterpolate, geoCentroid, geoBounds, geoConicConformal, geoIdentity, geoEqualEarth, select, selectAll, create, scaleSqrt };
window.topojson = { feature, mesh, merge, neighbors };
