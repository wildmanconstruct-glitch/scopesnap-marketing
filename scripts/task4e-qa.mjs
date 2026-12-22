import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
mkdirSync('qa-task4e',{recursive:true});
const results=[];
async function setVisits(page,value){
  await page.locator('#roiSlider').evaluate((el,n)=>{if(n>Number(el.max))el.max=String(n);el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}));},value);
}
async function selectLogins(page,value){await page.locator('#roiLogins').evaluate((el,n)=>{el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}));},value);}
async function state(page){
 return page.evaluate(()=>({hours:document.getElementById('roiHrs').textContent,value:document.getElementById('roiMoney').textContent,plan:document.getElementById('roiPlan').textContent,ratio:document.getElementById('roiBreakeven').textContent,extra:document.getElementById('roiExtraUsers').hidden?'':document.getElementById('roiExtraUsers').textContent,recommended:[...document.querySelectorAll('#pricing .price-card')].map((c,i)=>c.classList.contains('so-card-recommended')?i:-1).filter(i=>i>=0)}));
}
function check(ok,message){if(!ok)throw new Error(message)}
for(const [width,height] of [[1440,900],[375,812],[390,844]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
 await page.goto('http://127.0.0.1:8080/',{waitUntil:'networkidle'});
 await page.waitForTimeout(300);
 const metrics=await page.evaluate(()=>{
  const box=selector=>document.querySelector(selector).getBoundingClientRect();
  const pricing=box('#pricing'),cards=[...document.querySelectorAll('#pricing .price-card')].map(c=>c.getBoundingClientRect().height);
  return {pricing:Math.round(pricing.height),header:Math.round(box('#pricing-cards').top-pricing.top),cards:cards.map(Math.round),cardArea:Math.round(box('.so-pricing-card-wrap').height),calculator:Math.round(box('#pricing-calculator').height),enterprise:Math.round(box('#enterprise').height),document:document.documentElement.scrollWidth,viewport:innerWidth};
 });
 console.log('TASK4E_METRICS '+width+'x'+height+' '+JSON.stringify(metrics));results.push({viewport:width+'x'+height,...metrics});
 check(metrics.pricing<=(width===1440?1500:2400),'Pricing exceeds height target '+width+': '+metrics.pricing);
 check(metrics.header<=(width===1440?260:400),'Pricing header is too tall '+width+': '+metrics.header);
 check(Math.max(...metrics.cards)<=(width===1440?520:640),'Pricing card is too tall '+width);
 check(metrics.cardArea<=(width===1440?550:640),'Mobile plan carousel exceeds height target '+width);
 check(metrics.calculator<=(width===1440?340:700),'Calculator too tall '+width+': '+metrics.calculator);
 check(metrics.enterprise<=(width===1440?140:260),'Enterprise too tall '+width+': '+metrics.enterprise);
 check(metrics.document===metrics.viewport,'Horizontal page overflow '+width+': '+JSON.stringify(metrics));

 const polish=await page.evaluate(()=>{
   const rate=document.getElementById('roiRate'),thumb=getComputedStyle(rate,'::-webkit-slider-thumb');
   const cards=[...document.querySelectorAll('#pricing .price-card')];
   const allowanceRows=cards.flatMap(card=>[...card.querySelectorAll('.price-list li')].map(li=>({
     height:li.getBoundingClientRect().height,
     fontSize:parseFloat(getComputedStyle(li).fontSize),
     lineHeight:parseFloat(getComputedStyle(li).lineHeight)
   })));
   return {rateMin:rate.min,rateMax:rate.max,strip:!!document.querySelector('#pricing .so-plan-chips'),
     thumbRadius:thumb.borderRadius,rows:allowanceRows};
 });
 check(polish.rateMin==='40'&&polish.rateMax==='150','Hourly rate must be $40–$150');
 check(!polish.strip,'Redundant plan strip should be removed');

 const task4f=await page.evaluate(()=>{
   const intro=document.querySelector('#pricing .section-sub');
   const label=document.querySelector('#roiPlan + .so-calc-result-label');
   const seat=document.getElementById('roiLogins'),rect=seat.getBoundingClientRect();
   const markers=[...document.querySelectorAll('#pricing .so-calc-seat-tiers span')].map(x=>x.getBoundingClientRect());
   const off=markers.map((m,i)=>Math.abs(m.left+m.width/2-(rect.left+11+(rect.width-22)*i/3)));
   const badge=document.querySelector('#pricing .so-card-recommended .so-recommend-tag');
   const tagStyle=getComputedStyle(badge);
   const badBoneSubs=[...document.querySelectorAll('.section-sub')].filter(el=>{
     const section=el.closest('section');return section&&getComputedStyle(section).backgroundColor==='rgb(236, 232, 224)'&&getComputedStyle(el).color==='rgb(179, 176, 169)';
   }).length;
   return{introColor:getComputedStyle(intro).color,otherBadBoneSubs:badBoneSubs,labelWidth:label.scrollWidth,labelBox:label.clientWidth,offsets:off,badgePosition:tagStyle.position,badgeHeight:badge.getBoundingClientRect().height};
 });
 check(task4f.introColor==='rgb(85, 82, 76)'&&task4f.otherBadBoneSubs===0,'Bone-section intro contrast: '+JSON.stringify(task4f));
 check(task4f.labelWidth<=task4f.labelBox+1,'Recommended plan arrow wraps: '+JSON.stringify(task4f));
 check(task4f.offsets.every(n=>n<=2),'Seat slider labels must align with thumb stops: '+JSON.stringify(task4f.offsets));
 check(task4f.badgePosition==='absolute'&&Math.abs(task4f.badgeHeight-24)<2,'Recommended badge should float above card, not move its content');
 if(width===1440){
   const priceTop=[];
   for(const step of [0,1,2]){
     await selectLogins(page,step);
     priceTop.push(await page.locator('#pricing .price-amount').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top)));
   }
   for(const tops of priceTop)check(Math.max(...tops)-Math.min(...tops)<=1,'Prices shift when recommended card changes: '+JSON.stringify(priceTop));
   await selectLogins(page,1);
 }


 const subtitleClearance=await page.evaluate(()=>[...document.querySelectorAll('#pricing .price-card')].map(card=>{
   const subtitle=card.querySelector('.price-desc').getBoundingClientRect();
   const first=card.querySelector('.price-list li').getBoundingClientRect();
   return Math.round(first.top-subtitle.bottom);
 }));
 check(subtitleClearance.every(gap=>gap>=0),'Subtitle overlaps first allowance: '+JSON.stringify(subtitleClearance));

 check(polish.rows.length===12&&polish.rows.every(row=>row.height>=row.lineHeight+8),'Plan allowance text must have breathing room and aligned dividers: '+JSON.stringify(polish.rows));

 if(width===1440||width===390){
   const oldRate=await page.locator('#roiRate').inputValue();
   await page.locator('#roiRate').evaluate(el=>{el.value='40';el.dispatchEvent(new Event('input',{bubbles:true}))});
   check((await state(page)).value==='$480/month','At $40/hour and 12 hours saved value is $480');
   await page.locator('#roiRate').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))},oldRate);
 }

 let q=await state(page);check((await page.locator('#roiLogins').inputValue())==='1','Default grouped tier must be 2–3');check(q.plan==='Professional · $169/month'&&q.hours==='12 hrs'&&q.value==='$900/month'&&q.ratio.includes('5.3×')&&q.recommended.join()==='1','Calculator defaults '+JSON.stringify(q));
 if(width===390||width===1440){
  await page.locator('#pricing').screenshot({path:'qa-task4e/pricing-default-'+width+'.png'});
  await page.locator('#enterprise').screenshot({path:'qa-task4e/enterprise-'+width+'.png'});
 }
 await selectLogins(page,0);q=await state(page);check(q.plan==='Starter · $79/month'&&q.ratio.includes('11.4×')&&q.recommended.join()==='0','Starter case '+JSON.stringify(q));
 await setVisits(page,20);q=await state(page);check(q.plan==='Starter · $79/month'&&q.recommended.join()==='0','Jobs are unlimited, so visits do not change the plan '+JSON.stringify(q));
 await setVisits(page,8);await selectLogins(page,2);q=await state(page);check(q.plan==='Business · $299/month'&&q.recommended.join()==='2','Logins decide '+JSON.stringify(q));
 await selectLogins(page,0);await setVisits(page,45);q=await state(page);check(q.plan==='Starter · $79/month'&&q.recommended.join()==='0','No job packs at high volume '+JSON.stringify(q));
 if(width===390||width===1440)await page.locator('#pricing-calculator').screenshot({path:'qa-task4e/calculator-45-'+width+'.png'});
 await selectLogins(page,3);q=await state(page);check(q.extra.includes('extra users from $25/mo each'),'Extra user note '+JSON.stringify(q));
 await setVisits(page,140);q=await state(page);check(q.plan.includes('Enterprise')&&q.ratio.includes('Talk to us')&&q.recommended.length===0,'Enterprise case '+JSON.stringify(q));
 if(width===390||width===1440)await page.locator('#pricing-calculator').screenshot({path:'qa-task4e/calculator-140-'+width+'.png'});
 await setVisits(page,8);await selectLogins(page,1);
 if(width===390||width===1440){
   await page.locator('#toggleAnnual').click();await page.locator('#pricing').screenshot({path:'qa-task4e/pricing-annual-'+width+'.png'});
   await page.locator('#toggleMonthly').click();
   await page.locator('#plan-comparison summary').click();await page.locator('#pricing').screenshot({path:'qa-task4e/pricing-compare-'+width+'.png'});
 }
 if(width===375){
   const carousel=await page.evaluate(()=>({left:document.querySelector('#pricing-cards').scrollLeft,scroll:document.documentElement.scrollWidth}));
   check(carousel.left>0,'Mobile carousel should open on Professional');
 }
 await page.close();
}
writeFileSync('qa-task4e/metrics.json',JSON.stringify(results,null,2));
await browser.close();
console.log('TASK4E_QA_PASSED');
