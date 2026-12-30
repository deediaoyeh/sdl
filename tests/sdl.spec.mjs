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
  d.planImage={dataUrl:document.createElement('canvas').toDataURL('image/jpeg'),name:'虛構規劃表.jpg'};
  for(let i=1;i<=9;i++)state.completed[i]=i!==6;
  saveState();initUI();
 });
 expect(await page.evaluate(()=>state.completed[6])).toBe(true);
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
test('step 08 only requires one planning picture, persists and imports',async({page})=>{
 await page.locator('#mode-free').click();
 if(await page.locator('.mobile-nav-toggle').isVisible()) await page.locator('.mobile-nav-toggle').click();
 await page.locator('.nav-item[onclick*="goToStep(8)"]').click();
 await expect(page.locator('#workspace .prompt-box')).toHaveCount(1);
 await expect(page.locator('#workspace #p-step8')).toContainText('請用 OGSM 檢視我上傳的完整時間軸圖片');
 await expect(page.locator('#workspace input[type=file]')).toHaveCount(1);
 await expect(page.locator('#workspace textarea,#workspace input[type=text],#workspace table,#p-step8-weeks')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await expect(page.locator('#sdl-checks')).toContainText('尚缺 1 項');
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#plan-image-input')).toBeFocused();
 await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
 await page.locator('#plan-image-input').setInputFiles({name:'損毀.jpg',mimeType:'image/jpeg',buffer:Buffer.from('invalid')});
 await expect(page.locator('#plan-image-status')).toContainText('無法讀取圖片');
 await page.locator('#plan-image-input').setInputFiles({name:'18週規劃表.png',mimeType:'image/png',buffer:await planFixture(page)});
 await expect(page.locator('#plan-image-preview')).toBeVisible();
 await expect(page.locator('#sdl-checks')).toContainText('必填內容齊全');
 await page.locator('.complete-toggle').click();await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 await page.reload();await expect(page.locator('#plan-image-preview')).toBeVisible();
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 const download=page.waitForEvent('download');
 await page.locator('.topbar button[onclick="exportJSON()"]').click();
 const file=await readFile(await (await download).path());
 expect(JSON.parse(file.toString()).data.planImage.name).toBe('18週規劃表.png');
 await page.locator('#plan-image-input').setInputFiles({name:'新規劃表.jpg',mimeType:'image/jpeg',buffer:await imageFixture(page,'image/jpeg',900,1500)});
 await expect(page.locator('#workspace figcaption')).toHaveText('新規劃表.jpg');
 await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
 await page.locator('.complete-toggle').click();await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 await page.getByRole('button',{name:'移除圖片'}).click();await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
 await page.locator('#importFile').setInputFiles({name:'進度.json',mimeType:'application/json',buffer:file});
 await expect(page.locator('#workspace figcaption')).toHaveText('18週規劃表.png');
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
});

test('responsive layout across narrow phone widths',async({page})=>{
 await page.locator('#mode-free').click();
 for(const width of [320,360,390,430,768]){
  await page.setViewportSize({width,height:850});
  for(const step of [1,2,3,4,5,6,7,8,9]){
   await page.evaluate(id=>goToStep(id),step);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
   if(width<=680){
    if([5,7,8].includes(step)){
     const file=page.locator({5:'#path-image-input',7:'#timeline-image-input',8:'#plan-image-input'}[step]);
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
 await expect(page.locator('#workspace .step-desc')).toHaveCount(0);
 await expect(page.locator('#workspace')).not.toContainText('從第 5 步圈出的詞中選一個，寫成你想弄懂的問題。');
 await expect(page.locator('.step6-reading ol li')).toHaveCount(3);
 await expect(page.locator('.step6-reading strong')).toHaveText('根據我的草圖，整理出相關的參考資料');
 await expect(page.locator('#workspace input, #workspace textarea, #workspace .prompt-box, #workspace .sdl-guide, #sdl-checks')).toHaveCount(0);
 await expect(page.locator('.complete-toggle')).toHaveText('☑ 免填寫，自動完成');
 await page.reload();
 await expect(page.locator('.complete-toggle')).toHaveText('☑ 免填寫，自動完成');
 await page.evaluate(()=>goToStep(7));
 await expect(page.locator('#timeline-image-input')).toHaveCount(1);
 await expect(page.locator('#workspace .data-table')).toHaveCount(0);
 await expect(page.locator('#workspace')).not.toContainText('紅框為尚未完成的必填欄位。資料來源網址、每週備註及個人資料為選填。');
 await expect(page.locator('#workspace .step-header .step-desc')).toHaveText('上傳一張 XMind 匯出圖片或手繪完整時間軸圖，即可完成本步驟。');
 await page.evaluate(()=>goToStep(8));
 await expect(page.locator('#p-step8')).toContainText('請用 OGSM 檢視我上傳的完整時間軸圖片');
 await expect(page.locator('#workspace .prompt-box')).toHaveCount(1);
 await expect(page.locator('#plan-image-input')).toHaveCount(1);
 await expect(page.locator('#workspace .data-table,#workspace textarea,#p-step8-weeks')).toHaveCount(0);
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

async function planFixture(page){
 const dataUrl=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=1440;c.height=2400;
  const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle='#17324d';ctx.font='bold 54px sans-serif';ctx.fillText('18-week study plan (test)',50,90);
  ctx.font='38px sans-serif';
  for(let i=0;i<18;i++){
   const y=130+i*122;
   ctx.fillStyle=i%2?'#f0f5fa':'#e2edf7';ctx.fillRect(48,y,1344,115);
   ctx.fillStyle='#18334d';ctx.fillText('Week '+String(i+1).padStart(2,'0'),70,y+68);
   ctx.fillText('Observation and record',345,y+68);
   ctx.fillText('Check',1090,y+68);
  }
  return c.toDataURL('image/png');
 });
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
 await expect(page.locator('#plan-image-input')).toHaveCount(1);
 await expect(page.locator('#workspace .data-table')).toHaveCount(0);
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

// End-to-end student flow: only public UI controls, no injection of answers/completed flags.
test('mobile student end-to-end: upload three pictures, gate Exit Ticket, render complete PDF and draft',async({page,browserName},testInfo)=>{
 test.setTimeout(120000);
 const click=async locator=>testInfo.project.use.hasTouch?locator.tap():locator.click();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await click(page.locator('#mode-guided'));
 const field=k=>page.locator('#workspace [oninput*="(\''+k+'\',"]');
 const fill=async data=>{for(const [key,value] of Object.entries(data))await field(key).fill(value)};
 const step=async n=>{
  await expect(page.locator('.step-title')).toContainText(String(n).padStart(2,'0')+'｜');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 };
 const complete=async n=>{
  await click(page.locator('.complete-toggle'));
  await expect(page.locator('#progress-text')).toHaveText('已完成 '+n+' / 10');
 };
 const next=async n=>{await click(page.locator('.step-footer button').last());await step(n)};
 const nav=async n=>{
  if(await page.locator('.mobile-nav-toggle').isVisible()&&!(await page.locator('.nav-item[onclick*="goToStep('+n+')"]').isVisible()))await click(page.locator('.mobile-nav-toggle'));
  await click(page.locator('.nav-item[onclick*="goToStep('+n+')"]'));await step(n);
  await expect.poll(()=>page.evaluate(()=>window.scrollY),{timeout:5000}).toBe(0);
 };
 const checkExitLocked=async()=>{
  const toggle=page.locator('.mobile-nav-toggle');
  const ticket=page.locator('.nav-item[onclick*="goToStep(10)"]');
  const closed=await toggle.isVisible()&&!(await ticket.isVisible());
  if(closed)await click(toggle);
  await expect(ticket).toBeDisabled();
  if(closed)await click(toggle);
 };
 await step(1);await checkExitLocked();await complete(0);
 await expect(page.locator('[oninput^="updateTopicLive"]')).toBeFocused();
 await page.locator('[oninput^="updateTopicLive"]').fill('虛構植物觀察');
 await fill({smartGoal:'18週完成10種植物圖鑑'});
 for(const c of await page.locator('.smart-checks input').all())await c.check();
 await complete(1);await next(2);
 await fill({targetAudience:'虛構高中生',weeklyTime:'每週1小時',deadline:'18週',resources:'手機及校園',deliverable:'10種圖鑑',revisedGoal:'虛構測試：18週完成10種植物的圖鑑'});
 await complete(2);await next(3);
 await fill({known:'我會用手機拍照',unknown:'我不會辨認植物種類'});
 await complete(3);await next(4);
 await fill({selfStart:'起點是拍照',selfIdeas:'觀察、比對、整理成圖鑑',selfEnd:'完成十種圖鑑'});
 await complete(4);await next(5);
 await expect(page.locator('#workspace')).not.toContainText('紅框為尚未完成的必填欄位。資料來源網址、每週備註及個人資料為選填。');
 await expect(page.locator('#sdl-checks')).toContainText('尚缺 1 項');
 await complete(4);await expect(page.locator('#path-image-input')).toBeFocused();
 // A wide PNG exported by a mind-mapping tool.
 const pathImage=await imageFixture(page,'image/png',3200,1200);
 await page.locator('#path-image-input').setInputFiles({name:'路徑圖-測試.png',mimeType:'image/png',buffer:pathImage});
 await expect(page.locator('#path-image-preview')).toBeVisible();
 await expect(page.locator('#sdl-checks')).toContainText('必填內容齊全');
 await complete(5);await next(6);
 await expect(page.locator('#progress-text')).toHaveText('已完成 6 / 10');
 await expect(page.locator('.complete-toggle')).toHaveText('☑ 免填寫，自動完成');
 await expect(page.locator('#workspace input,#workspace textarea,#sdl-checks')).toHaveCount(0);
 await next(7);
 await expect(page.locator('#workspace')).not.toContainText('紅框為尚未完成的必填欄位。資料來源網址、每週備註及個人資料為選填。');
 await expect(page.locator('#workspace input[type=file]')).toHaveCount(1);
 await complete(6);await expect(page.locator('#timeline-image-input')).toBeFocused();
 await page.locator('#timeline-image-input').setInputFiles({name:'無效.jpg',mimeType:'image/jpeg',buffer:Buffer.from('bad')});
 await expect(page.locator('#timeline-image-status')).toContainText('無法讀取圖片');
 await complete(6);
 // A portrait JPEG, similar to a photographed worksheet.
 const timelineImage=await imageFixture(page,'image/jpeg',1800,2800);
 await page.locator('#timeline-image-input').setInputFiles({name:'時間軸-直式手機測試.jpg',mimeType:'image/jpeg',buffer:timelineImage});
 await expect(page.locator('#timeline-image-preview')).toBeVisible();await complete(7);
 await page.reload();await step(7);
 await expect(page.locator('#timeline-image-preview')).toBeVisible();
 await expect(page.locator('#progress-text')).toHaveText('已完成 7 / 10');
 await nav(5);await expect(page.locator('#path-image-preview')).toBeVisible();
 await nav(7);await next(8);
 await expect(page.locator('#workspace .prompt-box')).toHaveCount(1);
 await expect(page.locator('#p-step8')).toContainText('請用 OGSM 檢視我上傳的完整時間軸圖片');
 await expect(page.locator('#workspace input[type=file]')).toHaveCount(1);
 await expect(page.locator('#workspace textarea,#workspace table')).toHaveCount(0);
 await complete(7);await expect(page.locator('#plan-image-input')).toBeFocused();
 await page.locator('#plan-image-input').setInputFiles({name:'18週規劃表-手機測試.png',mimeType:'image/png',buffer:await planFixture(page)});
 await expect(page.locator('#plan-image-preview')).toBeVisible();
 await complete(8);await next(9);
 await fill({reflectLearned:'學會查證辨識',reflectDifficulty:'名稱相似，查詢第二個來源',reflectNext:'增加比較特徵'});
 await checkExitLocked();await complete(9);await next(10);
 await fill({exitLearned:'已學會獨立規劃',exitConfused:'植物辨識的進階問題',exitNext:'下一步補充觀察記錄'});
 await complete(10);

 // The actual export button must prepare the complete print DOM and wait for all three decoded images.
 // The OS-specific print dialog is intercepted in automation; Chromium also produces a real PDF.
 await page.evaluate(()=>{window.print=()=>{window.auditPrint=(window.auditPrint||0)+1;window.auditPrintImages=[...document.querySelectorAll('#print-summary img')].map(i=>({alt:i.alt,w:i.naturalWidth,h:i.naturalHeight}));};});
 await click(page.locator('#workspace button[onclick="printPortfolio()"]'));
 await expect.poll(()=>page.evaluate(()=>window.auditPrint)).toBe(1);
 const images=await page.evaluate(()=>window.auditPrintImages);
 expect(images.map(i=>i.alt)).toEqual(['學習路徑圖','完整時間軸圖','18 週自主學習規劃表']);
 expect(images.every(i=>i.w>0&&i.h>0)).toBe(true);
 const summary=page.locator('#print-summary');
 await expect(summary).not.toContainText('草稿');
 await expect(summary.locator('tbody tr')).toHaveCount(0);
 await expect(summary.locator('.print-path-image')).toHaveCount(3);
 await expect(summary).toContainText('閱讀指引｜本步驟免填寫。');
 await expect(summary).not.toContainText('舊版填寫紀錄：');
 for(const value of ['虛構植物觀察','18週完成10種植物圖鑑','路徑圖-測試.png','時間軸-直式手機測試.jpg','18週規劃表-手機測試.png','已學會獨立規劃','下一步補充觀察記錄'])await expect(summary).toContainText(value);
 if(browserName==='chromium'){
  const pdfPath=testInfo.outputPath('完成實作單.pdf');
  const bytes=await page.pdf({path:pdfPath,format:'A4',printBackground:true,margin:{top:'10mm',right:'10mm',bottom:'10mm',left:'10mm'}});
  const raw=bytes.toString('latin1');
  expect(raw.startsWith('%PDF-')).toBe(true);
  const pageCount=(raw.match(/\/Type\s*\/Page\b/g)||[]).length;
  const imageCount=(raw.match(/\/Subtype\s*\/Image\b/g)||[]).length;
  expect(pageCount).toBeGreaterThanOrEqual(2);expect(imageCount).toBeGreaterThanOrEqual(3);
  expect(bytes.length).toBeGreaterThan(15000);
  // Poppler on the runner permits independent PDF text and embedded-image verification.
  const {execFileSync}=await import('node:child_process');
  try{
   const txt=execFileSync('pdftotext',['-layout',pdfPath,'-'],{encoding:'utf8'}).replace(/\s/g,'');
   for(const v of ['虛構植物觀察','18週規劃表-手機測試.png','已學會獨立規劃','下一步補充觀察記錄'])expect(txt).toContain(v);
   const listed=execFileSync('pdfimages',['-list',pdfPath],{encoding:'utf8'});
   console.log('PDF images:',listed);
   console.log('PDF text extraction verified.');
  }catch(e){if(e.code!=='ENOENT')throw e;console.log('Poppler unavailable: PDF structure and print DOM verified.');}
  console.log(`PDF verified: ${pageCount} pages, ${imageCount} embedded image objects, ${bytes.length} bytes`);
  await testInfo.attach('完成實作單 PDF（虛構資料）',{path:pdfPath,contentType:'application/pdf'});
 }
 const download=page.waitForEvent('download');
 await click(page.locator('.topbar button[onclick="exportJSON()"]'));
 const progressFile=await readFile(await (await download).path());
 const saved=JSON.parse(progressFile.toString()).data;
 expect([saved.pathImage.name,saved.timelineImage.name,saved.planImage.name]).toEqual(['路徑圖-測試.png','時間軸-直式手機測試.jpg','18週規劃表-手機測試.png']);
 expect(new Set([saved.pathImage.dataUrl,saved.timelineImage.dataUrl,saved.planImage.dataUrl]).size).toBe(3);
 await page.reload();await step(10);await expect(page.locator('#progress-text')).toHaveText('已完成 10 / 10');
 await nav(8);await expect(page.locator('#plan-image-preview')).toBeVisible();
 expect(await page.evaluate(()=>[state.data.pathImage.name,state.data.timelineImage.name,state.data.planImage.name])).toEqual(['路徑圖-測試.png','時間軸-直式手機測試.jpg','18週規劃表-手機測試.png']);
 await click(page.getByRole('button',{name:'移除圖片'}));
 expect(await page.evaluate(()=>[state.data.pathImage.name,state.data.timelineImage.name,state.data.planImage])).toEqual(['路徑圖-測試.png','時間軸-直式手機測試.jpg',null]);
 await expect(page.locator('#progress-text')).toHaveText('已完成 8 / 10');
 await checkExitLocked();
 // The same UI must now warn about missing data and offer a draft.
 await page.evaluate(()=>{window.print=()=>{window.auditDraft=true;};});
 await click(page.locator('.topbar button[onclick="printPortfolio()"]'));
 await expect(page.locator('dialog')).toBeVisible();
 await click(page.getByRole('button',{name:'仍然匯出草稿'}));
 await expect.poll(()=>page.evaluate(()=>window.auditDraft)).toBe(true);
 await expect(summary).toContainText('草稿');
 await page.locator('#importFile').setInputFiles({name:'完整進度.json',mimeType:'application/json',buffer:progressFile});
 await expect(page.locator('#progress-text')).toHaveText('已完成 10 / 10');
 expect(await page.evaluate(()=>[state.data.pathImage.name,state.data.timelineImage.name,state.data.planImage.name])).toEqual(['路徑圖-測試.png','時間軸-直式手機測試.jpg','18週規劃表-手機測試.png']);
 expect(errors).toEqual([]);
});

test('step 06 is read-only and automatically passes; legacy notes survive without blocking exports',async({page})=>{
 await page.locator('#mode-free').click();
 const nav=async n=>{
  const toggle=page.locator('.mobile-nav-toggle'), target=page.locator('.nav-item[onclick*="goToStep('+n+')"]');
  if(await toggle.isVisible()&&!(await target.isVisible()))await toggle.click();
  await target.click();
 };
 await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
 // Draft review must never require step 06.
 await page.locator('.topbar button[onclick="printPortfolio()"]').click();
 await expect(page.locator('dialog')).not.toContainText('步驟 6：');
 await page.getByRole('button',{name:'返回',exact:true}).click();
 await nav(6);
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 await expect(page.locator('.step-title')).toHaveText('06｜練習使用 Gemini Notebook');
 await expect(page.locator('.step6-reading ol li')).toHaveText([
  '搜尋的時候可以搜尋目標當作關鍵字',
  '也可以用其它關鍵字找至少兩份資料，看看內容是否符合你的問題。',
  '把資料和你最後決定的時間軸圖加入筆記本，提出問題。點開回答中的引用，回到原文核對。'
 ]);
 await expect(page.locator('.step6-reading p')).toHaveText('提示語：根據我的草圖，整理出相關的參考資料。');
 await expect(page.locator('#workspace input,#workspace textarea,#workspace .prompt-box,#sdl-checks,#workspace .sdl-guide')).toHaveCount(0);
 await expect(page.locator('#workspace button.complete-toggle')).toHaveCount(0);
 await page.locator('.step-footer button').last().click();
 await expect(page.locator('.step-title')).toContainText('07｜');
 await page.reload();await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 // Legacy notes still exist in storage and print, but are not shown in the activity.
 const legacy=await page.evaluate(()=>{
  const d=structuredClone(DEFAULT_STATE);
  d.mode='free';d.currentStep=6;d.completed[6]=false;d.data.researchQuestion='舊版自訂問題';
  d.data.notebookNotes='舊版查證筆記';d.data.sources=[{title:'舊版資料來源',url:''},{title:'',url:''}];
  return JSON.stringify(d);
 });
 await page.locator('#importFile').setInputFiles({name:'舊版.json',mimeType:'application/json',buffer:Buffer.from(legacy)});
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 await expect(page.locator('#workspace')).not.toContainText('舊版自訂問題');
 expect(await page.evaluate(()=>state.data.notebookNotes)).toBe('舊版查證筆記');
 await page.evaluate(()=>{window.print=()=>{window.__printedLegacy=true;};});
 await page.locator('.topbar button[onclick="printPortfolio()"]').click();
 await expect(page.locator('dialog')).not.toContainText('步驟 6：');
 await page.getByRole('button',{name:'仍然匯出草稿'}).click();
 await expect.poll(()=>page.evaluate(()=>window.__printedLegacy)).toBe(true);
 await expect(page.locator('#print-summary')).toContainText('舊版查證筆記');
 await expect(page.locator('#print-summary')).toContainText('閱讀指引｜本步驟免填寫。');
});

test('legacy OGSM and 18-week records remain available, but require a new image',async({page})=>{
 const legacy=await page.evaluate(()=>{
  const old=structuredClone(DEFAULT_STATE);
  delete old.data.planImage;old.mode='free';old.currentStep=8;old.completed[8]=true;
  old.data.ogsmO='舊版自主學習目標';old.data.ogsmFix='舊版修訂理由';
  old.data.weeks18[0].content='舊版第一週任務';old.data.weeks18[17].check='舊版第十八週成果';
  return JSON.stringify(old);
 });
 await page.locator('#importFile').setInputFiles({name:'舊進度.json',mimeType:'application/json',buffer:Buffer.from(legacy)});
 await expect(page.locator('.step-title')).toContainText('08｜');
 await expect(page.locator('#progress-text')).toHaveText('已完成 0 / 10');
 await expect(page.locator('#sdl-checks')).toContainText('尚缺 1 項');
 await expect(page.locator('#workspace textarea,#workspace table,#workspace input[type=text]')).toHaveCount(0);
 await page.getByText('舊版 OGSM 與18週規劃紀錄（僅供參考）',{exact:true}).click();
 await expect(page.locator('#workspace')).toContainText('舊版自主學習目標');
 await expect(page.locator('#workspace')).toContainText('舊版第十八週成果');
 await page.locator('#plan-image-input').setInputFiles({name:'新18週規劃表.png',mimeType:'image/png',buffer:await planFixture(page)});
 await expect(page.locator('#plan-image-preview')).toBeVisible();
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
 await page.evaluate(()=>{window.print=()=>{window.__legacyPlanPrinted=true;};});
 await page.locator('.topbar button[onclick="printPortfolio()"]').click();
 await page.getByRole('button',{name:'仍然匯出草稿'}).click();
 await expect.poll(()=>page.evaluate(()=>window.__legacyPlanPrinted)).toBe(true);
 await expect(page.locator('#print-summary')).toContainText('舊版第十八週成果');
 await expect(page.locator('#print-summary img[alt="18 週自主學習規劃表"]')).toHaveCount(1);
});
