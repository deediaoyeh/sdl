import { test, expect } from '@playwright/test';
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
test('draft export and independent Exit Ticket',async({page})=>{
 await page.evaluate(()=>{window.print=()=>{window.__printed=true;};});
 await page.locator('.topbar button[onclick="printPortfolio()"]').click();
 await expect(page.locator('dialog')).toBeVisible();
 await page.getByRole('button',{name:'仍然匯出草稿'}).click();
 expect(await page.evaluate(()=>window.__printed)).toBe(true);
 await expect(page.locator('#print-summary')).toContainText('草稿');
 if(await page.locator('.mobile-nav-toggle').isVisible()) await page.locator('.mobile-nav-toggle').click();
 await page.locator('.nav-item[onclick*="goToStep(10)"]').click();
 await expect(page.locator('.step-title')).toContainText('EXIT TICKET');
 await expect(page.locator('.prompt-box')).toHaveCount(0);
 for(const c of await page.locator('#workspace textarea').all()) await c.fill('虛構學生獨立反思');
 await page.locator('.complete-toggle').click();
 await expect(page.locator('#progress-text')).toHaveText('已完成 1 / 10');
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
