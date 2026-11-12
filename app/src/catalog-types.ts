export type Identifier = {value:string;kind:'model'|'internal'|'emc'|'product'|'board';verification:'apple'|'catalog'|'unverified';source:string};
export type Device = {id:string;name:string;type:string;family:string;identifiers:Identifier[];released:string;discontinued:string;chip:string;architecture:string;colors:string[];verification:'apple'|'catalog'|'unverified';internal:boolean;sources:string[];notes:string;specifications?:Record<string,string>};
export type Source = {id:string;name:string;url:string;license?:string;retrieved?:string;note?:string;sha256?:string};
export type ProductConfiguration = {partNumber:string;deviceId:string;description:string;verification:'apple'|'verified';sources:string[];color?:string;storage?:string;memory?:string;market?:string;specifications?:Record<string,string>};
export type Catalog = {configurations?:ProductConfiguration[];format:string;version:string;updatedAt:string;records:Device[];sources:Source[];report:Record<string,unknown>};
export const families=['Mac','iPhone','iPad','Watch','Audio','TV & Home','iPod','Vision','Accessories'];
export const kindNames:Record<string,string>={model:'Model number',internal:'Model identifier',emc:'EMC number',product:'Product number',board:'Board identifier'};
