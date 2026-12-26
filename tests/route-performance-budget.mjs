
import fs from 'node:fs';import assert from 'node:assert/strict';
const report=JSON.parse(fs.readFileSync('reports/premium-performance.json','utf8'));
assert(report.pages.length>=45,'complete deployment route asset inventory');
// Conservative initial guardrails, tightened using measured delivery data rather than arbitrary cuts.
// Large course dictionaries, reference content and offline practice engines are intentional.
const limits={public:{css:850000,gzip:400000,assets:40},app:{css:1500000,gzip:1800000,assets:100}};
for(const row of report.pages){
 const kind=/^(public-pages\/|course-info\/|auth\.html$)/.test(row.page)?'public':'app',cap=limits[kind];
 assert(row.css<=cap.css,row.page+' CSS budget: '+row.css+' > '+cap.css);
 assert(row.gzip<=cap.gzip,row.page+' gzip budget: '+row.gzip+' > '+cap.gzip);
 assert(row.assets<=cap.assets,row.page+' asset count budget: '+row.assets+' > '+cap.assets);
}
const top=report.pages.slice().sort((a,b)=>b.gzip-a.gzip).slice(0,5);
console.log('PASS initial static CSS/JS performance budgets for '+report.pages.length+' deployed pages');console.table(top);
