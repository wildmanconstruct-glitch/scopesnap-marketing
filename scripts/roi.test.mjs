import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const script=html.slice(html.indexOf('// Pricing calculator:'),html.indexOf('// Voice section tab toggle'));
test('automatic calculator inputs and all required plan cutoffs',()=>{
  for(const text of ['max="60"','id="roiLogins"','max="3"','roiHours','roiRate','min="40" max="150" step="5" value="75"','roiBreakeven'])assert.ok(html.includes(text),text);
  for(const text of ["prices={Starter:79,Professional:169,Business:299}","v<=130?'Starter':'Enterprise'","seatStep!==3"])assert.ok(script.includes(text),text);
  assert.ok(!html.includes('data-roi-plan='));
  assert.ok(html.includes('Company site visits per month'));
  assert.ok(html.includes('2–3 people'));
  assert.ok(script.includes("seatStep===0?'Starter':seatStep===1?'Professional':'Business'"));
});
test('all plans and allowances remain in comparison',()=>{
  for(const text of ['<td data-plan="Professional">$29/mo</td>','<td data-plan="Business">$25/mo</td>','<td data-plan="Starter">Unlimited*</td>','100 GB for $10/month','/contact'])assert.ok(html.includes(text),text);
});
