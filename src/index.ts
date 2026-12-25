import {createSchema,field} from '@plasius/schema';
import type {SchemaShape} from '@plasius/schema';
import {assessExchangeStock,measureInventory,INVENTORY_LIMITS} from '@plasius/game-inventory';
import type {ItemDefinition,StockSnapshot,StockRow,StockParty,StockMove} from '@plasius/game-inventory';

/** Fixed structural bounds; each host supplies tighter business policy explicitly. */
export const COMMERCE_LIMITS=Object.freeze({maxTypes:INVENTORY_LIMITS.maxTypes,maxQuantity:INVENTORY_LIMITS.maxQuantity,
  maxUnitPrice:1_000_000,maxGameUnits:1_000_000_000_000,maxRatio:1_000_000,maxQuoteTtlMs:86_400_000,maxIdLength:80});
/** Nonnegative exact pricing fraction, not a floating-point percentage. */
export interface PricingRate {readonly numerator:number;readonly denominator:number}
/** Host-owned list price for one known catalogue kind. */
export interface PriceDefinition {readonly kind:string;readonly unitPrice:number}
/** Explicit bounds and pricing; no world-balance defaults are supplied. */
export interface TradePolicy {
  readonly maxTradeQuantity:number;readonly maxOfferedUnits:number;readonly maxBalance:number;
  readonly maxPricedStock:number;readonly maxRevision:number;readonly quoteTtlMs:number;
  readonly buyMinimum:PricingRate;readonly sellRate:PricingRate;
}
/** Bounded configuration, detached at compilation; inventory owns item-size semantics. */
export interface TradeDefinition {readonly catalogue:readonly ItemDefinition[];readonly prices:readonly PriceDefinition[];readonly policy:TradePolicy}
/** Structured host intent; explicit acceptance and authorization remain host responsibilities. */
export interface TradeRequest {readonly mode:'buy'|'sell'|'barter';readonly kind:string;readonly quantity:number;readonly offeredUnits?:number;readonly give?:StockRow}
/** Explicit host time and current commerce revision. */
export interface QuoteContext {readonly merchant:string;readonly revision:number;readonly now:number}
/** An immutable proposal, not proof that the host issued or authorized an offer. */
export interface TradeQuote {
  readonly mode:TradeRequest['mode'];readonly kind:string;readonly quantity:number;readonly amount:number;
  readonly merchant:string;readonly revision:number;readonly expiresAt:number;readonly counter:boolean;readonly give?:StockRow;
}
/** Current authorized host projection; game units have no Token or cash conversion. */
export interface TradeParty {readonly balance:number;readonly inventory:StockSnapshot}
/** One commerce ledger revision plus both parties; the host commits atomically. */
export interface TradeState {readonly revision:number;readonly player:TradeParty;readonly merchant:TradeParty}
/** Controlled business failures contain neither partial snapshots nor reflected identifiers. */
export type TradeFailureReason='stale-revision'|'revision-exhausted'|'expired'|'merchant-mismatch'|'unfair-price'|'same-owner'|'stock'|'funds'|'capacity';
/** Pure transition; successful snapshots do not establish persistence or actor authority. */
export type TradeResult=Readonly<{ok:false;reason:TradeFailureReason;party:StockParty|null}>|Readonly<{ok:true;state:TradeState}>;
/** Synchronous deterministic quote/settlement runtime, with no clock or I/O dependency. */
export interface TradeEngine {
  quote(request:TradeRequest,context:QuoteContext):TradeQuote;
  parseQuote(value:unknown):TradeQuote;
  settle(state:TradeState,quote:TradeQuote,now:number):TradeResult;
}
/** Fixed input error deliberately omits rejected values and underlying validator issues. */
export class CommerceInputError extends Error {
  readonly code='INVALID_COMMERCE_INPUT';
  constructor(){super('Invalid commerce input.');this.name='CommerceInputError';}
}
const invalid=():never=>{throw new CommerceInputError();};
const integer=(maximum:number,minimum=0)=>field.number().required().validator(value=>Number.isSafeInteger(value)&&value>=minimum&&value<=maximum);
const token=()=>field.string().required().validator(value=>value.length>=1&&value.length<=COMMERCE_LIMITS.maxIdLength&&/^[A-Za-z0-9][A-Za-z0-9:._-]*$/u.test(value));
const mode=()=>field.string().required().validator(value=>['buy','sell','barter'].includes(value));
const rate=()=>field.object({numerator:integer(COMMERCE_LIMITS.maxRatio),denominator:integer(COMMERCE_LIMITS.maxRatio,1)}).required()
  .validator(value=>(value as unknown as PricingRate).numerator<=(value as unknown as PricingRate).denominator);
const strict=(shape:SchemaShape,name:string)=>createSchema(shape,'PlasiusGameCommerce.'+name,{unknownFields:'reject',
  schemaValidator:(_value,context)=>Boolean(context&&!context.wasProvided('type')&&!context.wasProvided('version'))});
type Validator={validate(input:unknown):{valid:boolean;value?:unknown}};
function read<T>(schema:Validator,input:unknown):T {
  try{const result=schema.validate(input);if(!result.valid)return invalid();return result.value as T;}catch{return invalid();}
}
const row=()=>({kind:field.string().required(),quantity:integer(COMMERCE_LIMITS.maxQuantity,1)});
const requestShape=()=>({mode:mode(),kind:field.string().required(),quantity:integer(COMMERCE_LIMITS.maxQuantity,1),
  offeredUnits:integer(COMMERCE_LIMITS.maxGameUnits).optional(),give:field.object(row()).optional()});
const quoteShape=()=>({mode:mode(),kind:field.string().required(),quantity:integer(COMMERCE_LIMITS.maxQuantity,1),
  amount:integer(COMMERCE_LIMITS.maxGameUnits),merchant:token(),revision:integer(Number.MAX_SAFE_INTEGER),
  expiresAt:integer(Number.MAX_SAFE_INTEGER),counter:field.boolean().required(),give:field.object(row()).optional()});
const stockShape=()=>({owner:token(),revision:integer(Number.MAX_SAFE_INTEGER),capacity:integer(Number.MAX_SAFE_INTEGER),
  stock:field.array(field.object({kind:field.string().required(),quantity:field.number().required()}).required()).required().validator(value=>Array.isArray(value)&&value.length<=INVENTORY_LIMITS.maxRows)});
const party=()=>field.object({balance:integer(COMMERCE_LIMITS.maxGameUnits),inventory:field.object(stockShape()).required()}).required();
const stateShape=()=>({revision:integer(Number.MAX_SAFE_INTEGER),player:party(),merchant:party()});
// Fixed registration names bound the Schema registry; no per-host configuration is registered.
const definitionSchema=strict({
  catalogue:field.array(field.object({kind:field.string().required(),units:field.number().required(),stackLimit:field.number().required()}).required()).required().validator(value=>Array.isArray(value)&&value.length>=1&&value.length<=COMMERCE_LIMITS.maxTypes),
  prices:field.array(field.object({kind:field.string().required(),unitPrice:integer(COMMERCE_LIMITS.maxUnitPrice)}).required()).required().validator(value=>Array.isArray(value)&&value.length>=1&&value.length<=COMMERCE_LIMITS.maxTypes),
  policy:field.object({maxTradeQuantity:integer(COMMERCE_LIMITS.maxQuantity,1),maxOfferedUnits:integer(COMMERCE_LIMITS.maxGameUnits),
    maxBalance:integer(COMMERCE_LIMITS.maxGameUnits),maxPricedStock:integer(COMMERCE_LIMITS.maxQuantity,1),maxRevision:integer(Number.MAX_SAFE_INTEGER),
    quoteTtlMs:integer(COMMERCE_LIMITS.maxQuoteTtlMs,1),buyMinimum:rate(),sellRate:rate()}).required(),
},'Definition');
const requestSchema=strict(requestShape(),'Request'),quoteSchema=strict(quoteShape(),'Quote');
const contextSchema=strict({merchant:token(),revision:integer(Number.MAX_SAFE_INTEGER),now:integer(Number.MAX_SAFE_INTEGER)},'Context');
const settlementSchema=strict({state:field.object(stateShape()).required(),quote:field.object(quoteShape()).required(),now:integer(Number.MAX_SAFE_INTEGER)},'Settlement');
const failure=(reason:TradeFailureReason,party:StockParty|null=null):TradeResult=>Object.freeze({ok:false as const,reason,party});
const affected=(source:boolean,destination:boolean):StockParty=>source?destination?'both':'source':'destination';
const frozenQuote=(value:TradeQuote):TradeQuote=>Object.freeze({...value,...(value.give?{give:Object.freeze({...value.give})}:{})});

/** Compile actual quote/settlement behavior over released Schema and inventory APIs. */
export function createTradeEngine(input:TradeDefinition):TradeEngine {
  const config=read<TradeDefinition>(definitionSchema,input),{catalogue,policy}=config;
  try{measureInventory(catalogue,[],0);}catch{return invalid();}
  const known=new Set(catalogue.map(item=>item.kind)),prices=new Map<string,number>();
  for(const price of config.prices){
    if(!known.has(price.kind)||prices.has(price.kind)||price.unitPrice*policy.maxTradeQuantity>policy.maxOfferedUnits)return invalid();
    prices.set(price.kind,price.unitPrice);
  }
  const checkRequest=(request:TradeRequest)=>{
    if(!prices.has(request.kind)||request.quantity>policy.maxTradeQuantity||request.offeredUnits!==undefined&&request.offeredUnits>policy.maxOfferedUnits)return invalid();
    if(request.mode==='barter'){
      if(!request.give||request.give.kind===request.kind||!prices.has(request.give.kind)||request.give.quantity>policy.maxTradeQuantity)return invalid();
    }else if(request.give!==undefined)return invalid();
  };
  const saleUnit=(kind:string)=>Number(BigInt(prices.get(kind)!)*BigInt(policy.sellRate.numerator)/BigInt(policy.sellRate.denominator));
  const amount=(request:TradeRequest)=>{
    const price=prices.get(request.kind)!,divisor=BigInt(policy.buyMinimum.denominator);
    const floor=Number((BigInt(price)*BigInt(request.quantity)*BigInt(policy.buyMinimum.numerator)+divisor-1n)/divisor);
    if(request.mode==='sell'){const maximum=saleUnit(request.kind)*request.quantity;return Math.min(request.offeredUnits??maximum,maximum);}
    const credit=request.give?saleUnit(request.give.kind)*request.give.quantity:0;
    return Math.max(request.offeredUnits??(request.mode==='buy'?price*request.quantity:0),floor-credit,0);
  };
  const parseQuote=(value:unknown):TradeQuote=>{
    const quote=read<TradeQuote>(quoteSchema,value);checkRequest(quote);
    if(quote.amount>policy.maxOfferedUnits||quote.revision>policy.maxRevision)return invalid();
    return frozenQuote({mode:quote.mode,kind:quote.kind,quantity:quote.quantity,amount:quote.amount,merchant:quote.merchant,
      revision:quote.revision,expiresAt:quote.expiresAt,counter:quote.counter,...(quote.give?{give:quote.give}:{})});
  };
  return Object.freeze({
    quote(inputRequest:TradeRequest,inputContext:QuoteContext):TradeQuote {
      const request=read<TradeRequest>(requestSchema,inputRequest),context=read<QuoteContext>(contextSchema,inputContext);checkRequest(request);
      if(context.revision>policy.maxRevision||context.now>Number.MAX_SAFE_INTEGER-policy.quoteTtlMs)return invalid();
      const agreed=amount(request);
      return frozenQuote({mode:request.mode,kind:request.kind,quantity:request.quantity,amount:agreed,merchant:context.merchant,revision:context.revision,
        expiresAt:context.now+policy.quoteTtlMs,counter:request.offeredUnits!==undefined?agreed!==request.offeredUnits:request.mode==='barter'&&agreed>0,...(request.give?{give:request.give}:{})});
    },
    parseQuote,
    settle(inputState:TradeState,inputQuote:TradeQuote,inputNow:number):TradeResult {
      const {state,quote:rawQuote,now}=read<{state:TradeState;quote:TradeQuote;now:number}>(settlementSchema,{state:inputState,quote:inputQuote,now:inputNow});
      const quote=parseQuote(rawQuote);
      if(state.revision>policy.maxRevision||state.player.balance>policy.maxBalance||state.merchant.balance>policy.maxBalance)return invalid();
      let sourceCounts:Map<string,number>,destinationCounts:Map<string,number>;
      try{
        sourceCounts=new Map(measureInventory(catalogue,state.player.inventory.stock,state.player.inventory.capacity).byType.map(row=>[row.kind,row.quantity]));
        destinationCounts=new Map(measureInventory(catalogue,state.merchant.inventory.stock,state.merchant.inventory.capacity).byType.map(row=>[row.kind,row.quantity]));
      }catch{return invalid();}
      for(const kind of prices.keys())if((sourceCounts.get(kind)??0)>policy.maxPricedStock||(destinationCounts.get(kind)??0)>policy.maxPricedStock)return invalid();
      if(quote.revision!==state.revision)return failure('stale-revision');
      if(state.revision===policy.maxRevision)return failure('revision-exhausted');
      if(now>=quote.expiresAt)return failure('expired');
      if(quote.merchant!==state.merchant.inventory.owner)return failure('merchant-mismatch');
      if(amount({...quote,offeredUnits:quote.amount})!==quote.amount)return failure('unfair-price');
      const moves:StockMove[]=[{kind:quote.kind,quantity:quote.quantity,from:quote.mode==='sell'?'source':'destination'}];
      if(quote.give)moves.push({...quote.give,from:'source'});
      let exchange:ReturnType<typeof assessExchangeStock>;
      try{exchange=assessExchangeStock(catalogue,state.player.inventory,state.merchant.inventory,{moves,
        expectedSourceRevision:state.player.inventory.revision,expectedDestinationRevision:state.merchant.inventory.revision});}catch{return invalid();}
      if(!exchange.ok&&exchange.reason!=='capacity')return failure(exchange.reason==='insufficient-stock'||exchange.reason==='quantity-limit'?'stock':exchange.reason,exchange.party);
      const received=quote.mode==='sell'?null:{kind:quote.kind,quantity:quote.quantity};
      const delivered=quote.mode==='sell'?{kind:quote.kind,quantity:quote.quantity}:quote.give;
      const sourceLimit=Boolean(received&&(sourceCounts.get(received.kind)??0)+received.quantity>policy.maxPricedStock);
      const destinationLimit=Boolean(delivered&&(destinationCounts.get(delivered.kind)??0)+delivered.quantity>policy.maxPricedStock);
      if(sourceLimit||destinationLimit)return failure('stock',affected(sourceLimit,destinationLimit));
      const change=quote.mode==='sell'?quote.amount:-quote.amount,sourceBalance=state.player.balance+change,destinationBalance=state.merchant.balance-change;
      const sourceFunds=sourceBalance<0||sourceBalance>policy.maxBalance,destinationFunds=destinationBalance<0||destinationBalance>policy.maxBalance;
      if(sourceFunds||destinationFunds)return failure('funds',affected(sourceFunds,destinationFunds));
      if(!exchange.ok)return failure('capacity',exchange.party);
      return Object.freeze({ok:true as const,state:Object.freeze({revision:state.revision+1,
        player:Object.freeze({balance:sourceBalance,inventory:exchange.source}),merchant:Object.freeze({balance:destinationBalance,inventory:exchange.destination})})});
    },
  });
}
