import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1536, height: 960 } });
page.setDefaultTimeout(10000);
const errors=[]; page.on('pageerror', e=>errors.push(e.message));
const base=process.argv[2] || 'http://127.0.0.1:5173/';
const nav=()=>page.getByRole('navigation',{name:'工作區內容切換'});
try {
 await page.goto(base);
 await page.getByRole('button',{name:'登入帳號',exact:true}).click();
 const dialog=page.getByRole('dialog'); await dialog.getByLabel('帳號',{exact:true}).fill('test'); await dialog.getByLabel('密碼',{exact:true}).fill('299792458'); await dialog.getByRole('button',{name:'登入',exact:true}).click(); await dialog.waitFor({state:'detached'});
 await page.goto(base+'#workbench'); await nav().waitFor();
 assert.equal(await page.locator('.wb-today').isVisible(),true);
 assert.equal(await page.locator('.wb-flow-wrap').isVisible(),true);
 assert.equal(await page.locator('.wb-compare-wrap').isVisible(),false);
 assert.equal(await page.locator('.wb-category-tile').count(),6);
 mkdirSync('.local',{recursive:true}); await page.screenshot({path:'.local/workbench-overview-redesign.png',fullPage:true});
 // Overview resource shortcut opens only the chosen category.
 await page.locator('.wb-category-tile.c-equip').click();
 assert.equal(await page.locator('.wb-res:visible').count(),1); assert.equal(await page.locator('#r-equip').isVisible(),true);
 await page.locator('#r-equip').getByRole('button',{name:'貼上回覆，重新規劃'}).click();
 await page.locator('#r-equip textarea').waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.screenshot({path:'.local/workbench-resource-redesign.png',fullPage:true});
 // Changing sections preserves an unsent draft.
 await page.locator('#r-equip textarea').fill('待確認借用條件');
 await nav().getByRole('button',{name:/做法比較/}).click(); await page.locator('.wb-approach').nth(1).getByRole('button',{name:'改用此方案'}).click();
 await nav().getByRole('button',{name:/資源與下一步/}).click(); assert.equal(await page.locator('#r-equip textarea').inputValue(),'待確認借用條件');
 await nav().getByRole('button',{name:/實作總覽/}).click();
 await page.getByRole('button',{name:/成果展示/}).click();
 assert.equal(await page.locator('.wb-res.dim').count(),4);
 await page.locator('.wb-filter-pill').click();
 // Today action finds and opens its resource even from another section.
 await nav().getByRole('button',{name:/做法比較/}).click();
 await page.locator('.wb-today').getByRole('button',{name:'貼上回覆',exact:true}).click(); await page.locator('#r-equip textarea').waitFor();
 // Narrow layouts use a compact vertical path and a dismissible AI panel.
 for(const width of [1024,768,390,360]) {
  await page.setViewportSize({width,height:844}); await nav().getByRole('button',{name:/實作總覽/}).click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`overflow at ${width}`);
 }
 await page.screenshot({path:'.local/workbench-mobile-redesign.png',fullPage:true});
 await page.locator('.wb-fab').click(); await page.locator('.wb-dock').waitFor(); await page.keyboard.press('Escape'); await page.locator('.wb-fab').waitFor();
 assert.equal(await page.locator('.wb-fab').evaluate(el=>el===document.activeElement),true);
 assert.deepEqual(errors,[]);
 console.log('PASS workbench layout: overview, category shortcuts, drafts preserved across sections, approach changes, route filters, today deep links, 4 narrow widths, AI close and keyboard focus.');
} finally { await browser.close(); }
