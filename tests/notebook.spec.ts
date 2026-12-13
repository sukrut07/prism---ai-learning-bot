import {expect,test} from '@playwright/test';
import {randomUUID} from 'node:crypto';
test('private notebook from source to export and assessment',async({page})=>{
  await page.goto('/workspace');await page.getByRole('button',{name:'Create an account'}).click();
  await page.getByLabel('Username').fill('test_'+randomUUID().slice(0,8));await page.getByLabel('Password').fill('test-prism-password');
  await page.getByRole('button',{name:'Create account',exact:true}).click();await page.getByText('Create DSA demo notebook').click();
  await expect(page.getByRole('heading',{name:'Data Structures & Algorithms (demo)'})).toBeVisible();
  await page.getByLabel('Document ·').setInputFiles({name:'lecture.txt',mimeType:'text/plain',buffer:Buffer.from('Refraction occurs when light enters a different medium.')});
  await page.getByRole('button',{name:'Add source'}).click();await expect(page.getByRole('heading',{name:'lecture.txt'})).toBeVisible();
  await page.getByRole('link',{name:'Tutor & research'}).click();
  await page.getByLabel('Question or topic').fill('Dijkstra');await page.getByRole('button',{name:'Find source passages'}).click();
  await page.getByRole('link',{name:/Page 2/}).click();await expect(page.getByText(/Dijkstra finds shortest paths/).last()).toBeVisible();
  await page.getByRole('link',{name:'Creation studio'}).click();await page.getByRole('button',{name:'Create draft'}).click();
  await page.getByText('Edit and export').click();await page.getByLabel('Heading 1',{exact:true}).fill('Graph paths');await page.getByRole('button',{name:'Save edits'}).click();
  await expect(page.getByRole('button',{name:'Create draft'})).toBeEnabled();
  if(!await page.getByText('Download saved PPTX').isVisible())await page.getByText('Edit and export').click();
  const download=page.waitForEvent('download');await page.getByText('Download saved PPTX').click();expect((await download).suggestedFilename()).toMatch(/\.pptx$/);
  await page.getByRole('link',{name:'Learning GPS'}).click();await page.getByRole('button',{name:'Generate question'}).click();await page.getByLabel('Distance',{exact:true}).fill('99');await page.getByRole('button',{name:'Check answer'}).click();await expect(page.getByText(/Review this concept/)).toBeVisible();
  await page.setViewportSize({width:390,height:844});await page.reload();await expect(page.getByText(/Review this concept/)).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('dashboard notes persist and can be reopened and edited',async({page})=>{
  await page.goto('/login');await page.getByRole('button',{name:'Create an account'}).click();
  await page.getByLabel('Username').fill('note_'+randomUUID().slice(0,8));
  await page.getByLabel('Password').fill('test-prism-password');
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  const title=page.getByLabel('Note title'),body=page.getByLabel('Note text');
  await title.fill('Lecture one');await body.fill('A first idea');
  await page.getByRole('button',{name:'Save note'}).click();await expect(page.getByText('Note saved.')).toBeVisible();
  await page.getByRole('button',{name:'New note'}).click();await title.fill('Lecture two');await body.fill('Second idea');
  await page.getByRole('button',{name:'Save note'}).click();await expect(page.getByText('Note saved.')).toBeVisible();
  await page.reload();await page.getByLabel('Saved notes').selectOption({label:'Lecture one'});
  await expect(body).toHaveValue('A first idea');await body.fill('Revised idea');await page.getByRole('button',{name:'Save note'}).click();
  await expect(page.getByText('Note saved.')).toBeVisible();await page.reload();await expect(body).toHaveValue('Revised idea');
});
