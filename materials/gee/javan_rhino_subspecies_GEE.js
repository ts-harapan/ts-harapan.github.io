// Javan rhino habitat suitability by subspecies: variable-swap test, no tuning.
// MaxEnt settings are fixed (same as the original script); only the predictors change.
// Correlated predictors are grouped into slots, and one variable from each slot is swapped in turn:
//   temperature: bio04 or bio02    rainfall: bio12, bio13, bio14 or bio19
//   terrain: hand (elevation is not used: it rewarded high volcano parks)   water: dist_river, dist_water or water
//   bio15 (rainfall seasonality) is in every set.  2 x 4 x 1 x 3 = 24 predictor sets per subspecies.
// Each set gets N_SWAP spatial-block CV replicates; the set with the highest mean AUC is used for the final map.
// Console shows every set's AUC, plus the mean AUC of each variable across all sets (which swap matters most).
// The model uses only long-term climate, terrain (HAND) and hydrology (no land cover, elevation or human-pressure layers).
// The Java park screening is separate from the model: it adds forest today, room to grow around each park and human pressure.
// Today's forest cover (Hansen) is used only AFTER modelling, to score the protected areas.
// Records: Sundaic 69, Vietnamese 53, Lesser Indian 34 (thinned to 1 per 5 km).

var REC = {sun: [[107.2937,-6.3428],[110.0092,-6.9633],[108.1385,-7.7535],[103.839,-5.0403],[107.4003,-6.9913],[111.135,-6.9296],[106.9629,-6.7688],[108.8216,-7.6567],[109.2441,-7.2407],[108.8372,-7.7147],[107.5795,-6.7418],[107.7281,-7.639],[103.7397,-3.648],[113.6223,-7.7363],[108.2056,-7.4651],[107.5416,-6.8511],[108.0095,-7.7443],[107.9105,-7.7308],[105.7586,-6.7253],[107.2866,-6.307],[111.3601,-7.0201],[108.0413,-6.8805],[106.5306,-6.9719],[112.018,-7.9228],[107.1972,-6.5924],[108.075,-7.2603],[110.1343,-7.2585],[106.6409,-7.286],[109.178,-7.281],[107.3492,-6.5917],[106.577,-6.6856],[108.4336,-6.8943],[107.7512,-7.3247],[108.0713,-7.2119],[107.3998,-7.159],[107.84,-7.143],[106.7569,-6.7169],[107.3524,-6.8328],[107.7312,-7.2358],[107.6539,-7.1311],[109.9138,-7.2123],[106.8015,-6.8596],[107.6565,-7.2603],[108.557,-6.8106],[105.8936,-6.0779],[106.8769,-7.1939],[106.9982,-6.7708],[106.9301,-7.4378],[106.2964,-6.8547],[107.6253,-6.7607],[106.3813,-7.2397],[105.8192,-6.5302],[101.2497,3.3398],[101.085,4.4719],[104.0471,1.9184],[102.2594,4.6325],[101.1204,3.9834],[101.1172,4.5291],[101.0161,4.0273],[101.2452,4.1158],[101.2493,3.4111],[100.9562,4.1691],[100.6981,4.2144],[101.1946,4.2429],[101.0261,4.0736],[102.3401,2.1891],[101.2633,3.3921],[105.7116,-5.048],[105.36,-6.765]],
  ich: [[103.0796,12.3669],[104.0833,10.9995],[106.106,13.0542],[105.866,14.4093],[105.6667,12.0],[103.1754,13.9271],[106.5989,14.0848],[104.8676,12.7872],[104.1359,10.6845],[103.6906,13.7964],[104.3868,13.8401],[102.8674,13.6915],[104.7015,13.6167],[101.1505,21.188],[103.9928,19.42],[106.2081,16.6959],[104.7559,16.805],[102.8961,19.5269],[102.109,21.6809],[103.7252,11.4608],[104.0479,20.4169],[101.5447,18.7367],[102.1387,19.8832],[99.8405,19.9099],[98.5934,10.1491],[100.011,20.1106],[98.3834,15.2996],[107.8021,11.5285],[104.4316,19.2854],[107.1361,10.4075],[106.1099,11.3347],[107.1814,10.5089],[107.2,11.9667],[106.8427,10.9574],[107.3552,11.6873],[107.3265,11.6551],[107.5457,11.769],[107.3671,11.7237],[107.5576,11.7252],[107.264,11.6432],[107.5261,11.7701],[107.3148,11.6955],[107.3257,11.6324],[107.156,11.5706],[107.184,11.5692],[107.3391,11.5048],[107.5566,14.6861],[108.4584,11.9401],[103.1647,22.0467],[102.8114,22.3739],[103.7486,21.0526],[105.6768,20.9733],[106.8722,11.9887]],
  ind: [[88.2506,22.03],[89.1039,22.0767],[89.124,21.8195],[89.8529,22.4499],[91.7833,22.3548],[88.5195,22.2995],[89.3102,22.9418],[89.4295,21.9207],[90.1156,21.9742],[90.926,22.7231],[91.8687,24.8946],[89.5603,26.7076],[88.2489,22.2374],[93.0137,24.2898],[89.2182,23.1626],[89.3127,21.8889],[90.685,26.1357],[88.3643,22.498],[93.7372,24.4256],[89.0227,26.7756],[88.3311,21.6603],[88.1104,21.7215],[87.3199,22.425],[87.8376,25.2283],[96.4672,17.3201],[97.1224,17.4884],[98.1408,13.5879],[98.9691,14.064],[98.0659,14.8512],[96.2832,23.0313],[97.5114,17.5493],[98.5528,10.0675],[98.4902,16.1304],[97.9457,14.9146]]};

var NAMES = {sun: 'Sundaic Javan rhino', ich: 'Vietnamese Javan rhino', ind: 'Lesser Indian rhino'};
var CENTER = {sun: [106, -3, 5], ich: [104.5, 15, 5], ind: [92, 20, 5]};

// ---------- regions ----------
var g = ee.FeatureCollection('FAO/GAUL/2015/level1'), g0 = ee.FeatureCollection('FAO/GAUL/2015/level0');
var idn = ['Nangroe Aceh Darussalam','Sumatera Utara','Sumatera Barat','Riau','Jambi','Sumatera Selatan','Bengkulu','Lampung','Banten','Dki Jakarta','Jawa Barat','Jawa Tengah','Daerah Istimewa Yogyakarta','Jawa Timur'];
var AREAS = {
  sun: g.filter(ee.Filter.eq('ADM0_NAME','Indonesia')).filter(ee.Filter.inList('ADM1_NAME', idn))
        .merge(g.filter(ee.Filter.eq('ADM0_NAME','Malaysia')).filter(ee.Filter.inList('ADM1_NAME',['Sabah','Sarawak','Labuan','W.P. Labuan']).not()))
        .geometry().simplify(2000),
  ich: g0.filter(ee.Filter.inList('ADM0_NAME',['Viet Nam',"Lao People's Democratic Republic",'Cambodia','Thailand'])).geometry().simplify(3000),
  ind: g0.filter(ee.Filter.inList('ADM0_NAME',['Bangladesh','Myanmar'])).merge(g.filter(ee.Filter.eq('ADM0_NAME','India'))
        .filter(ee.Filter.inList('ADM1_NAME',['West Bengal','Assam','Manipur','Meghalaya','Tripura','Mizoram','Nagaland','Bihar','Jharkhand','Orissa','Arunachal Pradesh','Sikkim']))).geometry().simplify(3000)
};
// Background = cells within 250 km of that subspecies' records, inside its region.
function sampleRegion(s){
  var pts = ee.FeatureCollection(REC[s].map(function(p){ return ee.Feature(ee.Geometry.Point(p)); }));
  return pts.geometry().buffer(250000).intersection(AREAS[s], 3000);
}

// ---------- predictors ----------
var bio = ee.Image('WORLDCLIM/V1/BIO').select(['bio02','bio04','bio12','bio13','bio14','bio15','bio19']);
var mh = ee.Image('MERIT/Hydro/v1_0_1');
var hand = mh.select('hnd').rename('hand');
var dist = mh.select('upa').gte(100).fastDistanceTransform(256, 'pixels', 'squared_euclidean').sqrt()
  .multiply(ee.Image.pixelArea().sqrt()).divide(1000).rename('dist_river').reproject({crs: 'EPSG:4326', scale: 900});
var gswRaw = ee.Image('JRC/GSW1_4/GlobalSurfaceWater').select('occurrence');
var gsw = gswRaw.unmask(0).setDefaultProjection(gswRaw.projection());
var water = gsw.rename('water');
var dist_water = gsw.gte(50).reduceResolution({reducer: ee.Reducer.max(), maxPixels: 2048}).reproject({crs: 'EPSG:4326', scale: 900})
  .fastDistanceTransform(256, 'pixels', 'squared_euclidean').sqrt()
  .multiply(ee.Image.pixelArea().sqrt()).divide(1000).rename('dist_water').reproject({crs: 'EPSG:4326', scale: 900});
// Dry-season length: 12 minus the number of wet months (monthly rain >= WET_MM). WorldClim V1 monthly rain is used
// because it is the same source as the other climate layers (CHELSA is not in the built-in Earth Engine catalog).
var WET_MM = 100;
var wetMonths = ee.ImageCollection('WORLDCLIM/V1/MONTHLY').select('prec').map(function(i){ return i.gte(WET_MM); }).sum();
var dry_mo = ee.Image(12).subtract(wetMonths).rename('dry_mo');
var ALLV = ['bio02','bio04','bio12','bio13','bio14','bio15','bio19','hand','dist_river','water','dist_water','dry_mo'];
var pred = bio.addBands(hand).addBands(dist).addBands(water).addBands(dist_water).addBands(dry_mo).select(ALLV);

// ---------- predictor sets: swap one variable per slot ----------
var SLOTS = {
  temp: ['bio04','bio02'],
  rain: ['bio12','bio13','bio14','bio19'],
  terrain: ['hand'],
  water: ['dist_river','dist_water','water']
};
var SETS = [];
SLOTS.temp.forEach(function(t){ SLOTS.rain.forEach(function(r){ SLOTS.terrain.forEach(function(tr){ SLOTS.water.forEach(function(w){
  SETS.push({name: [t, r, tr, w].join(' + '), vars: [t, r, 'bio15', tr, w]});
}); }); }); });

// ---------- MaxEnt (fixed settings, not tuned) ----------
var N_REP = 10, N_MAP = 10, N_SWAP = 3, SEED0 = 21, PAR = 4;
var DEFAULT_VARS = ['bio04','bio12','bio14','bio15','hand','dist_river'];
var CFG = {
  sun: {beta: 0.5, feats: 'LQPH', vars: DEFAULT_VARS},
  ich: {beta: 1,   feats: 'LQPH', vars: DEFAULT_VARS},
  ind: {beta: 1,   feats: 'LQPH', vars: DEFAULT_VARS}
};
var FEATS = {
  LQ: {linear: true, quadratic: true, product: false, hinge: false},
  LQPH: {linear: true, quadratic: true, product: true, hinge: true}
};
function maxent(s){
  var f = FEATS[CFG[s].feats];
  return ee.Classifier.amnhMaxent({betaMultiplier: CFG[s].beta, autoFeature: false,
    linear: f.linear, quadratic: f.quadratic, product: f.product, hinge: f.hinge, threshold: false});
}
function background(s, seed, vars){
  return pred.select(vars).sample({region: sampleRegion(s), scale: 5000, numPixels: 30000, seed: seed, tileScale: 8, dropNulls: true})
    .randomColumn('r', 5).map(function(f){ return f.set('presence', 0); });
}
function fit(s){
  var pts = ee.FeatureCollection(REC[s].map(function(p){ return ee.Feature(ee.Geometry.Point(p), {presence: 1}); }));
  var vars = CFG[s].vars;
  var pres = pred.select(vars).sampleRegions({collection: pts, properties: ['presence'], scale: 5000, tileScale: 4});
  var maps = [];
  for (var k = 0; k < N_MAP; k++) {
    var mx = maxent(s).train(pres.merge(background(s, SEED0 + k * 10, vars).filter(ee.Filter.lt('r', 0.35))), 'presence', vars);
    if (k === 0) print('Raw model summary from Earth Engine, ' + NAMES[s] + ' (may be empty for this classifier):', mx.explain());
    maps.push(pred.select(vars).classify(mx).select('probability'));
  }
  return ee.ImageCollection(maps).mean().rename('suitability').clip(AREAS[s]).reproject({crs: 'EPSG:4326', scale: 5000});
}

// ---------- spatial-block cross-validation ----------
var BLOCK_DEG = {sun: 1, ich: 1, ind: 1};
function blockFolds(P, deg, seed){
  var blk = P.map(function(p){ return Math.floor(p[0] / deg) + '_' + Math.floor(p[1] / deg); });
  var ub = []; blk.forEach(function(b){ if (ub.indexOf(b) < 0) ub.push(b); });
  var sd = seed;
  var rnd = function(){ sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  var sh = ub.map(function(b){ return [rnd(), b]; }).sort(function(a, b){ return a[0] - b[0]; }).map(function(a){ return a[1]; });
  var fm = {}; sh.forEach(function(b, i){ fm[b] = i % 4; });
  return blk.map(function(b){ return fm[b]; });
}
function aucOf(p, b){
  var t = 0;
  for (var i = 0; i < p.length; i++) for (var j = 0; j < b.length; j++) t += p[i] > b[j] ? 1 : (p[i] === b[j] ? 0.5 : 0);
  return t / (p.length * b.length);
}
function meanOf(a){ return a.reduce(function(x, y){ return x + y; }, 0) / a.length; }
function sdOf(a){ var m = meanOf(a); return Math.sqrt(a.reduce(function(x, y){ return x + (y - m) * (y - m); }, 0) / (a.length - 1)); }

// One replicate for a given predictor list: mean AUC over the 4 folds.
function cvVars(s, vars, k, seedBase, done){
  var F = blockFolds(REC[s], BLOCK_DEG[s], 13 + (seedBase + k) * 7919);
  var fc = ee.FeatureCollection(REC[s].map(function(p, i){ return ee.Feature(ee.Geometry.Point(p), {presence: 1, fold: F[i]}); }));
  var pr = pred.select(vars).sampleRegions({collection: fc, properties: ['presence', 'fold'], scale: 5000, tileScale: 4});
  var bg = background(s, SEED0 + (seedBase + k) * 10, vars);
  var bgTr = bg.filter(ee.Filter.lt('r', 0.35)), bgTe = bg.filter(ee.Filter.gte('r', 0.85)).limit(2000);
  var out = [0, 1, 2, 3].map(function(f){
    var c = maxent(s).train(pr.filter(ee.Filter.neq('fold', f)).merge(bgTr), 'presence', vars);
    return ee.Dictionary({
      p: pr.filter(ee.Filter.eq('fold', f)).classify(c, 's').aggregate_array('probability'),
      b: bgTe.classify(c, 's').aggregate_array('probability')
    });
  });
  ee.List(out).evaluate(function(v, e){
    if (e || !v) { done(null); return; }
    var a = v.filter(function(d){ return d.p.length > 0 && d.b.length > 0; }).map(function(d){ return aucOf(d.p, d.b); });
    done(a.length ? meanOf(a) : null);
  });
}
function cvAUC(s, progress){  // final AUC, replicates one after another
  var res = [];
  function next(k){
    if (k >= N_REP) { progress(res, true); return; }
    cvVars(s, CFG[s].vars, k, 0, function(m){ if (m !== null) res.push(m); progress(res, false); next(k + 1); });
  }
  next(0);
}

// ---------- swap test ----------
function runSwap(s, onProgress, done){
  var jobs = [];
  SETS.forEach(function(c, i){ for (var k = 0; k < N_SWAP; k++) jobs.push([i, k]); });
  var aucs = SETS.map(function(){ return []; });
  var next = 0, finished = 0, total = jobs.length;
  function worker(){
    if (next >= total) return;
    var j = jobs[next++];
    cvVars(s, SETS[j[0]].vars, j[1], 100, function(m){
      if (m !== null) aucs[j[0]].push(m);
      finished++; onProgress(finished, total);
      if (finished === total) {
        var rows = [];
        SETS.forEach(function(c, i){ if (aucs[i].length) rows.push({name: c.name, vars: c.vars, m: meanOf(aucs[i])}); });
        rows.sort(function(x, y){ return y.m - x.m; });
        done(rows);
      } else worker();
    });
  }
  for (var w = 0; w < PAR; w++) worker();
}
function reportSwap(s, rows){
  print('Swap test, ' + NAMES[s] + ': spatial-block AUC of all ' + rows.length + ' sets (mean of ' + N_SWAP + ' replicates)',
    rows.map(function(r){ return r.m.toFixed(3) + '  ' + r.name; }));
  var marg = {};  // mean AUC of every set that contains each variable
  Object.keys(SLOTS).forEach(function(k){ SLOTS[k].forEach(function(v){
    var sel = rows.filter(function(r){ return r.vars.indexOf(v) >= 0; });
    marg[k + ': ' + v] = sel.length ? Number(meanOf(sel.map(function(r){ return r.m; })).toFixed(3)) : null;
  }); });
  print('Mean AUC per variable, ' + NAMES[s], marg);
}

// ---------- main: swap test -> best set -> final map + AUC ----------
var PAL = ['4575b4','6a9bb8','94bda0','c3dc8a','f2f27c','f7c85e','f08c3c','e45a2c','d73027'];   // blue (low) to red (high) suitability
var SHAPE = {sun: 'circle', ich: 'triangle', ind: 'square'}, SIZE = {sun: 4, ich: 5, ind: 5};
var SYM = {sun: '\u25CF', ich: '\u25B2', ind: '\u25A0'};
var SUIT = {}, LBL = {};

// Basemap: pick from the drop-down in the panel (default Light grey, so the green suitability stands out).
var GREY = [{stylers: [{saturation: -100}, {lightness: 30}]}, {featureType: 'water', stylers: [{color: '#d9e4ea'}]},
  {featureType: 'poi', stylers: [{visibility: 'off'}]}, {featureType: 'road', stylers: [{visibility: 'off'}]}];
Map.setOptions('Light grey', {'Light grey': GREY});
var BASES = {'Light grey': function(){ Map.setOptions('Light grey', {'Light grey': GREY}); },
  'Terrain': function(){ Map.setOptions('TERRAIN'); }, 'Roadmap': function(){ Map.setOptions('ROADMAP'); },
  'Satellite': function(){ Map.setOptions('SATELLITE'); }, 'Satellite + labels': function(){ Map.setOptions('HYBRID'); }};
var selBase = ui.Select({items: Object.keys(BASES), value: 'Light grey', onChange: function(v){ BASES[v](); }});

// ---------- legend panel ----------
var VIEWS = {'All subspecies': [102, 8, 4]};
VIEWS[NAMES.sun] = CENTER.sun; VIEWS[NAMES.ich] = CENTER.ich; VIEWS[NAMES.ind] = CENTER.ind;
var panel = ui.Panel({style: {position: 'top-left', width: '320px', padding: '8px'}});
var selView = ui.Select({items: Object.keys(VIEWS), value: 'All subspecies', onChange: function(v){ var c = VIEWS[v]; Map.setCenter(c[0], c[1], c[2]); refreshImp(); }});
var info = ui.Label('Click a protected area (Java, Sumatra) to see its score.', {fontSize: '12px', whiteSpace: 'pre'});
var javaList = ui.Panel([ui.Label('Waiting for the Sundaic model...', {fontSize: '11px', color: '666'})]);
panel.add(ui.Label('Javan rhino habitat suitability', {fontWeight: 'bold'}));
panel.add(ui.Panel([ui.Label('Zoom to', {fontSize: '12px', fontWeight: 'bold', width: '80px', margin: '14px 4px 0 0'}), selView], ui.Panel.Layout.flow('horizontal')));
panel.add(ui.Panel([ui.Label('Basemap', {fontSize: '12px', fontWeight: 'bold', width: '80px', margin: '14px 4px 0 0'}), selBase], ui.Panel.Layout.flow('horizontal')));
panel.add(ui.Thumbnail({image: ee.Image.pixelLonLat().select(0), params: {bbox: [0,0,1,0.1], dimensions: '200x12', format: 'png', min: 0, max: 1, palette: PAL}}));
panel.add(ui.Panel([ui.Label('0', {fontSize: '11px', margin: '0 170px 0 4px'}), ui.Label('1', {fontSize: '11px'})], ui.Panel.Layout.flow('horizontal')));
['sun', 'ich', 'ind'].forEach(function(s){
  var lab = ui.Label(NAMES[s] + ': waiting...', {fontSize: '11px', margin: '6px 0 0 0', whiteSpace: 'normal', maxWidth: '270px'});
  panel.add(ui.Panel([ui.Label(SYM[s], {color: '888888', fontSize: '16px', margin: '2px 4px 0 4px', width: '24px'}), lab], ui.Panel.Layout.flow('horizontal')));
  LBL[s] = lab;
});
panel.add(ui.Label('Java national parks screened as second-population candidates (Sundaic model)', {fontSize: '12px', fontWeight: 'bold'}));
panel.add(ui.Label('Screening follows Hunter-Ayad et al. (2020), who advise judging a release site on habitat plus dispersal and threats, not on habitat suitability alone. (1) Habitat: hectares inside the park that is forest today (60%+ tree cover in 2000, no loss to 2023) AND has model suitability above 0.8. (2) Room to grow: the same suitable forest within 10 km outside the park, a straight-line proxy for dispersal. (3) Human pressure: mean people per km2 within 10 km (GPW, 2020). Parks are ranked by the average of the three ranks, equal weights (change W in the script). Ujung Kulon is the current population, so it is the benchmark and is not ranked as a candidate. Not modelled: population viability, competitors, invasive plants, disease, poaching and security. The model sees only climate, HAND and water and was checked only against historical records, so this is a screening shortlist, not a recommendation.', {fontSize: '10px', color: '666', whiteSpace: 'normal'}));
var IMPHEAD = ui.Label('Predictors', {fontSize: '12px', fontWeight: 'bold', margin: '8px 0 0 0'});
panel.add(IMPHEAD);
var IMPNOTE = ui.Label('', {fontSize: '10px', color: '666', whiteSpace: 'normal'});
panel.add(IMPNOTE);
var IMPLBL = ui.Label('', {fontSize: '11px', whiteSpace: 'pre', margin: '2px 4px 6px 8px'});
panel.add(IMPLBL);
var CURVEPAN = {};
['sun', 'ich', 'ind'].forEach(function(k){ CURVEPAN[k] = ui.Panel([], null, {shown: false}); panel.add(CURVEPAN[k]); });
panel.add(javaList);
panel.add(info);
Map.add(panel);

function records(s){
  return ee.FeatureCollection(REC[s].map(function(p){ return ee.Feature(ee.Geometry.Point(p)); }))
    .style({color: '00000066', fillColor: 'ffffff99', pointSize: SIZE[s], pointShape: SHAPE[s]});
}

// ---------- protected areas (Sundaic model only, Java and Sumatra) ----------
// ---------- Java national park screening (Sundaic model) ----------
var CUTS = [0.5, 0.6, 0.7, 0.8, 0.9];
var CUTKEYS = CUTS.map(function(t){ return 'sf' + Math.round(t * 100); });   // sf50 ... sf90 = suitable forest km2 at each cut-off
var TOPN = 5;                                        // how many candidate parks the legend lists
var RING_M = 10000;                                  // room to grow and human pressure are measured in a 10 km ring around each park
var W = {habitat: 1, room: 1, pressure: 1};          // equal weights by default; change to test other judgements

function rankBy(rows, key, out, asc){                // rank 1 = best; ties share a rank
  rows.forEach(function(r){
    var better = 0;
    rows.forEach(function(o){ if (asc ? o[key] < r[key] : o[key] > r[key]) better++; });
    r[out] = better + 1;
  });
}
function pad(t, n){ t = String(t); while (t.length < n) t += ' '; return t; }

function fillCandidates(box, scored){
  scored.filter(ee.Filter.eq('island', 'Java')).evaluate(function(fc){
    box.clear();
    var all = (fc ? fc.features : []).map(function(x){
      var d = x.properties;
      var o = {name: d.NAME, area: (d.area_km2 || 0) * 100, forest: (d.forest_km2 || 0) * 100, ring: (d.ring_sf80 || 0) * 100, pop: (d.pop == null ? null : d.pop)};
      o.popv = (o.pop == null ? 1e9 : o.pop);
      CUTKEYS.forEach(function(k){ o[k] = (d[k] || 0) * 100; });   // km2 to ha
      return o;
    });
    if (!all.length) { box.add(ui.Label('No Java national park found.', {fontSize: '11px', color: '666'})); return; }

    // habitat rank of every Java national park (Ujung Kulon included) at each cut-off
    CUTKEYS.forEach(function(k){ rankBy(all, k, 'hr_' + k, false); });
    all.forEach(function(o){ o.intop = CUTKEYS.filter(function(k){ return o['hr_' + k] <= 5 && o[k] > 0; }).length; });
    var uk = null;
    all.forEach(function(o){ if (/Ujung Kulon/i.test(o.name)) uk = o; });

    // candidates: every other park with some suitable forest; three ranks, equal weights
    var cands = all.filter(function(o){ return o !== uk && o.sf80 > 0; });
    rankBy(cands, 'sf80', 'c_h', false); rankBy(cands, 'ring', 'c_r', false); rankBy(cands, 'popv', 'c_p', true);
    var wsum = W.habitat + W.room + W.pressure;
    cands.forEach(function(o){ o.comp = (W.habitat * o.c_h + W.room * o.c_r + W.pressure * o.c_p) / wsum; });
    cands.sort(function(a, b){ return (a.comp - b.comp) || (b.sf80 - a.sf80); });

    // full table in the Console
    print('Java national parks, screening table (area in ha, people per km2; best average rank first, Ujung Kulon last as benchmark)',
      ['park' + '                          ' + 'area | forest | suitable forest at 0.5/0.6/0.7/0.8/0.9 | ring suitable forest | people/km2 | ranks H/R/P | mean']
      .concat(cands.concat(uk ? [uk] : []).map(function(o){
        return pad(o.name, 30) + Math.round(o.area) + ' | ' + Math.round(o.forest) + ' | ' + CUTKEYS.map(function(k){ return Math.round(o[k]); }).join('/') +
          ' | ' + Math.round(o.ring) + ' | ' + (o.pop == null ? 'n/a' : Math.round(o.pop)) + ' | ' +
          (o.c_h ? o.c_h + '/' + o.c_r + '/' + o.c_p + ' | ' + o.comp.toFixed(2) : 'benchmark');
      })));

    if (!cands.length) { box.add(ui.Label('No candidate park with suitable forest.', {fontSize: '11px', color: '666'})); }
    cands.slice(0, TOPN).forEach(function(r, i){
      var rel = '';
      var flag = r.sf80 < 2500 ? ' [about one model cell]' : (r.intop < 3 ? ' [habitat rank unstable across cut-offs]' : '');
      box.add(ui.Label((i + 1) + '. ' + r.name + ': ' + Math.round(r.sf80) + ' ha suitable forest' + rel + flag +
        '\n    +' + Math.round(r.ring) + ' ha within 10 km; ' + (r.pop == null ? 'n/a' : Math.round(r.pop)) + ' people/km2 within 10 km',
        {fontSize: '11px', whiteSpace: 'pre-wrap', margin: '1px 4px 3px 8px'}));
    });
    if (uk) box.add(ui.Label('Benchmark, ' + uk.name + ' (current population): ' + Math.round(uk.sf80) + ' ha suitable forest at 0.8. Sanity check: it ranks ' +
      uk['hr_sf80'] + ' of ' + all.length + ' Java national parks on this, and is in the top 5 at ' + uk.intop + '/5 cut-offs; ' +
      (uk.pop == null ? 'n/a' : Math.round(uk.pop)) + ' people/km2 within 10 km.',
      {fontSize: '11px', whiteSpace: 'normal', margin: '4px 4px 1px 8px', color: 'e41a1c'}));
  });
}

function scorePA(){
  var sumBox = ee.Geometry.Polygon([[[94.8,6.2],[98.5,6.2],[106.3,-2.5],[106.3,-5.95],[105.7,-6.0],[103.5,-5.6],[94.8,2.5]]]);
  var javaBox = ee.Geometry.Rectangle([105.0,-8.95,114.4,-5.75]);
  var wd = ee.FeatureCollection('WCMC/WDPA/current/polygons').filter(ee.Filter.eq('ISO3','IDN'))
    .filter(ee.Filter.neq('REALM','Marine')).filter(ee.Filter.neq('STATUS','Proposed')).filter(ee.Filter.eq('DESIG_TYPE','National'));
  function tag(isl, box){
    return wd.filterBounds(box).map(function(f){
      return f.set('island', isl, 'inbox', box.contains(f.geometry().centroid(1000), 1000));
    }).filter(ee.Filter.eq('inbox', true));
  }
  var pas = tag('Java', javaBox).merge(tag('Sumatra', sumBox))
    .filter(ee.Filter.stringContains('NAME','KK').not()).filter(ee.Filter.stringContains('NAME','Perairan').not())
    .filter(ee.Filter.stringContains('NAME','Pesisir').not()).filter(ee.Filter.stringContains('NAME','Laut').not());
  var np = pas.filter(ee.Filter.stringContains('DESIG_ENG', 'National Park'));

  // Forest today: 60%+ tree cover in 2000 and no loss to 2023 (Hansen; "no loss" is stored as missing, so unmask first),
  // averaged to 1 km so each cell holds the forest fraction.
  var gfc = ee.Image('UMD/hansen/global_forest_change_2023_v1_11');
  var tc = gfc.select('treecover2000');
  var forest30 = tc.gte(60).and(gfc.select('lossyear').unmask(0).eq(0)).setDefaultProjection(tc.projection());
  var forestNow = forest30.reduceResolution({reducer: ee.Reducer.mean(), maxPixels: 4096}).reproject({crs: 'EPSG:4326', scale: 1000}).rename('forest');
  // Human pressure proxy: people per km2 (GPW v4.11, latest year in the collection, 2020).
  var pop = ee.ImageCollection('CIESIN/GPWv411/GPW_Population_Density').sort('system:time_start', false).first().select('population_density').rename('pop');

  var S = SUIT.sun;
  var km2 = ee.Image.pixelArea().divide(1e6);
  var sForest = function(t){ return km2.multiply(S.gt(t)).multiply(forestNow); };
  var bands = [km2.rename('area_km2'), km2.multiply(forestNow).rename('forest_km2')];
  CUTS.forEach(function(t){ bands.push(sForest(t).rename('sf' + Math.round(t * 100))); });
  var parkImg = ee.Image.cat(bands).updateMask(S.mask());
  var ringImg = sForest(0.8).rename('ring_sf80').updateMask(S.mask());

  Map.addLayer(ee.Image().byte().paint(pas, 0, 1), {palette: ['000000']}, 'Protected areas, Java and Sumatra', false);
  Map.addLayer(forestNow.gt(0.5).selfMask(), {palette: ['1b7837']}, 'Forest today (Hansen, 1 km)', false);

  // One feature per park: same-name polygons are dissolved first, so nothing is counted twice.
  np.aggregate_array('NAME').distinct().evaluate(function(names){
    if (!names || !names.length) { javaList.clear(); javaList.add(ui.Label('No national park polygons found.', {fontSize: '11px', color: '666'})); return; }
    var parks = ee.FeatureCollection(names.map(function(n){
      var f = np.filter(ee.Filter.eq('NAME', n));
      return ee.Feature(f.geometry(100), {NAME: n, island: f.first().get('island'), DESIG_ENG: f.first().get('DESIG_ENG')});
    }));
    var scored = parks.map(function(f){
      var g = f.geometry();
      var ring = g.buffer(RING_M, 500).difference(g, 500);
      var a = parkImg.reduceRegion({reducer: ee.Reducer.sum(), geometry: g, scale: 1000, maxPixels: 1e10, tileScale: 16});
      var b = ringImg.reduceRegion({reducer: ee.Reducer.sum(), geometry: ring, scale: 1000, maxPixels: 1e10, tileScale: 16});
      var c = pop.reduceRegion({reducer: ee.Reducer.mean(), geometry: ring, scale: 1000, maxPixels: 1e10, tileScale: 16});
      return f.set(a).set(b).set(c);
    });
    Export.table.toDrive({collection: scored, description: 'javan_rhino_sundaic_PA_screening', folder: 'javan_rhino_gee', fileFormat: 'CSV',
      selectors: ['island','NAME','DESIG_ENG','area_km2','forest_km2'].concat(CUTKEYS, ['ring_sf80', 'pop'])});
    fillCandidates(javaList, scored);
    Map.onClick(function(c){
      scored.filterBounds(ee.Geometry.Point([c.lon, c.lat])).limit(3).evaluate(function(fc){
        if (!fc || !fc.features.length) { info.setValue('No national park here (scores only for Java and Sumatra national parks).'); return; }
        info.setValue(fc.features.map(function(x){
          var d = x.properties;
          return d.NAME + ' (' + d.island + (d.island === 'Sumatra' ? ': few records, less reliable' : '') + ')\n  park area ' + Math.round((d.area_km2 || 0) * 100) +
            ' ha, forest today ' + Math.round((d.forest_km2 || 0) * 100) + ' ha\n  suitable forest above 0.8: ' + Math.round((d.sf80 || 0) * 100) + ' ha\n  within 10 km: +' +
            Math.round((d.ring_sf80 || 0) * 100) + ' ha suitable forest, ' + (d.pop == null ? 'n/a' : Math.round(d.pop)) + ' people/km2';
        }).join('\n'));
      });
    });
  });
}

function buildMap(s, done){
  SUIT[s] = fit(s);
  Export.image.toDrive({image: SUIT[s].toFloat(), description: 'javan_rhino_suitability_' + NAMES[s].replace(/ /g, '_'), folder: 'javan_rhino_gee',
    region: AREAS[s].bounds(), scale: 5000, crs: 'EPSG:4326', maxPixels: 1e10, fileFormat: 'GeoTIFF'});
  Map.addLayer(SUIT[s], {min: 0, max: 1, palette: PAL}, NAMES[s] + ' suitability');
  Map.addLayer(records(s), {}, 'Historical records: ' + NAMES[s]);
  if (s === 'sun') {
    Map.addLayer(ee.FeatureCollection([ee.Feature(ee.Geometry.Point([105.36, -6.765]))]).style({color: '000000', fillColor: 'e41a1c', pointSize: 4, pointShape: 'circle'}), {}, 'Present record (Ujung Kulon)');
    scorePA();
  }
  LBL[s].setValue(NAMES[s] + ', AUC computing...');
  cvAUC(s, function(res, fin){
    if (!res.length) return;
    var txt = meanOf(res).toFixed(2) + (res.length > 1 ? ' \u00B1 ' + sdOf(res).toFixed(2) : '');
    LBL[s].setValue(NAMES[s] + ', AUC ' + txt + (fin ? '' : ' (' + res.length + '/' + N_REP + ')'));
    if (fin) {
      print('FINAL ' + NAMES[s] + ': AUC ' + txt + ' (' + res.length + ' replicates), predictors: ' + CFG[s].vars.join(', '));
      done();
    }
  });
}
// The swap test is done, so the chosen predictor sets are fixed here. Set RUN_SWAP = true to repeat the test.
var RUN_SWAP = false;
var USE_DRY = false;   // true: add the dry-season length (dry_mo) to the Sundaic predictors
var FIXED = {
  sun: ['bio04','bio14','bio15','hand','water'].concat(USE_DRY ? ['dry_mo'] : []),
  ich: ['bio04','bio14','bio15','hand','water'],
  ind: ['bio04','bio19','bio15','hand','water']
};
function runSubspecies(s, done){
  if (!RUN_SWAP) {
    CFG[s].vars = FIXED[s];
    print('Fixed predictors for ' + NAMES[s] + ': ' + FIXED[s].join(', '));
    buildMap(s, done);
    return;
  }
  print('Starting swap test for ' + NAMES[s] + ' (' + SETS.length * N_SWAP + ' CV runs)...');
  runSwap(s, function(f, t){
    LBL[s].setValue(NAMES[s] + ': swap test ' + f + '/' + t + ' runs');
    if (f % 24 === 0 || f === t) print(NAMES[s] + ': ' + f + '/' + t + ' runs done');
  }, function(rows){
    reportSwap(s, rows);
    CFG[s].vars = rows[0].vars;
    print('Best set for ' + NAMES[s] + ': ' + rows[0].name + ' (AUC ' + rows[0].m.toFixed(3) + ')');
    buildMap(s, done);
  });
}

// ---------- dry-season test (Sundaic): set RUN_DRYTEST = true ----------
// 1) Pearson correlation of dry_mo with every other predictor (4000 background cells; |r| > 0.7 means too similar to use together)
// 2) spatial-block AUC (N_REP replicates) of: the current set, bio14 replaced by dry_mo, and the current set plus dry_mo
// 3) suitability map of each variant, so you can look at Baluran, and its Java park list is NOT recomputed (edit FIXED.sun to adopt one)
var RUN_DRYTEST = false;
function pearson(a, b){
  var ma = meanOf(a), mb = meanOf(b), n = 0, da = 0, db = 0;
  for (var i = 0; i < a.length; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) * (a[i] - ma); db += (b[i] - mb) * (b[i] - mb); }
  return n / Math.sqrt(da * db);
}
var DRYLINES = [];
function dryTest(){
  var s = 'sun', base = FIXED.sun;
  var vs = ['dry_mo','bio02','bio04','bio12','bio13','bio14','bio15','bio19','hand','dist_river','water','dist_water'];
  print('Dry-season test started: correlation first, then 3 AUC variants x ' + N_REP + ' replicates (about 10-20 min). Progress shows in the Sundaic legend line.');
  pred.select(vs).sample({region: AREAS[s], scale: 5000, numPixels: 4000, seed: 3, tileScale: 8, dropNulls: true}).evaluate(function(fc){
    var rows = fc.features.map(function(f){ return f.properties; });
    var tab = {};
    vs.slice(1).forEach(function(v){ tab[v] = Number(pearson(rows.map(function(r){ return r.dry_mo; }), rows.map(function(r){ return r[v]; })).toFixed(2)); });
    print('Pearson r of dry_mo (months with rain < ' + WET_MM + ' mm) vs other predictors, Sundaic background, n = ' + rows.length, tab);
  });
  var variants = [
    {name: 'current: ' + base.join(', '), vars: base},
    {name: 'bio14 replaced by dry_mo', vars: base.map(function(v){ return v === 'bio14' ? 'dry_mo' : v; })},
    {name: 'current + dry_mo', vars: base.concat(['dry_mo'])}
  ];
  var i = 0;
  (function nextV(){
    if (i >= variants.length) { print('Dry-season test finished.'); LBL.sun.setValue('Dry-season test finished (correlations in the Console):\n' + DRYLINES.join('\n')); return; }
    var v = variants[i++], res = [];
    (function rep(k){
      if (k >= N_REP) { if (!res.length) { print('No AUC computed for: ' + v.name + ' (all replicates failed, see Console errors)'); nextV(); return; }
        var line = 'AUC ' + meanOf(res).toFixed(3) + ' \u00B1 ' + sdOf(res).toFixed(3) + '  |  ' + v.name; print(line); DRYLINES.push(line); nextV(); return; }
      LBL.sun.setValue('Dry-season test: variant ' + i + '/3, replicate ' + (k + 1) + '/' + N_REP + '\n' + v.name);
      cvVars(s, v.vars, k, 0, function(m){ if (m !== null) res.push(m); rep(k + 1); });
    })(0);
  })();
  var mapVars = variants[1].vars;
  CFG[s].vars = mapVars;
  var alt = fit(s);
  CFG[s].vars = base;
  var cur = fit(s);
  Map.addLayer(cur, {min: 0, max: 1, palette: PAL}, 'Sundaic: current set', true);
  Map.addLayer(alt, {min: 0, max: 1, palette: PAL}, 'Sundaic: bio14 replaced by dry_mo', false);
  Map.addLayer(dry_mo.clip(AREAS[s]), {min: 0, max: 10, palette: ['ffffcc','fed976','fd8d3c','bd0026']}, 'Dry months (rain < ' + WET_MM + ' mm)', false);
  Map.addLayer(ee.Image().byte().paint(ee.FeatureCollection('WCMC/WDPA/current/polygons').filter(ee.Filter.eq('ISO3','IDN')).filter(ee.Filter.eq('DESIG_TYPE','National')).filterBounds(ee.Geometry.Rectangle([105.0,-8.95,114.4,-5.75])), 0, 1), {palette: ['000000']}, 'National parks (Java)', true);
  Map.setCenter(113, -7.5, 7);
}

// ---------- predictor importance (Sundaic), runs after the three maps are done; set SHOW_IMPORTANCE = false to skip ----------
// For one subspecies (IMP_SP) it measures, with the same blocks and replicates for every variant:
//   AUC of the full set; AUC with each predictor removed (importance = full AUC minus this; bigger = more important);
//   AUC of each predictor alone (how much it explains by itself). Also prints the raw model summary, if Earth Engine supplies one.
var SHOW_IMPORTANCE = true, N_IMP = 5;
var IMPTXT = {sun: 'Waiting for the maps to finish...', ich: 'Waiting for the maps to finish...', ind: 'Waiting for the maps to finish...'};
var DESC = {bio02: 'mean diurnal temperature range', bio04: 'temperature seasonality', bio12: 'annual rainfall', bio13: 'rainfall of the wettest month',
  bio14: 'rainfall of the driest month', bio15: 'rainfall seasonality', bio19: 'rainfall of the coldest quarter',
  hand: 'height above nearest drainage', dist_river: 'distance to river', water: 'surface-water occurrence', dist_water: 'distance to surface water', dry_mo: 'dry months per year'};
var UNITS = {bio02: 'C', bio04: 'WorldClim units (SD of monthly temperature x 100, 0.01 scaled)', bio12: 'mm', bio13: 'mm', bio14: 'mm', bio15: '% (coefficient of variation)',
  bio19: 'mm', hand: 'm', dist_river: 'km', water: '% of years with water', dist_water: 'km', dry_mo: 'months'};
function refreshImp(){
  var v = selView.getValue(), keys = Object.keys(NAMES).filter(function(k){ return NAMES[k] === v; });
  var on = keys.length > 0;                       // predictors are shown only when one subspecies is selected
  IMPHEAD.style().set('shown', on); IMPNOTE.style().set('shown', on); IMPLBL.style().set('shown', on);
  Object.keys(CURVEPAN).forEach(function(k){ CURVEPAN[k].style().set('shown', on && NAMES[k] === v); });
  if (!on) return;
  IMPHEAD.setValue('Predictor importance, ' + v);
  IMPNOTE.setValue('Importance = share of the total AUC loss when each predictor is removed (cross-validated, ' + N_IMP + ' replicates). Shares under about 10% are within noise. Response curves are below.');
  IMPLBL.setValue(IMPTXT[keys[0]]);
}
function importanceTest(s){
  var full = FIXED[s], variants = [{name: 'ALL', vars: full}];
  full.forEach(function(v){ variants.push({name: 'without ' + v, vars: full.filter(function(x){ return x !== v; }), drop: v}); });
  print('Importance test for ' + NAMES[s] + ': ' + variants.length + ' variants x ' + N_IMP + ' replicates (about 10-15 min). Progress in the legend.');
  var out = {}, i = 0;
  (function nextV(){
    if (i >= variants.length) { report(); return; }
    var v = variants[i++], res = [];
    (function rep(k){
      if (k >= N_IMP) { out[v.name] = res.length ? meanOf(res) : null; nextV(); return; }
      IMPTXT[s] = ('Running: variant ' + i + '/' + variants.length + ', replicate ' + (k + 1) + '/' + N_IMP + '\n' + v.name); refreshImp();
      cvVars(s, v.vars, k, 0, function(m){ if (m !== null) res.push(m); rep(k + 1); });
    })(0);
  })();
  function report(){
    var base = out['ALL'];
    if (base === null) { IMPTXT[s] = 'Importance test failed: the full set gave no AUC (see Console).'; refreshImp(); return; }
    var rows = full.map(function(v){
      var wo = out['without ' + v];
      return {v: v, drop: (wo === null ? null : base - wo)};
    }).sort(function(a, b){ return (b.drop || -1) - (a.drop || -1); });
    var tot = 0;
    rows.forEach(function(r){ r.pos = (r.drop !== null && r.drop > 0) ? r.drop : 0; tot += r.pos; });
    var lines = ['AUC of the full set: ' + base.toFixed(3)].concat(rows.map(function(r){
      var pct = tot > 0 ? Math.round(100 * r.pos / tot) : 0;
      return r.v + ' (' + DESC[r.v] + '): ' + pct + '%';
    }));
    print('Predictor importance, ' + NAMES[s] + ' (most important first)', lines);
    IMPTXT[s] = lines.join('\n'); refreshImp();
  }
}

// ---------- response curves (marginal, like MaxEnt) ----------
// For each predictor: the other predictors are held at their mean at the records, the predictor sweeps from the 2nd to the 98th
// percentile of the background, and the models predict suitability. Mean of N_CURVE models (same settings as the map), with min and max.
// Shown as small charts under the importance table, and exported as one CSV (x in display units) for the website.
var SHOW_CURVES = true, N_CURVE = 10, N_GRID = 40;
var CURVE_ROWS = [];
var CURVEX = {bio02: ['Mean diurnal range (C)', 0.1], bio04: ['Temperature seasonality (C, SD of monthly temperature)', 0.001], bio12: ['Annual rainfall (mm)', 1],
  bio13: ['Rainfall of the wettest month (mm)', 1], bio14: ['Rainfall of the driest month (mm)', 1], bio15: ['Rainfall seasonality (%)', 1],
  bio19: ['Rainfall of the coldest quarter (mm)', 1], hand: ['Height above nearest drainage (m)', 1], dist_river: ['Distance to river (km)', 1],
  water: ['Surface water (% of years)', 1], dist_water: ['Distance to surface water (km)', 1], dry_mo: ['Dry months per year', 1]};
function curveStats(r){   // r = {x: [...], y: [[model1...], [model2...], ...]}  ->  {x, mean, min, max}
  var n = r.x.length, mean = [], mn = [], mx = [];
  for (var i = 0; i < n; i++) {
    var col = r.y.map(function(m){ return m[i]; }).filter(function(v){ return v !== null && v !== undefined; });
    mean.push(col.length ? meanOf(col) : null); mn.push(col.length ? Math.min.apply(null, col) : null); mx.push(col.length ? Math.max.apply(null, col) : null);
  }
  return {x: r.x, mean: mean, min: mn, max: mx};
}
function responseCurves(s, done){
  var vars = FIXED[s];
  var pts = ee.FeatureCollection(REC[s].map(function(p){ return ee.Feature(ee.Geometry.Point(p), {presence: 1}); }));
  var pres = pred.select(vars).sampleRegions({collection: pts, properties: ['presence'], scale: 5000, tileScale: 4});
  var bg0 = background(s, SEED0, vars);
  var means = ee.Dictionary.fromLists(vars, vars.map(function(v){ return pres.aggregate_mean(v); }));
  var models = [];
  for (var k = 0; k < N_CURVE; k++) {
    models.push(maxent(s).train(pres.merge(background(s, SEED0 + k * 10, vars).filter(ee.Filter.lt('r', 0.35))), 'presence', vars));
  }
  var res = {};
  vars.forEach(function(v){
    var p = ee.Dictionary(bg0.reduceColumns({reducer: ee.Reducer.percentile([2, 98]), selectors: [v]}));
    var lo = ee.Number(p.get('p2')), hi = ee.Number(p.get('p98'));
    var grid = ee.FeatureCollection(ee.List.sequence(0, N_GRID - 1).map(function(i){
      var x = lo.add(hi.subtract(lo).multiply(ee.Number(i).divide(N_GRID - 1)));
      return ee.Feature(null, means.set(v, x).set('x', x));
    }));
    res[v] = ee.Dictionary({x: grid.aggregate_array('x'),
      y: ee.List(models.map(function(m){ return grid.classify(m, 's').aggregate_array('probability'); }))});
  });
  CURVEPAN[s].clear();
  CURVEPAN[s].add(ui.Label('Computing response curves...', {fontSize: '11px', color: '666'}));
  ee.Dictionary(res).evaluate(function(out, err){
    CURVEPAN[s].clear();
    if (err || !out) { CURVEPAN[s].add(ui.Label('Response curves failed: ' + err, {fontSize: '11px', color: 'b00020'})); print('Response curves failed for ' + NAMES[s], err); done(); return; }
    CURVEPAN[s].add(ui.Label('Response curves: suitability when one predictor changes and the others stay at their mean at the records (mean of ' + N_CURVE + ' models; dashed = min and max).', {fontSize: '10px', color: '666', whiteSpace: 'normal'}));
    vars.forEach(function(v){
      var st = curveStats(out[v]), f = CURVEX[v][1], xd = st.x.map(function(x){ return Number((x * f).toPrecision(4)); });
      var mat = st.mean.map(function(m, i){ return [m, st.min[i], st.max[i]]; });
      var chart = ui.Chart.array.values({array: ee.Array(mat), axis: 0, xLabels: xd}).setChartType('LineChart').setOptions({
        title: v + ': ' + CURVEX[v][0], legend: {position: 'none'}, titleTextStyle: {fontSize: 11},
        hAxis: {title: CURVEX[v][0].replace(/^[^(]*\(/, '(').replace(/^\((.*)\)$/, '$1') , textStyle: {fontSize: 9}, titleTextStyle: {fontSize: 9}},
        vAxis: {viewWindow: {min: 0, max: 1}, textStyle: {fontSize: 9}, gridlines: {count: 3}},
        series: {0: {color: 'd73027', lineWidth: 2}, 1: {color: '999999', lineWidth: 1, lineDashStyle: [3, 3]}, 2: {color: '999999', lineWidth: 1, lineDashStyle: [3, 3]}},
        chartArea: {left: 36, right: 8, top: 24, bottom: 36}});
      chart.style().set({height: '140px', stretch: 'horizontal'});
      CURVEPAN[s].add(chart);
      st.x.forEach(function(x, i){
        CURVE_ROWS.push(ee.Feature(null, {group: NAMES[s], predictor: v, x: Number((x * f).toPrecision(5)), x_label: CURVEX[v][0], y_mean: st.mean[i], y_min: st.min[i], y_max: st.max[i]}));
      });
    });
    refreshImp();
    print('Response curves done: ' + NAMES[s]);
    done();
  });
}
function runCurves(i, done){
  if (!SHOW_CURVES || i >= ORDER.length) {
    if (CURVE_ROWS.length) Export.table.toDrive({collection: ee.FeatureCollection(CURVE_ROWS), description: 'javan_rhino_response_curves', folder: 'javan_rhino_gee',
      fileFormat: 'CSV', selectors: ['group', 'predictor', 'x_label', 'x', 'y_mean', 'y_min', 'y_max']});
    done(); return;
  }
  responseCurves(ORDER[i], function(){ runCurves(i + 1, done); });
}

// ---------- start ----------
refreshImp();
Map.setCenter(CENTER.sun[0], CENTER.sun[1], CENTER.sun[2]);
var ORDER = ['sun', 'ich', 'ind'];
function go(i){
  if (i >= ORDER.length) {
    print('All subspecies done.');
    runCurves(0, function(){
      if (SHOW_IMPORTANCE) ['sun', 'ich', 'ind'].forEach(importanceTest);
      else { ['sun', 'ich', 'ind'].forEach(function(k){ IMPTXT[k] = 'Importance test switched off.'; }); refreshImp(); }
    });
    return;
  }
  runSubspecies(ORDER[i], function(){ go(i + 1); });
}
if (RUN_DRYTEST) dryTest(); else go(0);
