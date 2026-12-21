/* BriefReady analysis engine: rule-based, runs in the browser and in Node.
   Every finding has a label (C = Confirmed, U = Unclear, M = Missing).
   Confirmed and Unclear findings carry the client's exact words (qt) and their position (s, e). */
(function(root){
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const LB={C:'Confirmed',U:'Unclear',M:'Missing'};
const SAMPLE="Hi! We run a small bakery and need a modern website quickly. It should be simple and clean, maybe like Blue Bottle’s site. We want customers to order cakes online, plus an About page and a contact form. I’ll send photos and the logo. Budget is flexible. Need it ASAP, cakes, pastries, etc.";
const FE=[[/contact form/i,'Contact form'],[/\bbook(?:ing|ings)?\b|appointment|reservation/i,'Online booking'],[/payment|checkout|pay online|stripe|paypal/i,'Online payments'],[/e-?commerce|online (?:shop|store)|sell products/i,'Online store'],[/\border(?:s|ing)?\b[^.]{0,30}\bonline|\bonline order/i,'Online ordering'],[/log-?in|sign[- ]?up|user accounts?/i,'User accounts'],[/\bcms\b|admin (?:panel|area)|edit (?:the )?(?:content|site)/i,'Content editing (CMS)'],[/\bblog\b/i,'Blog'],[/newsletter|mailing list/i,'Newsletter signup'],[/\bsearch\b/i,'Search'],[/live chat|chatbot/i,'Chat'],[/multi-?lingual|multiple languages|translation/i,'Multiple languages'],[/\bseo\b/i,'SEO setup'],[/analytics/i,'Analytics'],[/dashboard/i,'Dashboard'],[/dark mode/i,'Dark mode'],[/mobile[- ]friendly|works? on (?:mobile|phones?)/i,'Mobile-friendly layout'],[/animations?/i,'Animations'],[/gallery|photo grid/i,'Image gallery'],[/google maps|\bmap\b/i,'Map']];
const VG=[
[/\b(?:modern|clean|sleek|minimal(?:ist)?|beautiful|nice|cool|attractive|professional|stylish)\b/i,'Design','It is a matter of taste, not a specification.','What does “{t}” look like to you? Two or three example sites would help.',2],
[/\b(?:simple|easy|intuitive|user-friendly)\b/i,'Usability','It could mean fewer pages, fewer features or an easy editing experience.','What do you mean by “{t}”: fewer pages, fewer features, or easy to update yourself?',2],
[/\b(?:asap|quick(?:ly)?|urgent(?:ly)?|soon|next week|this week|end of (?:the )?(?:week|month)|as early as possible|rush)\b/i,'Timeline','There is no calendar date to plan against.','What is the exact delivery date, and is it tied to anything fixed (a launch, an event)?',1],
[/\b(?:high[- ]quality|best|great|robust|scalable|secure|engaging|premium)\b/i,'Quality','There is no measurable standard.','What would “{t}” mean in practice for this project?',2],
[/\b(?:etc|and more|and so on|stuff|some|a few|several|various|whatever)\b/i,'Scope','It leaves the scope open-ended.','Can you list everything that should be included? “{t}” leaves the scope open.',1]];
function analyze(t){
const items=[];let n=0;
const add=o=>{o.id='i'+n++;items.push(o);return o};
const hit=re=>{const m=re.exec(t);return m?{q:m[0],s:m.index,e:m.index+m[0].length,m}:null};
const all=re=>[...t.matchAll(new RegExp(re.source,'gi'))].map(m=>({q:m[0],s:m.index,e:m.index+m[0].length,m}));
const cf=(h,o)=>add({l:'C',qt:h.q,s:h.s,e:h.e,...o});
const un=(h,o)=>add({l:'U',qt:h.q,s:h.s,e:h.e,...o});
const ms=o=>add({l:'M',...o});
// pages
let pg=0,h=hit(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)[\s-]+pages?\b/i);
if(h){pg++;cf(h,{f:'pages',k:'count',t:`Page count: ${h.m[1]}`,v:`${h.m[1]} pages`})}
all(/\b(home|about|contact|pricing|services|portfolio|gallery|blog|faq|shop|menu|testimonials|team|careers|landing|booking)\s+page\b/).forEach(x=>{pg++;cf(x,{f:'pages',k:'deliv',t:`Page: ${cap(x.m[1])}`,v:`${cap(x.m[1])} page`})});
h=hit(/\bpages?\s*(?:like|including|such as|for|:)\s*[^.\n]*/i);
if(h){pg++;cf(h,{f:'pages',k:'deliv',t:'Pages listed by the client',v:h.q.replace(/^pages?\s*(?:like|including|such as|for|:)\s*/i,'')})}
if(!pg)ms({f:'pages',t:'Which pages the site needs, or how many',ask:'Which pages should the site have, or roughly how many pages do you expect?',pri:1});
// features
let fe=0;FE.forEach(([re,name])=>{const x=hit(re);if(x){fe++;cf(x,{f:'features',k:'deliv',t:`Feature: ${name}`,v:name})}});
if(!fe)ms({f:'features',t:'Which features the site needs',ask:'What should visitors be able to do on the site (for example contact you, book, buy, log in)?',pri:1});
// vague terms
const seen=new Set();let vt=false;
VG.forEach(([re,cat,why,ask,pri])=>all(re).forEach(x=>{const w=x.q.toLowerCase();if(seen.has(w))return;seen.add(w);if(cat==='Timeline')vt=true;un(x,{f:'vague',t:`“${x.q}” is vague (${cat.toLowerCase()}). ${why}`,ask:ask.replace('{t}',x.q),pri})}));
// timeline
const ex=hit(/\b(?:by|before|due(?: on)?|deadline(?: is)?|until)\s+(?:the\s+)?(?:(?:\d{1,2}(?:st|nd|rd|th)?\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:\s+\d{1,2}(?:st|nd|rd|th)?)?(?:,?\s+\d{4})?|\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?)/i);
const du=hit(/\b(?:within|in)\s+(\d+|one|two|three|four|five|six|eight|ten)\s+(days?|weeks?|months?)\b/i);
if(ex)cf(ex,{f:'timeline',t:'Deadline stated',v:cap(ex.q)});
if(du)cf(du,{f:'timeline',t:'Duration stated, start date not stated',v:`Within ${du.m[1]} ${du.m[2]} (start date to be confirmed)`});
if(!ex&&!du&&!vt)ms({f:'timeline',t:'Deadline or delivery date',ask:'What is the exact delivery date, and is it tied to anything fixed (a launch, an event)?',pri:1});
// budget
const bu=hit(/[$£€₹]\s?\d(?:[\d,]*\d)?(?:\.\d+)?\s?[kKmM]?|\b(?:rs\.?|inr|usd|eur|gbp)\s?\d(?:[\d,]*\d)?(?:\.\d+)?\s?[kK]?/i);
if(bu)cf(bu,{f:'budget',t:'Budget stated',v:bu.q.trim()});
else{const b=hit(/\b(?:budget|cheap|affordable|low[- ]cost|inexpensive)\b[^.\n]{0,40}/i);
const a='What budget, or range, are you comfortable with?';
b?un(b,{f:'budget',t:'Budget mentioned without a figure',ask:a,pri:1}):ms({f:'budget',t:'Budget',ask:a,pri:1})}
// responsibilities
let rs=0;
all(/\b(?:i|we)(?:\s+will|['’]ll|\s+can)\s+(?:provide|supply|send|write|handle|share|give|prepare)\b[^.,;\n]*/).forEach(x=>{rs++;cf(x,{f:'resp',t:'Client responsibility stated',v:'Client: '+x.q})});
all(/\byou(?:\s+will|['’]ll|\s+should|\s+need to|\s+must)\s+[^.,;\n]*/).forEach(x=>{rs++;cf(x,{f:'resp',t:'Builder responsibility stated',v:'Builder: '+x.q})});
if(!rs){const c=hit(/\b(?:content|copy|copywriting|text|images?|photos?|videos?)\b/i);
const a='Who will provide the text, photos and logo, and by when?';
c?un(c,{f:'resp',t:'Content is mentioned, but who provides it is not stated',ask:a,pri:1}):ms({f:'resp',t:'Who provides the content (text, images, logo)',ask:a,pri:1})}
// platform
const tc=hit(/\b(wordpress|shopify|wix|squarespace|webflow|react|next\.?js|vue|angular|html|php|laravel|django|flask|node|figma|tailwind)\b/i);
if(tc)cf(tc,{f:'platform',t:'Platform or tool named',v:cap(tc.q)});
else ms({f:'platform',t:'Platform or technology',ask:'Do you have a preferred platform (WordPress, Shopify, custom code), or is that my call?',pri:2});
const hs=hit(/\b(?:hosting|domain|deploy(?:ment)?)\b/i);
const ha='Who sets up and pays for the domain and hosting?';
hs?un(hs,{f:'host',t:'Hosting or domain mentioned, owner not stated',ask:ha,pri:3}):ms({f:'host',t:'Hosting and domain',ask:ha,pri:3});
// design
const rf=hit(/\b(?:[Ll]ike|[Ss]imilar to|[Ii]nspired by)\s+[A-Z][\w'’.-]*(?:\s+[A-Z][\w'’.-]*)*|https?:\/\/\S+/);
let dz=false;
if(rf){dz=true;const pre=t.slice(Math.max(0,rf.s-25),rf.s);
/\b(?:maybe|perhaps|might|possibly)\b/i.test(pre)?un(rf,{f:'design',t:'Design reference is hedged (“maybe”)',ask:'Is this a firm design reference? Which parts of it do you like?',pri:2}):cf(rf,{f:'design',t:'Design reference given',v:rf.q})}
const br=hit(/\b(?:logo|brand(?:ing)?|colou?rs?|fonts?|style guide)\b/i);
if(br&&!rs){dz=true;un(br,{f:'brand',t:'Brand element mentioned, not whether it exists',ask:'Do you already have a logo, brand colours and fonts, or should they be created?',pri:3})}
if(!dz&&!seen.size)ms({f:'design',t:'Design direction (reference sites, colours, brand assets)',ask:'Do you have a logo, brand colours or example sites you like?',pri:2});
// goal & audience
const go=hit(/\b(?:want|goal|aim|so (?:that )?)[^.]{0,60}?\b(?:sell|leads?|bookings?|showcase|attract|orders?|ordering|sign[- ]?ups?|donations?|hire)\b[^.,;\n]{0,50}/i);
go?cf(go,{f:'goal',t:'Purpose stated',v:cap(go.q.trim().replace(/^(?:want|need)s?\s+/i,''))}):ms({f:'goal',t:'Purpose of the site',ask:'What is the main goal of the site (for example sales, enquiries, information)?',pri:2});
const au=hit(/\b(?:(?:small|local|young|new|existing|potential|online|corporate)\s+)?(?:customers?|clients?|visitors|students|patients|members|buyers|shoppers|parents|readers)\b/i);
au?cf(au,{f:'audience',t:'Audience stated',v:au.q.trim()}):ms({f:'audience',t:'Target audience',ask:'Who is the site for?',pri:2});
// done, revisions, support
const dn=hit(/\b(?:acceptance|sign[- ]?off|approv(?:e|al|ed)|definition of done|handover)\b[^.\n]{0,40}/i);
const da='How will we agree the work is finished (for example all pages live and you sign off a final review)?';
dn?un(dn,{f:'done',t:'Approval is mentioned, but what counts as finished is not',ask:da,pri:1}):ms({f:'done',t:'Definition of done and approval',ask:da,pri:1});
const rv=hit(/\b(?:\d+|one|two|three|unlimited)\s+(?:rounds? of\s+)?revisions?\b|\brounds? of (?:revisions?|changes|edits)\b/i);
rv?cf(rv,{f:'revisions',t:'Revision rounds stated',v:cap(rv.q)}):ms({f:'revisions',t:'Number of revision rounds',ask:'How many rounds of revisions do you expect to be included?',pri:3});
const sp=hit(/\b(?:maintenance|support after|after launch|post-launch|training)\b/i);
const sa='What should happen after launch (maintenance, updates, training), and for how long?';
sp?un(sp,{f:'support',t:'After-launch support mentioned, terms not stated',ask:sa,pri:3}):ms({f:'support',t:'Support after launch',ask:sa,pri:3});
return items}
function buildBrief(t,items){
const g=f=>items.filter(i=>i.f===f&&i.l==='C').map(i=>i.v);
const v=(f,j='; ')=>g(f).length?g(f).join(j):'To be confirmed';
const q=t.replace(/\s+/g,' ').trim();
return ['PROJECT BRIEF (DRAFT)','Only details the client stated are filled in. “To be confirmed” means the request did not settle it.','',
'Original request: “'+(q.length>220?q.slice(0,220)+'…':q)+'”','',
'Goal: '+v('goal'),'Audience: '+v('audience'),'Pages: '+v('pages'),'Features: '+v('features',', '),'Timeline: '+v('timeline'),'Budget: '+v('budget'),'Platform: '+v('platform'),'Design direction: '+v('design'),'Responsibilities: '+v('resp'),'Revisions: '+v('revisions'),'Definition of done: To be confirmed','Hosting and domain: To be confirmed','Support after launch: To be confirmed'].join('\n')}
function buildChk(items){
const c=items.filter(i=>i.l==='C'),has=f=>c.some(i=>i.f===f),A=[],B=[];
c.filter(i=>i.k==='deliv'||i.k==='count').forEach(i=>A.push('☑ '+i.v));
if(!c.some(i=>i.f==='pages'&&i.k==='deliv'))B.push('☐ Page list');
if(!has('features'))B.push('☐ Feature list');
if(!has('resp'))B.push('☐ Who provides the text, images and logo');
if(!c.some(i=>i.f==='timeline'&&/^Deadline/.test(i.t)))B.push('☐ Delivery date');
B.push('☐ Definition of done');
return ['☑ = the client asked for it     ☐ = still to be confirmed','','Asked for by the client:',...(A.length?A:['(nothing clearly asked for yet)']),'','To be confirmed with the client:',...B].join('\n')}
function buildQs(items){
const seen=new Set(),qs=items.filter(i=>i.ask&&i.l!=='C').sort((a,b)=>a.pri-b.pri).filter(i=>!seen.has(i.ask)&&seen.add(i.ask)).slice(0,8);
if(!qs.length)return 'No open questions found. Check the review list before you start.';
let k=0;const fmt=x=>`${++k}. ${x.ask}`,a=qs.filter(i=>i.pri===1),b=qs.filter(i=>i.pri>1);
return ['Hi, thanks for sending this over. Before I start, could you help me with a few details so we both expect the same result?','',...(a.length?['Needed first:',...a.map(fmt),'']:[]),...(b.length?['Also helpful:',...b.map(fmt),'']:[]),'Once I have your answers I’ll send back a confirmed brief for sign-off.'].join('\n')}
const api={analyze,buildBrief,buildChk,buildQs,esc,cap,LB,SAMPLE};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BriefReadyEngine=api;
})(typeof window!=='undefined'?window:globalThis);
