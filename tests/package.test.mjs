import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as esm from '../dist/index.js';
const common=createRequire(import.meta.url)('../dist/index.cjs'),root=fileURLToPath(new URL('..',import.meta.url));
test('both public builds execute real compiled merchant pricing',()=>{
  for(const api of [esm,common]){
    const definition={catalogue:[{kind:'part',units:1,stackLimit:10}],prices:[{kind:'part',unitPrice:5}],policy:{maxTradeQuantity:2,maxOfferedUnits:20,maxBalance:100,maxPricedStock:100,maxRevision:100,quoteTtlMs:1000,buyMinimum:{numerator:1,denominator:2},sellRate:{numerator:1,denominator:3}}};
    const quote=api.createTradeEngine(definition).quote({mode:'buy',kind:'part',quantity:1,offeredUnits:0},{merchant:'warehouse',revision:0,now:100});
    assert.equal(quote.amount,3);assert.equal(quote.counter,true);assert.ok(Object.isFrozen(quote));
    assert.throws(()=>api.createTradeEngine({}),api.CommerceInputError);
  }
});
test('production graph contains only the two verified acyclic public runtime dependencies',()=>{
  const npmCli=process.env.npm_execpath;assert.ok(npmCli);
  const report=JSON.parse(execFileSync(process.execPath,[npmCli,'sbom','--omit=dev','--sbom-format=cyclonedx'],{cwd:root,encoding:'utf8',timeout:30000,maxBuffer:1024*1024,stdio:['ignore','pipe','pipe']}));
  const metadata=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
  assert.equal(metadata.name,'@plasius/game-commerce');assert.equal(report.metadata.component.name,'game-commerce');assert.equal(report.metadata.component.version,metadata.version);
  assert.equal(report.metadata.component.purl,`pkg:npm/%40plasius/game-commerce@${metadata.version}`);
  assert.equal(report.metadata.component['bom-ref'],`${metadata.name}@${metadata.version}`);
  assert.deepEqual(metadata.dependencies,{'@plasius/schema':'1.5.9','@plasius/game-inventory':'0.2.0'});
  const expected=['pkg:npm/%40plasius/game-inventory@0.2.0','pkg:npm/%40plasius/schema@1.5.9'];
  assert.deepEqual(report.components.map(c=>c.purl).sort(),expected);
  const byPurl=new Map(report.components.map(c=>[c.purl,c['bom-ref']]));
  const rootDependencies=report.dependencies.find(row=>row.ref===report.metadata.component['bom-ref']);
  assert.deepEqual(rootDependencies.dependsOn.slice().sort(),[...byPurl.values()].sort());
  assert.equal(report.dependencies.length,3);for(const component of report.components)assert.deepEqual(report.dependencies.find(row=>row.ref===component['bom-ref']).dependsOn,[]);
});
