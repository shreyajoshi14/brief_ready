const test=require('node:test');const assert=require('node:assert');
const E=require('../engine.js');
const by=(items,f,l)=>items.filter(i=>i.f===f&&(!l||i.l===l));
const FIX={
 sample:E.SAMPLE,
 bare:'Build a modern website quickly.',
 dated:'We need a 5 page website for our dental clinic by 30 June. Budget is $2,000. Please use WordPress.',
 duration:'Can you build a portfolio site in 3 weeks? I want a gallery and a contact form.',
 hedge:'I want the site to look maybe like Airbnb. We need it by next week.',
 roles:'You will design the logo. I will provide the text and photos. Customers should be able to book appointments.',
 vagueList:'We need a simple, professional site with a blog, newsletter signup, etc.',
 shop:'We want to sell handmade candles online with checkout and payments. Home page, shop page and contact page.',
 hindi:'Hamein ek website chahiye jo fast ho aur modern lage.',
 short:'hi'
};
test('bare request: pages and features are Missing, vague words are Unclear',()=>{
 const r=E.analyze(FIX.bare);
 assert.equal(by(r,'pages','M').length,1);assert.equal(by(r,'features','M').length,1);
 const v=by(r,'vague','U').map(i=>i.qt.toLowerCase());
 assert.ok(v.includes('modern')&&v.includes('quickly'));
 assert.equal(by(r,'timeline','M').length,0,'vague timeline is Unclear, not Missing');
});
test('sample: stated items are Confirmed with quotes',()=>{
 const r=E.analyze(FIX.sample);
 const c=r.filter(i=>i.l==='C').map(i=>i.t);
 assert.ok(c.includes('Page: About'));assert.ok(c.includes('Feature: Contact form'));assert.ok(c.includes('Feature: Online ordering'));
 assert.equal(by(r,'resp','C').length,1);
});
test('explicit page count, deadline and budget are Confirmed',()=>{
 const r=E.analyze(FIX.dated);
 assert.equal(by(r,'pages','C')[0].v,'5 pages');
 assert.match(by(r,'timeline','C')[0].v,/30 June/);
 assert.equal(by(r,'budget','C')[0].v,'$2,000');
 assert.equal(by(r,'platform','C')[0].v,'WordPress');
});
test('duration is Confirmed but start date is flagged as to be confirmed',()=>{
 const t=by(E.analyze(FIX.duration),'timeline','C')[0];
 assert.match(t.v,/start date to be confirmed/);
});
test('hedged design reference is Unclear, relative date is Unclear',()=>{
 const r=E.analyze(FIX.hedge);
 assert.equal(by(r,'design','U').length,1);assert.equal(by(r,'design','C').length,0);
 assert.ok(by(r,'vague','U').some(i=>/next week/i.test(i.qt)));
});
test('responsibilities for client and builder are both captured',()=>{
 const v=by(E.analyze(FIX.roles),'resp','C').map(i=>i.v);
 assert.ok(v.some(x=>x.startsWith('Builder:')));assert.ok(v.some(x=>x.startsWith('Client:')));
});
test('open-ended wording (“etc.”) is flagged as scope Unclear',()=>{
 const r=E.analyze(FIX.vagueList);
 assert.ok(by(r,'vague','U').some(i=>/etc/i.test(i.qt)));
 assert.ok(by(r,'features','C').length>=2);
});
test('online shop request lists the named pages',()=>{
 const p=by(E.analyze(FIX.shop),'pages','C').map(i=>i.v);
 assert.deepEqual(p.sort(),['Contact page','Home page','Shop page']);
});
test('decisions never mentioned are always Missing',()=>{
 for(const k of ['bare','dated','shop']){const r=E.analyze(FIX[k]);
  assert.equal(by(r,'done','M').length+by(r,'done','U').length,1,k);
  assert.equal(by(r,'revisions','M').length,1,k);}
});
test('INVARIANT: every Confirmed or Unclear quote is verbatim at its stated position',()=>{
 for(const [k,t] of Object.entries(FIX)){
  for(const i of E.analyze(t).filter(x=>x.l!=='M'&&x.s!=null)){
   assert.equal(t.slice(i.s,i.e),i.qt,`${k}: ${i.t}`);}}
});
test('INVARIANT: Missing items never carry a quote',()=>{
 for(const t of Object.values(FIX))for(const i of E.analyze(t).filter(x=>x.l==='M'))assert.equal(i.qt,undefined);
});
test('brief uses Confirmed values only and marks the rest To be confirmed',()=>{
 const t=FIX.sample,b=E.buildBrief(t,E.analyze(t));
 assert.match(b,/Budget: To be confirmed/);assert.match(b,/Timeline: To be confirmed/);
 assert.match(b,/Definition of done: To be confirmed/);
 assert.ok(!/flexible/.test(b.split('Original request')[1].split('\n\n')[1]||''),'Unclear wording must not appear as a fact');
});
test('checklist ticks what the client asked for and leaves open items as empty boxes',()=>{
 const c=E.buildChk(E.analyze(FIX.sample));
 assert.match(c,/☑ About page/);assert.match(c,/☑ Contact form/);assert.match(c,/☑ Online ordering/);
 assert.match(c,/☐ Delivery date/);assert.match(c,/☐ Definition of done/);
 assert.ok(!/☑ Delivery date/.test(c),'an open item must never be ticked');
 assert.match(E.buildChk(E.analyze(FIX.short)),/nothing clearly asked for yet/);
});
test('questions are prioritised, de-duplicated and capped at 8',()=>{
 const q=E.buildQs(E.analyze(FIX.bare)),n=(q.match(/^\d+\./gm)||[]).length;
 assert.ok(n>0&&n<=8);assert.match(q,/Needed first:/);
 const lines=q.split('\n').filter(l=>/^\d+\./.test(l));assert.equal(new Set(lines.map(l=>l.replace(/^\d+\.\s*/,''))).size,lines.length);
});
test('very short or non-English input does not crash and still lists open decisions',()=>{
 for(const k of ['short','hindi']){const r=E.analyze(FIX[k]);assert.ok(r.some(i=>i.l==='M'),k);E.buildBrief(FIX[k],r);E.buildChk(r);E.buildQs(r);}
});
test('goal and audience are short clean phrases, not cut-off sentence pieces',()=>{
 const r=E.analyze(FIX.sample);
 assert.equal(by(r,'goal','C')[0].v,'Customers to order cakes online');
 assert.equal(by(r,'audience','C')[0].v,'customers');
});
