// Grey land layer for the /sdm/ page, from GEE (no labels, no key).
// Source: USDOS/LSIB_SIMPLE/2017 (country land boundaries). Clipped to the extent of the historical land-cover zones.
// Export = one GeoJSON of country land polygons (geometry only). The page draws them light grey on a grey sea.
// Note: LSIB_SIMPLE is generalised, so very small islands and fine coastline detail can be missing.

var W = 68.16, S = -10.93, E = 141.01, N = 35.98;
var region = ee.Geometry.Rectangle([W, S, E, N], 'EPSG:4326', false);

var land = ee.FeatureCollection('USDOS/LSIB_SIMPLE/2017')
  .filterBounds(region)
  .map(function(f){
    return ee.Feature(f.geometry().intersection(region, 100).simplify(3000), {});   // geometry only; simplify to ~3 km
  });

Map.setCenter(105, 12, 4);
Map.addLayer(land.style({color: '888888', fillColor: 'd9dbd9', width: 0.5}), {}, 'Land');
Map.addLayer(ee.Image().byte().paint(ee.FeatureCollection(region), 1, 2), {palette: 'ff0000'}, 'Export extent');
print('Countries in extent', land.size());

Export.table.toDrive({
  collection: land,
  description: 'sdm_grey_land',
  folder: 'javan_rhino_gee',
  fileNamePrefix: 'sdm_grey_land',
  fileFormat: 'GeoJSON'
});
print('Open the Tasks tab, click Run on sdm_grey_land, then download the GeoJSON from Drive.');
