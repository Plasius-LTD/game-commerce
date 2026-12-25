import {describe,expect,it} from 'vitest';
import * as api from '../src/index.js';

const definition=()=>({
  catalogue:[{kind:'wire',units:1,stackLimit:10},{kind:'component',units:1,stackLimit:10},{kind:'device',units:3,stackLimit:1}],
  prices:[{kind:'wire',unitPrice:7},{kind:'component',unitPrice:4}],
  policy:{maxTradeQuantity:5,maxOfferedUnits:100,maxBalance:1000,maxPricedStock:1000,maxRevision:1000,quoteTtlMs:10000,buyMinimum:{numerator:3,denominator:4},sellRate:{numerator:1,denominator:3}},
});
const engine=()=>api.createTradeEngine(definition());
const context={merchant:'workshop',revision:3,now:1000};
const request=(mode:'buy'|'sell'|'barter'='buy')=>({mode,kind:'wire',quantity:2,...(mode==='barter'?{give:{kind:'component',quantity:3}}:{})});
const state=()=>({revision:3,
  player:{balance:50,inventory:{owner:'assembly',revision:11,capacity:20,stock:[{kind:'wire',quantity:4},{kind:'component',quantity:10}]}},
  merchant:{balance:100,inventory:{owner:'workshop',revision:17,capacity:20,stock:[{kind:'wire',quantity:20},{kind:'component',quantity:10}]}},
});
const invalid=(run:()=>unknown)=>{try{run();throw Error('must reject');}catch(error){expect(error).toBeInstanceOf(api.CommerceInputError);expect((error as Error).message).toBe('Invalid commerce input.');expect((error as {code:string}).code).toBe('INVALID_COMMERCE_INPUT');}};
const rejected=(reason:string,party:string|null=null)=>({ok:false,reason,party});

describe('compiled merchant quotes',()=>{
  it('quotes defaults and bounded counteroffers without modifying request/configuration',()=>{
    const config=definition(),before=structuredClone(config),game=api.createTradeEngine(config),r=request();
    expect(game.quote(r,context)).toEqual({mode:'buy',kind:'wire',quantity:2,amount:14,merchant:'workshop',revision:3,expiresAt:11000,counter:false});
    expect(game.quote({...r,offeredUnits:1},context).amount).toBe(11);
    expect(game.quote({...r,offeredUnits:1},context).counter).toBe(true);
    expect(game.quote({...r,offeredUnits:20},context).amount).toBe(20);
    expect(game.quote({...r,offeredUnits:20},context).counter).toBe(false);
    expect(config).toEqual(before);expect(r).toEqual(request());
  });
  it('rounds sell value per unit before multiplying, rather than after',()=>{
    const game=engine(),quote=game.quote({mode:'sell',kind:'wire',quantity:3,offeredUnits:30},context);
    expect(quote.amount).toBe(6);expect(quote.counter).toBe(true);
    expect(game.quote({mode:'sell',kind:'wire',quantity:3,offeredUnits:1},context).amount).toBe(1);
    expect(game.quote({mode:'sell',kind:'wire',quantity:3},context).amount).toBe(6);
  });
  it('uses the same per-unit credit for barter and supports zero-unit exchanges',()=>{
    const game=engine(),quote=game.quote(request('barter'),context);
    expect(quote.amount).toBe(8);expect(quote.counter).toBe(true);
    const zero=game.quote({mode:'barter',kind:'component',quantity:1,give:{kind:'wire',quantity:3}},context);
    expect(zero.amount).toBe(0);expect(zero.counter).toBe(false);expect(Object.isFrozen(zero.give)).toBe(true);
  });
  it('keeps earlier engines detached when caller configuration or another engine changes',()=>{
    const config=definition(),game=api.createTradeEngine(config);config.prices[0]!.unitPrice=1;config.policy.buyMinimum.numerator=0;
    const other=api.createTradeEngine(config);expect(other.quote(request(),context).amount).toBe(2);
    expect(game.quote(request(),context).amount).toBe(14);expect(Object.isFrozen(game)).toBe(true);
  });
  it('uses exact bounded arithmetic for the largest supported ratio intermediates',()=>{
    const config=definition();config.prices[0]!.unitPrice=1000000;config.policy.maxTradeQuantity=1000000;config.policy.maxOfferedUnits=1000000000000;
    config.policy.buyMinimum={numerator:999999,denominator:1000000};const game=api.createTradeEngine(config);
    const quote=game.quote({mode:'buy',kind:'wire',quantity:1000000,offeredUnits:0},context);
    expect(quote.amount).toBe(999999000000);expect(Number.isSafeInteger(quote.amount)).toBe(true);
  });
  it('permits explicitly configured zero list prices',()=>{
    const config=definition();config.prices[0]!.unitPrice=0;const game=api.createTradeEngine(config);
    expect(game.quote(request(),context).amount).toBe(0);expect(game.quote(request('sell'),context).amount).toBe(0);
  });
  it.each([0,-1,1.5,NaN,Infinity,6])('rejects invalid trade quantity %s',quantity=>invalid(()=>engine().quote({...request(),quantity},context)));
  it.each([-1,0.5,NaN,Infinity,101])('rejects invalid offered units %s',offeredUnits=>invalid(()=>engine().quote({...request(),offeredUnits},context)));
  it.each([
    {mode:'other',kind:'wire',quantity:1},{mode:'buy',kind:'unknown',quantity:1},
    {mode:'barter',kind:'wire',quantity:1},{mode:'buy',kind:'wire',quantity:1,give:{kind:'component',quantity:1}},
    {mode:'barter',kind:'wire',quantity:1,give:{kind:'wire',quantity:1}},
    {mode:'barter',kind:'wire',quantity:1,give:{kind:'component',quantity:0}},
    {...request(),extra:true},{...request(),type:'injected'},{...request(),version:'1.0.0'},
  ])('rejects invalid/extra/system request fields %#',value=>invalid(()=>engine().quote(value as never,context)));
  it.each([
    {...context,merchant:''},{...context,merchant:'x'.repeat(81)},{...context,revision:-1},
    {...context,now:-1},{...context,now:0.1},{...context,now:Number.MAX_SAFE_INTEGER},
    {...context,extra:true},{...context,type:'injected'},
  ])('rejects invalid context or time overflow %#',value=>invalid(()=>engine().quote(request(),value as never)));
  it('rejects malformed configuration, duplicate/unknown prices and incoherent bounds',()=>{
    const changes=[
      (c:ReturnType<typeof definition>)=>{c.prices=[];},
      (c:ReturnType<typeof definition>)=>{c.prices.push({...c.prices[0]!});},
      (c:ReturnType<typeof definition>)=>{c.prices[0]!.kind='unknown';},
      (c:ReturnType<typeof definition>)=>{c.prices[0]!.unitPrice=-1;},
      (c:ReturnType<typeof definition>)=>{c.policy.maxOfferedUnits=34;},
      (c:ReturnType<typeof definition>)=>{c.policy.buyMinimum.denominator=0;},
      (c:ReturnType<typeof definition>)=>{c.policy.sellRate.numerator=4;},
      (c:ReturnType<typeof definition>)=>{c.policy.quoteTtlMs=86400001;},
      (c:ReturnType<typeof definition>)=>{c.catalogue[0]!.stackLimit=0;},
    ];for(const change of changes){const c=definition();change(c);invalid(()=>api.createTradeEngine(c));}
    const duplicate=definition();duplicate.catalogue.push({...duplicate.catalogue[0]!});invalid(()=>api.createTradeEngine(duplicate));
    invalid(()=>api.createTradeEngine({...definition(),type:'injected'} as never));
  });
  it('reuses strict snapshots to reject accessors, cyclic data, sparse arrays and exotic prototypes',()=>{
    const game=engine();let calls=0;const value={...request()};Object.defineProperty(value,'quantity',{get(){calls++;throw Error('must not read');},enumerable:true});invalid(()=>game.quote(value,context));expect(calls).toBe(0);
    invalid(()=>game.quote(Object.assign(Object.create({}),request()),context));
    const c=definition();Object.assign(c,{cycle:c});invalid(()=>api.createTradeEngine(c));
    const sparse=definition();sparse.prices=new Array(2);invalid(()=>api.createTradeEngine(sparse));
  });
  it('enforces catalogue/price row limits and every explicit policy ceiling',()=>{
    const changes=[
      (c:ReturnType<typeof definition>)=>{c.catalogue=[];},
      (c:ReturnType<typeof definition>)=>{c.catalogue=Array.from({length:257},(_,i)=>({kind:'kind'+i,units:1,stackLimit:1}));},
      (c:ReturnType<typeof definition>)=>{c.prices=Array.from({length:257},()=>({kind:'wire',unitPrice:1}));},
      (c:ReturnType<typeof definition>)=>{c.prices[0]!.unitPrice=1000001;},
      (c:ReturnType<typeof definition>)=>{c.policy.maxTradeQuantity=1000001;},
      (c:ReturnType<typeof definition>)=>{c.policy.maxOfferedUnits=1000000000001;},
      (c:ReturnType<typeof definition>)=>{c.policy.maxBalance=1000000000001;},
      (c:ReturnType<typeof definition>)=>{c.policy.maxPricedStock=1000001;},
      (c:ReturnType<typeof definition>)=>{c.policy.maxRevision=Number.MAX_SAFE_INTEGER+1;},
      (c:ReturnType<typeof definition>)=>{c.policy.quoteTtlMs=0;},
      (c:ReturnType<typeof definition>)=>{c.policy.buyMinimum.numerator=NaN;},
      (c:ReturnType<typeof definition>)=>{c.policy.sellRate.denominator=1000001;},
    ];for(const change of changes){const config=definition();change(config);invalid(()=>api.createTradeEngine(config));}
  });
  it('rejects invalid opaque characters and unpriced barter inputs',()=>{
    const game=engine();invalid(()=>game.quote(request(),{...context,merchant:'not/an/owner'}));
    invalid(()=>game.quote({mode:'barter',kind:'wire',quantity:1,give:{kind:'device',quantity:1}},context));
    invalid(()=>game.quote({mode:'barter',kind:'wire',quantity:1,give:{kind:'component',quantity:6}},context));
  });
});

describe('immutable atomic settlement',()=>{
  it.each(['buy','sell','barter'] as const)('settles %s with one ledger and both stock revision increments',mode=>{
    const game=engine(),current=state(),before=structuredClone(current),quote=game.quote(request(mode),context);
    const result=game.settle(current,quote,1001);expect(result.ok).toBe(true);expect(current).toEqual(before);
    if(!result.ok)return;expect(result.state.revision).toBe(4);expect(result.state.player.inventory.revision).toBe(12);expect(result.state.merchant.inventory.revision).toBe(18);
    const delta=mode==='sell'?quote.amount:-quote.amount;expect(result.state.player.balance).toBe(50+delta);expect(result.state.merchant.balance).toBe(100-delta);
    expect(Object.isFrozen(result.state.player)).toBe(true);expect(Object.isFrozen(result.state.player.inventory.stock)).toBe(true);
    expect(game.settle(result.state,quote,1002)).toEqual(rejected('stale-revision'));
  });
  it.each(['stale','exhausted','expired','merchant','price'] as const)('rejects %s offers without touching either party',fault=>{
    const game=engine(),current=state(),quote={...game.quote(request(),context)};
    if(fault==='stale')current.revision=4;if(fault==='exhausted'){current.revision=1000;quote.revision=1000;}
    if(fault==='merchant')quote.merchant='another';if(fault==='price')quote.amount=0;
    const before=structuredClone(current),result=game.settle(current,quote,fault==='expired'?11000:1001);
    expect(result).toEqual(rejected({stale:'stale-revision',exhausted:'revision-exhausted',expired:'expired',merchant:'merchant-mismatch',price:'unfair-price'}[fault]));expect(current).toEqual(before);expect(Object.isFrozen(result)).toBe(true);
  });
  it.each(['source','destination','both'] as const)('identifies %s purse failures',party=>{
    const game=engine(),current=state(),quote=game.quote(request(),context);
    current.player.balance=party==='destination'?50:0;current.merchant.balance=party==='source'?100:1000;
    expect(game.settle(current,quote,1001)).toEqual(rejected('funds',party));
  });
  it.each(['source','destination','both'] as const)('identifies %s final pack failures during a partial-stack barter',party=>{
    const game=engine(),current=state();current.player.inventory.stock=[{kind:'component',quantity:2}];current.merchant.inventory.stock=[{kind:'wire',quantity:2}];
    current.player.inventory.capacity=party==='destination'?2:1;current.merchant.inventory.capacity=party==='source'?2:1;
    const quote=game.quote({mode:'barter',kind:'wire',quantity:1,give:{kind:'component',quantity:1}},context),before=structuredClone(current);
    expect(game.settle(current,quote,1001)).toEqual(rejected('capacity',party));expect(current).toEqual(before);
  });
  it('checks stock then funds before capacity, without relaxing either cap',()=>{
    const game=engine(),current=state(),quote=game.quote(request(),context);current.player.balance=0;current.player.inventory.capacity=0;
    expect(game.settle(current,quote,1001)).toEqual(rejected('funds','source'));
    current.merchant.inventory.stock=[];expect(game.settle(current,quote,1001)).toEqual(rejected('stock','destination'));
  });
  it('enforces additional priced-good stock ceilings before purse failures',()=>{
    const game=engine(),current=state(),quote=game.quote(request(),context);current.player.inventory.stock=[{kind:'wire',quantity:1000}];current.player.inventory.capacity=1000;current.player.balance=0;
    expect(game.settle(current,quote,1001)).toEqual(rejected('stock','source'));
  });
  it('reports both business stock ceilings without duplicating or partially applying movement',()=>{
    const game=engine(),current=state();current.player.inventory.stock=[{kind:'wire',quantity:1000},{kind:'component',quantity:1}];current.merchant.inventory.stock=[{kind:'component',quantity:1000},{kind:'wire',quantity:1}];
    current.player.inventory.capacity=1000;current.merchant.inventory.capacity=1000;
    const quote=game.quote({mode:'barter',kind:'wire',quantity:1,give:{kind:'component',quantity:1}},context),before=structuredClone(current);
    expect(game.settle(current,quote,1001)).toEqual(rejected('stock','both'));expect(current).toEqual(before);
  });
  it('exchanges complete stacks between two full packs with no transient overflow',()=>{
    const game=engine(),current=state();current.player.inventory.stock=[{kind:'wire',quantity:5}];current.merchant.inventory.stock=[{kind:'component',quantity:5}];current.player.inventory.capacity=1;current.merchant.inventory.capacity=1;
    const quote=game.quote({mode:'barter',kind:'component',quantity:5,give:{kind:'wire',quantity:5}},context),result=game.settle(current,quote,1001);
    expect(result.ok).toBe(true);if(result.ok){expect(result.state.player.inventory.stock).toEqual([{kind:'component',quantity:5}]);expect(result.state.merchant.inventory.stock).toEqual([{kind:'wire',quantity:5}]);}
  });
  it('permits non-increasing grandfathered overfull usage',()=>{
    const game=engine(),current=state();current.player.inventory.capacity=0;current.merchant.inventory.capacity=0;
    const quote=game.quote({mode:'buy',kind:'wire',quantity:1},context);expect(game.settle(current,quote,1001).ok).toBe(true);
  });
  it('retains stock-engine owner and revision-exhaustion failures',()=>{
    const game=engine(),current=state(),quote=game.quote(request(),context);current.player.inventory.owner='workshop';expect(game.settle(current,quote,1001)).toEqual(rejected('same-owner','both'));
    current.player.inventory.owner='assembly';current.player.inventory.revision=Number.MAX_SAFE_INTEGER;expect(game.settle(current,quote,1001)).toEqual(rejected('revision-exhausted','source'));
  });
  it('parses detached immutable quotes and rejects malformed saved fields',()=>{
    const game=engine(),quote=game.quote(request('barter'),context),saved={...quote,give:{...quote.give!}},parsed=game.parseQuote(saved);
    expect(parsed).toEqual(quote);expect(Object.isFrozen(parsed)).toBe(true);expect(Object.isFrozen(parsed.give)).toBe(true);saved.give!.quantity=1;expect(parsed.give!.quantity).toBe(3);
    for(const bad of [{...quote,amount:-1},{...quote,expiresAt:Infinity},{...quote,counter:1},{...quote,give:undefined},{...quote,type:'injected'},{...quote,version:'1.0.0'},{...quote,extra:true}])invalid(()=>game.parseQuote(bad));
  });
  it('rejects malformed states/time before returning any controlled business outcome',()=>{
    const game=engine(),quote=game.quote(request(),context);
    for(const value of [null,{},Object.assign(state(),{type:'injected'}),Object.assign(state(),{extra:true})])invalid(()=>game.settle(value as never,quote,1001));
    const current=state();current.player.balance=Infinity;invalid(()=>game.settle(current,quote,1001));
    invalid(()=>game.settle(state(),quote,0.5));
  });
  it('retains stock validation and host-specific initial-state bounds',()=>{
    const game=engine(),quote=game.quote(request(),context);
    for(const side of ['player','merchant'] as const){
      for(const quantity of [-1,NaN,Infinity,1000001]){const current=state();current[side].inventory.stock=[{kind:'wire',quantity}];invalid(()=>game.settle(current,quote,1001));}
      const unknown=state();unknown[side].inventory.stock=[{kind:'unknown',quantity:1}];invalid(()=>game.settle(unknown,quote,1001));
      const oversized=state();oversized[side].inventory.stock=Array.from({length:257},()=>({kind:'wire',quantity:1}));invalid(()=>game.settle(oversized,quote,1001));
      const balance=state();balance[side].balance=1001;invalid(()=>game.settle(balance,quote,1001));
      const stock=state();stock[side].inventory.stock=[{kind:'wire',quantity:1001}];invalid(()=>game.settle(stock,quote,1001));
    }
    const revision=state();revision.revision=1001;invalid(()=>game.settle(revision,quote,1001));invalid(()=>game.parseQuote({...quote,revision:1001}));invalid(()=>game.parseQuote({...quote,amount:101}));
  });
});
