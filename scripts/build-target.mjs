// The generator and its validator must agree on where forms and pages are served.
export function readBuildTarget(origin,env=process.env){
 const base=env.SITE_BASE_PATH||'/';
 if(!/^\/(?:[a-zA-Z0-9._-]+\/)*$/.test(base)||base.split('/').some(part=>part==='.'||part==='..')){
  throw Error('SITE_BASE_PATH must be absolute, end with / and contain no dot segments.');
 }
 const staticOnly=env.SITE_STATIC_ONLY==='true';
 const mailForms=env.SITE_MAIL_FORMS==='true';
 if(mailForms&&(staticOnly||base!=='/'||origin!=='https://artbalkon.site'))throw Error('Mail forms are only supported on the production PHP host.');
 // Normal builds retain the live clock. Explicit replay builds can pin the feed date.
 const epoch=env.SOURCE_DATE_EPOCH;
 if(epoch!==undefined&&(!/^\d+$/.test(epoch)||Number(epoch)>253402300799))throw Error('Invalid SOURCE_DATE_EPOCH');
 return {base,staticOnly,mailForms,feedDate:epoch===undefined?undefined:new Date(Number(epoch)*1000)};
}
