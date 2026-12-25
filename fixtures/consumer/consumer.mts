import {createTradeEngine,type TradeDefinition,type TradeQuote,type TradeState,type TradeResult} from '@plasius/game-commerce';
import common = require('@plasius/game-commerce');
const definition:TradeDefinition={catalogue:[{kind:'part',units:1,stackLimit:10}],prices:[{kind:'part',unitPrice:3}],policy:{maxTradeQuantity:2,maxOfferedUnits:10,maxBalance:100,maxPricedStock:100,maxRevision:100,quoteTtlMs:1000,buyMinimum:{numerator:1,denominator:2},sellRate:{numerator:1,denominator:3}}};
const engine=createTradeEngine(definition),context={merchant:'warehouse',revision:0,now:100};
const quote:TradeQuote=engine.quote({mode:'buy',kind:'part',quantity:1},context);
const state:TradeState={revision:0,player:{balance:10,inventory:{owner:'assembly',revision:0,capacity:1,stock:[]}},merchant:{balance:10,inventory:{owner:'warehouse',revision:0,capacity:1,stock:[{kind:'part',quantity:2}]}}};
const result:TradeResult=engine.settle(state,quote,101);
const commonQuote:TradeQuote=common.createTradeEngine(definition).quote({mode:'sell',kind:'part',quantity:1},context);
if(result.ok){const revision:number=result.state.revision;void revision;}else{const reason:string=result.reason;void reason;}
void commonQuote;
