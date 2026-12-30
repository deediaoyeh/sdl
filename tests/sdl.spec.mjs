import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
test.beforeEach(async ({page})=>{await page.goto('/');});
test('blank, partial, completion and deletion',async({page})=>{
 await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
 await expect(page.locator('[oninput^="updateTopicLive"]')).toBeFocused();
 await page.locator('[oninput^="updateTopicLive"]').fill('虛構校園植物觀察');
 await page.locator('textarea[oninput*="smartGoal"]').fill('18週完成10種植物圖鑑');
 for(const c of await page.locator('.smart-checks input').all()) await c.check();
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 await page.locator('[oninput^="updateTopicLive"]').fill(' ');
 await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
});
test('core scenarios',async({page})=>{
 expect(await page.evaluate(()=>window.sdlValidationTest())).toEqual({blank:0,partial:1,complete:10,afterDeletion:9,pass:true});
});
test('draft export and gated Exit Ticket',async({page})=>{
 await page.evaluate(()=>{window.print=()=>{window.__printed=true;};});
 await page.locator('.topbar button[onclick="printPortfolio()"]').click();
 await expect(page.locator('dialog')).toBeVisible();
 await page.getByRole('button',{name:'仍然匯出草稿'}).click();
 expect(await page.evaluate(()=>window.__printed)).toBe(true);
 await expect(page.locator('#print-summary')).toContainText('草稿');

 for(const mode of ['guided','free']){
  await page.locator('#mode-'+mode).click();
  if(await page.locator('.mobile-nav-toggle').isVisible()) await page.locator('.mobile-nav-toggle').click();
  await expect(page.locator('.nav-item[onclick*="goToStep(10)"]')).toBeDisabled();
  await page.evaluate(()=>goToStep(10));
  await expect(page.locator('.step-title')).not.toContainText('EXIT TICKET');
 }
 await page.evaluate(()=>{
  const d=state.data;
  for(const k of ['topic','smartGoal','targetAudience','weeklyTime','deadline','resources','deliverable','revisedGoal','known','unknown','selfStart','selfIdeas','selfEnd','pathComparison','researchQuestion','notebookNotes','ogsmO','ogsmG','ogsmS','ogsmM','ogsmFix','reflectLearned','reflectDifficulty','reflectNext'])d[k]='虛構學生測試資料';
  Object.keys(d.smartChecks).forEach(k=>d.smartChecks[k]=true);
  d.pathImage={dataUrl:document.createElement('canvas').toDataURL('image/jpeg'),name:'虛構測試.jpg'};
  d.sources.forEach((s,i)=>s.title='來源 '+i);
  d.timelineImage={dataUrl:document.createElement('canvas').toDataURL('image/jpeg'),name:'虛構時間軸.jpg'};
  d.weeks18.forEach(w=>{w.content='觀察';w.check='記錄';});
  for(let i=1;i<=9;i++)state.completed[i]=true;
  saveState();initUI();
 });
 if(await page.locator('.mobile-nav-toggle').isVisible()&&!(await page.locator('.nav-item[onclick*="goToStep(10)"]').isVisible())) await page.locator('.mobile-nav-toggle').click();
 await page.locator('.nav-item[onclick*="goToStep(10)"]').click();
 await expect(page.locator('.step-title')).toContainText('EXIT TICKET');
 await expect(page.locator('.prompt-box')).toHaveCount(0);
 for(const c of await page.locator('#workspace textarea').all()) await c.fill('虛構學生獨立反思');
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#progress-text')).toHaveText('已完成 10 / 10');
 await page.evaluate(()=>{state.data.topic='';saveState();});
 await expect(page.locator('.step-title')).not.toContainText('EXIT TICKET');
 await expect(page.locator('#progress-text')).toHaveText('已完成 8 / 10');
 expect(await page.evaluate(()=>isStepUnlocked(10))).toBe(false);

});
test('18-week table and mobile width',async({page})=>{
 await page.locator('#mode-free').click();
 if(await page.locator('.mobile-nav-toggle').isVisible()) await page.locator('.mobile-nav-toggle').click();
 await page.locator('.nav-item[onclick*="goToStep(8)"]').click();
 await expect(page.locator('#workspace .data-table tbody tr')).toHaveCount(18);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.locator('button[onclick="export18WeeksCSV()"]').click();
 await expect(page.locator('dialog')).toBeVisible();
 const download=page.waitForEvent('download');
 await page.getByRole('button',{name:'仍然匯出草稿'}).click();
 expect((await download).suggestedFilename()).toContain('.csv');
});

test('responsive layout across narrow phone widths',async({page})=>{
 await page.locator('#mode-free').click();
 for(const width of [320,360,390,430,768]){
  await page.setViewportSize({width,height:850});
  for(const step of [1,2,3,4,5,6,7,8,9]){
   await page.evaluate(id=>goToStep(id),step);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
   if(width<=680){
    if(step===5 || step===7){
     const file=page.locator(step===5?'#path-image-input':'#timeline-image-input');
     const bounds=await file.boundingBox();
     expect(bounds.x).toBeGreaterThanOrEqual(0);
     expect(bounds.x+bounds.width).toBeLessThanOrEqual(width+1);
     await expect(file).toHaveCSS('font-size','16px');
    }
    const table=page.locator('#workspace .data-table');
    if(await table.count()){
     await expect(table.first()).toHaveCSS('display','block');
     const field=table.first().locator('tbody input').first();
     await expect(field).toHaveCSS('font-size','16px');
     expect(await field.getAttribute('aria-label')).toBeTruthy();
     const bounds=await field.boundingBox();
     expect(bounds.x).toBeGreaterThanOrEqual(0);
     expect(bounds.x+bounds.width).toBeLessThanOrEqual(width+1);
    }
   }
  }
 }
});

test('worksheet prompts and resource links match updated material',async({page})=>{
 await page.locator('[oninput^="updateTopicLive"]').fill('植物觀察');
 await expect(page.locator('#p-step1')).toHaveText('請依 SMART 逐項檢視我的學習目標「植物觀察」，指出不夠具體之處，協助我修訂');
 await expect(page.locator('a[href*="92cfbb51-6b40-4405-8f1e-36db2821df8a"]')).toHaveCount(1);
 await expect(page.locator('a[href$="h.jx8orezctyan"]')).toHaveCount(1);
 await page.locator('#mode-free').click();
 await page.evaluate(()=>goToStep(3));
 await expect(page.locator('#p-step3')).toContainText('等我回答後再繼續');
 await page.evaluate(()=>goToStep(4));
 await expect(page.locator('.prompt-box')).toHaveCount(0);
 await expect(page.locator('.no-ai-banner')).toContainText('XMind');
 await page.evaluate(()=>goToStep(5));
 await expect(page.locator('#workspace .prompt-box')).toHaveCount(0);
 await expect(page.locator('#path-image-input')).toHaveCount(1);
 await expect(page.locator('#workspace')).not.toContainText('保留自己的想法，可用另一種顏色');
 await page.evaluate(()=>goToStep(6));
 await expect(page.locator('#p-step6-sources')).toHaveText('根據我的草圖，整理出相關的參考資料。');
 await page.locator('textarea[oninput*="researchQuestion"]').fill('植物如何分類？');
 await expect(page.locator('#p-step6')).toContainText('植物如何分類？');
 await page.locator('input[oninput^="updateSource(0,"]').first().fill('資料甲');
 await page.locator('input[oninput^="updateSource(1,"]').first().fill('資料甲');
 await expect(page.locator('#source-count')).toHaveText('1');
 await page.locator('input[oninput^="updateSource(1,"]').first().fill('資料乙');
 await expect(page.locator('#source-count')).toHaveText('2');
 await page.reload();
 await expect(page.locator('#source-count')).toHaveText('2');
 await page.evaluate(()=>goToStep(7));
 await expect(page.locator('#timeline-image-input')).toHaveCount(1);
 await expect(page.locator('#workspace .data-table')).toHaveCount(0);
 await page.evaluate(()=>goToStep(8));
 await expect(page.locator('#p-step8')).toContainText('請用 OGSM 檢視我上傳的完整時間軸圖片');
 await expect(page.locator('#p-step8-weeks')).toHaveText('幫我調整成18週，每週1小時的時間計畫表');
 await expect(page.locator('.data-table tbody tr')).toHaveCount(18);
 await page.evaluate(()=>goToStep(9));
 await expect(page.locator('a[href$="h.61cwtry156n"]')).toHaveCount(1);
 await expect(page.locator('a[href$="h.80x7qvgj2ii0"]')).toHaveCount(1);
});

async function imageFixture(page, mimeType='image/png', width=800, height=320){
 const dataUrl=await page.evaluate(({mimeType,width,height})=>{
  const c=document.createElement('canvas');c.width=width;c.height=height;
  const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
  ctx.fillStyle='#1565c0';ctx.fillRect(20,20,width-40,height-40);
  ctx.fillStyle='#fff';ctx.font='28px sans-serif';ctx.fillText('Start → Goal',40,70);
  return c.toDataURL(mimeType);
 },{mimeType,width,height});
 return Buffer.from(dataUrl.split(',')[1],'base64');
}

test('step 05 completes with only one image, persists, imports and prints',async({page})=>{
 await page.locator('#mode-free').click();
 await page.evaluate(()=>goToStep(5));
 await expect(page.locator('#workspace input[type=file]')).toHaveCount(1);
 await expect(page.locator('#workspace textarea')).toHaveCount(0);
 await expect(page.locator('#branches-list')).toHaveCount(0);
 await expect(page.locator('#sdl-checks')).toContainText('尚缺 1 項');
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
 await expect(page.locator('#path-image-input')).toBeFocused();

 const png=await imageFixture(page,'image/png',3200,1300);
 await page.locator('#path-image-input').setInputFiles({name:'XMind-測試.png',mimeType:'image/png',buffer:png});
 await expect(page.locator('#path-image-preview')).toBeVisible();
 await expect(page.locator('#path-image-status')).toContainText('已儲存一張圖片');
 await expect(page.locator('#sdl-checks')).toContainText('必填內容齊全');
 expect(await page.evaluate(()=>state.data.pathImage.dataUrl.startsWith('data:image/jpeg;base64,/9j/'))).toBe(true);
 expect(await page.evaluate(()=>state.data.pathImage.dataUrl.length)).toBeLessThanOrEqual(1100000);
 await expect.poll(()=>page.locator('#path-image-preview').evaluate(i=>i.naturalWidth)).toBeGreaterThan(0);
 expect(await page.locator('#path-image-preview').evaluate(i=>i.naturalWidth)).toBeLessThanOrEqual(2200);
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 await page.reload();
 await expect(page.locator('#path-image-preview')).toBeVisible();
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 await expect(page.locator('#workspace figcaption')).toHaveText('XMind-測試.png');

 await page.evaluate(()=>{window.print=()=>{window.__printed=true;window.__imageReady=!!document.querySelector('.print-path-image')?.naturalWidth;};});
 await page.locator('.topbar button[onclick="printPortfolio()"]').click();
 await page.getByRole('button',{name:'仍然匯出草稿'}).click();
 await expect.poll(()=>page.evaluate(()=>window.__printed)).toBe(true);
 expect(await page.evaluate(()=>window.__imageReady)).toBe(true);
 await expect(page.locator('#print-summary .print-path-image')).toHaveCount(1);
 await expect(page.locator('#print-summary')).toContainText('草稿');

 const download=page.waitForEvent('download');
 await page.locator('.topbar button[onclick="exportJSON()"]').click();
 const progress=await download;
 const file=await readFile(await progress.path());
 expect(JSON.parse(file.toString()).data.pathImage.name).toBe('XMind-測試.png');
 await page.getByRole('button',{name:'移除圖片'}).click();
 await expect(page.locator('#path-image-preview')).toHaveCount(0);
 await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
 await page.locator('#importFile').setInputFiles({name:'進度.json',mimeType:'application/json',buffer:file});
 await expect(page.locator('#path-image-preview')).toBeVisible();
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');

 // Failed imports must retain the previous completed image.
 await page.locator('#path-image-input').setInputFiles({name:'bad.jpg',mimeType:'image/jpeg',buffer:Buffer.from('not an image')});
 await expect(page.locator('#path-image-status')).toContainText('無法讀取圖片');
 await expect(page.locator('#workspace figcaption')).toHaveText('XMind-測試.png');
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');

 const jpg=await imageFixture(page,'image/jpeg',400,800);
 await page.locator('#path-image-input').setInputFiles({name:'手繪照片.jpg',mimeType:'image/jpeg',buffer:jpg});
 await expect(page.locator('#workspace figcaption')).toHaveText('手繪照片.jpg');
 await expect(page.locator('#workspace img')).toHaveCount(1);
 await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 await page.getByRole('button',{name:'移除圖片'}).click();
 await expect(page.locator('#sdl-checks')).toContainText('尚缺 1 項');
 await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
 expect(await page.evaluate(()=>isStepUnlocked(10))).toBe(false);
});

test('legacy branch drafts retain their notes but require a path image',async({page})=>{
 const legacy=await page.evaluate(()=>{
  const old=structuredClone(DEFAULT_STATE);delete old.data.pathImage;
  old.mode='free';old.currentStep=5;old.completed[5]=true;
  old.data.pathComparison='舊版學生比較心得';
  old.data.branches[0].items='舊版獨立觀察';
  return JSON.stringify(old);
 });
 await page.locator('#importFile').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(legacy)});
 await expect(page.locator('.step-title')).toContainText('05｜');
 await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
 await expect(page.locator('#sdl-checks')).toContainText('尚缺 1 項');
 await page.getByText('舊版填寫紀錄（僅供參考）',{exact:true}).click();
 await expect(page.locator('#workspace')).toContainText('舊版學生比較心得');
 await expect(page.locator('#workspace')).toContainText('舊版獨立觀察');
});

test('steps 05 and 07 use independent image-only entries and export both images',async({page})=>{
 await page.locator('#mode-free').click();
 // Filled earlier answers must not appear in the removed step 05 prompt.
 await page.evaluate(()=>{state.data.revisedGoal='不應顯示的測試長目標'.repeat(80);state.data.known='不應顯示的起點'.repeat(80);saveState();goToStep(5)});
 await expect(page.locator('#workspace .prompt-box')).toHaveCount(0);
 await expect(page.locator('#workspace')).not.toContainText('不應顯示的測試長目標');
 await expect(page.locator('#workspace')).not.toContainText('不應顯示的起點');
 await expect(page.locator('#workspace')).not.toContainText('保留自己的想法，可用另一種顏色');
 const path=await imageFixture(page,'image/jpeg',500,350);
 await page.locator('#path-image-input').setInputFiles({name:'路徑草圖.jpg',mimeType:'image/jpeg',buffer:path});
 await expect(page.locator('#path-image-preview')).toBeVisible();
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');

 await page.evaluate(()=>goToStep(7));
 await expect(page.locator('#workspace input[type=file]')).toHaveCount(1);
 await expect(page.locator('#workspace input[type=text], #workspace textarea, #workspace table, #workspace .prompt-box')).toHaveCount(0);
 await expect(page.locator('#sdl-checks')).toContainText('尚缺 1 項必填內容');
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#timeline-image-input')).toBeFocused();
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 const timeline=await imageFixture(page,'image/png',3400,1400);
 await page.locator('#timeline-image-input').setInputFiles({name:'完整時間軸.png',mimeType:'image/png',buffer:timeline});
 await expect(page.locator('#timeline-image-preview')).toBeVisible();
 await expect(page.locator('#sdl-checks')).toContainText('必填內容齊全');
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#progress-text')).toHaveText('已完成 2 / 10');
 await page.reload();
 await expect(page.locator('#timeline-image-preview')).toBeVisible();
 await expect(page.locator('#workspace figcaption')).toHaveText('完整時間軸.png');
 await expect(page.locator('#progress-text')).toHaveText('已完成 2 / 10');
 await page.evaluate(()=>goToStep(5));
 await expect(page.locator('#path-image-preview')).toBeVisible();
 await expect(page.locator('#workspace figcaption')).toHaveText('路徑草圖.jpg');
 await page.evaluate(()=>goToStep(7));

 // Both images are decoded before print is opened, and included in the saved JSON.
 await page.evaluate(()=>{window.print=()=>{window.__readyImages=[...document.querySelectorAll('#print-summary .print-path-image')].filter(i=>i.naturalWidth).map(i=>i.alt);};});
 await page.locator('.topbar button[onclick="printPortfolio()"]').click();
 await page.getByRole('button',{name:'仍然匯出草稿'}).click();
 await expect.poll(()=>page.evaluate(()=>window.__readyImages)).toEqual(['學習路徑圖','完整時間軸圖']);
 const download=page.waitForEvent('download');
 await page.locator('.topbar button[onclick="exportJSON()"]').click();
 const file=await readFile(await (await download).path());
 const data=JSON.parse(file.toString()).data;
 expect(data.pathImage.name).toBe('路徑草圖.jpg');
 expect(data.timelineImage.name).toBe('完整時間軸.png');
 expect(data.pathImage.dataUrl).not.toBe(data.timelineImage.dataUrl);

 // A failed replacement does not remove either saved picture; a successful one affects step 07 only.
 await page.locator('#timeline-image-input').setInputFiles({name:'bad.jpg',mimeType:'image/jpeg',buffer:Buffer.from('invalid')});
 await expect(page.locator('#timeline-image-status')).toContainText('無法讀取圖片');
 await expect(page.locator('#progress-text')).toHaveText('已完成 2 / 10');
 await page.locator('#timeline-image-input').setInputFiles({name:'新時間軸.jpg',mimeType:'image/jpeg',buffer:await imageFixture(page,'image/jpeg',600,800)});
 await expect(page.locator('#workspace figcaption')).toHaveText('新時間軸.jpg');
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#progress-text')).toHaveText('已完成 2 / 10');
 await page.getByRole('button',{name:'移除圖片'}).click();
 await expect(page.locator('#timeline-image-preview')).toHaveCount(0);
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 expect(await page.evaluate(()=>state.data.pathImage.name)).toBe('路徑草圖.jpg');

 await page.locator('#importFile').setInputFiles({name:'進度.json',mimeType:'application/json',buffer:file});
 await expect(page.locator('#timeline-image-preview')).toBeVisible();
 await expect(page.locator('#workspace figcaption')).toHaveText('完整時間軸.png');
 await expect(page.locator('#progress-text')).toHaveText('已完成 2 / 10');
 expect(await page.evaluate(()=>state.data.pathImage.name)).toBe('路徑草圖.jpg');
 await page.evaluate(()=>goToStep(8));
 await expect(page.locator('#p-step8')).toContainText('檢視我上傳的完整時間軸圖片');
 await expect(page.locator('#workspace .data-table tbody tr')).toHaveCount(18);
});

test('legacy timeline drafts keep old text but require one new image',async({page})=>{
 const legacy=await page.evaluate(()=>{
  const old=structuredClone(DEFAULT_STATE);delete old.data.timelineImage;
  old.data.pathImage={dataUrl:document.createElement('canvas').toDataURL('image/jpeg'),name:'原有路徑圖.jpg'};
  old.mode='free';old.currentStep=7;old.completed[5]=true;old.completed[7]=true;
  old.data.timelinePhases[0].task='舊版時間軸任務';
  old.data.timelinePhases[0].outcome='舊版時間軸成果';
  return JSON.stringify(old);
 });
 await page.locator('#importFile').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(legacy)});
 await expect(page.locator('.step-title')).toContainText('07｜');
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 await expect(page.locator('#sdl-checks')).toContainText('尚缺 1 項');
 await page.getByText('舊版時間軸填寫紀錄（僅供參考）',{exact:true}).click();
 await expect(page.locator('#workspace')).toContainText('舊版時間軸任務');
 await expect(page.locator('#workspace')).toContainText('舊版時間軸成果');
 expect(await page.evaluate(()=>state.data.pathImage.name)).toBe('原有路徑圖.jpg');
});
