import {publicSpeedInsightsRoutes} from '../tools-public-speed-insights.mjs';

import fs from 'node:fs';import assert from 'node:assert/strict';
const report=JSON.parse(fs.readFileSync('reports/premium-performance.json','utf8'));
const baseline=JSON.parse(fs.readFileSync('tests/route-performance-baseline.json','utf8')).pages;
assert(report.pages.length>=45,'complete deployment route asset inventory');
let savedCss=0,savedGzip=0;
for(const row of report.pages){
 const b=baseline[row.page];assert(b,row.page+' missing measured baseline; review before publishing');
 // Retain a small explicit margin for new UI. Do not regress the measured route footprint.
 const cap={css:b[0]===0?0:Math.ceil(b[0]*1.03),gzip:b[1]===0?0:Math.ceil(b[1]*1.03),assets:b[2]+2};
 assert(row.css<=cap.css,row.page+' CSS budget: '+row.css+' > '+cap.css);
 // Vercel serves the sampled collector outside dist. Reserve one request
 // and 8 KiB for it on every eligible page, even when sampling skips a visit.
 const fieldCollector=publicSpeedInsightsRoutes.has(row.page);
 const gzip=row.gzip+(fieldCollector?8192:0);
 const assets=row.assets+(fieldCollector?1:0);
 assert(gzip<=cap.gzip,row.page+' gzip budget: '+gzip+' > '+cap.gzip);
 assert(assets<=cap.assets,row.page+' asset count budget: '+assets+' > '+cap.assets);
 savedCss+=b[0]-row.css;savedGzip+=b[1]-gzip;
}
const top=report.pages.slice().sort((a,b)=>b.gzip-a.gzip).slice(0,5);
console.log('PASS measured per-route performance budgets for '+report.pages.length+' deployed pages');
console.log('Aggregate per-route CSS savings (not unique deployment bytes): '+savedCss+' raw / '+savedGzip+' gzip-estimated CSS+JS bytes');console.table(top);
