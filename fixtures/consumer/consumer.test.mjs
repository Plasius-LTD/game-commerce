import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as esm from '@plasius/game-commerce';
const common=createRequire(import.meta.url)('@plasius/game-commerce');
const definition={catalogue:[{kind:'wire',units:1,stackLimit:100},{kind:'component',units:1,stackLimit:100}],
  prices:[{kind:'wire',unitPrice:9},{kind:'component',unitPrice:6}],
  policy:{maxTradeQuantity:20,maxOfferedUnits:1000,maxBalance:10000,maxPricedStock:1000,maxRevision:10000,quoteTtlMs:5000,buyMinimum:{numerator:2,denominator:3},sellRate:{numerator:1,denominator:2}}};
const context={merchant:'warehouse',revision:4,now:100};
const state=()=>({revision:4,player:{balance:50,inventory:{owner:'assembly',revision:1,capacity:2,stock:[{kind:'component',quantity:20}]}},
  merchant:{balance:200,inventory:{owner:'warehouse',revision:7,capacity:2,stock:[{kind:'wire',quantity:20}]}}});
for(const [name,api] of [['ESM',esm],['CJS',common]]){
  test(name+': an assembly workshop negotiates a real counteroffer and commits both parties once',()=>{
    const engine=api.createTradeEngine(definition),before=state(),quote=engine.quote({mode:'buy',kind:'wire',quantity:2,offeredUnits:1},context);
    assert.equal(quote.amount,12);assert.equal(quote.counter,true);const result=engine.settle(before,quote,101);assert.equal(result.ok,true);
    assert.equal(before.player.balance,50);assert.equal(result.state.player.balance,38);assert.equal(result.state.merchant.balance,212);
    assert.equal(result.state.revision,5);assert.equal(result.state.player.inventory.revision,2);assert.equal(result.state.merchant.inventory.revision,8);
    assert.deepEqual(engine.settle(result.state,quote,102),{ok:false,reason:'stale-revision',party:null});
  });
  test(name+': two full work areas barter complete stacks without transient overflow',()=>{
    const engine=api.createTradeEngine(definition),before=state();before.player.inventory.capacity=1;before.merchant.inventory.capacity=1;
    const quote=engine.quote({mode:'barter',kind:'wire',quantity:20,give:{kind:'component',quantity:20}},context),result=engine.settle(before,quote,101);
    assert.equal(quote.amount,60);assert.equal(result.ok,false);assert.deepEqual(result,{ok:false,reason:'funds',party:'source'});
    before.player.balance=60;const accepted=engine.settle(before,quote,101);assert.equal(accepted.ok,true);
    assert.deepEqual(accepted.state.player.inventory.stock,[{kind:'wire',quantity:20}]);assert.deepEqual(accepted.state.merchant.inventory.stock,[{kind:'component',quantity:20}]);
    assert.ok(Object.isFrozen(accepted.state.player.inventory.stock[0]));
  });
  test(name+': missing goods outrank funds and no partial delivery escapes',()=>{
    const engine=api.createTradeEngine(definition),before=state();before.player.balance=0;before.merchant.inventory.stock=[];
    const original=structuredClone(before),quote=engine.quote({mode:'buy',kind:'wire',quantity:2},context);
    assert.deepEqual(engine.settle(before,quote,101),{ok:false,reason:'stock',party:'destination'});assert.deepEqual(before,original);
  });
  test(name+': strict requests cannot inject system fields or invoke getters',()=>{
    const engine=api.createTradeEngine(definition);assert.throws(()=>engine.quote({mode:'buy',kind:'wire',quantity:1,type:'injected'},context),api.CommerceInputError);
    let calls=0;const request={mode:'buy',kind:'wire'};Object.defineProperty(request,'quantity',{get(){calls++;throw Error('must not run');},enumerable:true});
    assert.throws(()=>engine.quote(request,context),api.CommerceInputError);assert.equal(calls,0);
  });
}
