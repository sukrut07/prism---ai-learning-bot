import {expect,test,type Page} from '@playwright/test';
import {randomUUID} from 'node:crypto';
async function enterNotebook(page:Page, name='Study desk'){
  const picker=page.getByRole('dialog',{name:'Open a notebook.'});
  await expect(picker).toBeVisible();
  const existing=picker.getByRole('button',{name:new RegExp('^'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))});
  if(await existing.count())await existing.click();
  else await picker.getByRole('button',{name:'Open Study desk'}).click();
  await expect(picker).toBeHidden();
}
async function openFeature(page:Page, name:string){
  const toggle=page.getByRole('button',{name:/^Features/});
  if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
  await page.getByRole('navigation',{name:'Dashboard features'}).getByRole('button',{name,exact:true}).click();
}
test('private notebook from source to export and assessment',async({page})=>{
  await page.goto('/workspace');await page.getByRole('button',{name:'Create an account'}).click();
  await page.getByLabel('Username').fill('test_'+randomUUID().slice(0,8));await page.getByLabel('Password').fill('test-prism-password');
  await page.getByRole('button',{name:'Create account',exact:true}).click();await page.getByText('Manage notebooks').click();await page.getByText('Create DSA demo notebook').click();
  await expect(page.locator('.desk-title p')).toHaveText('Data Structures & Algorithms (demo)');
  await expect(page.getByRole('navigation',{name:'Dashboard features'}).getByRole('button',{name:/lab|benchmark/i})).toHaveCount(0);
  await openFeature(page,'Import sources');
  await page.getByLabel('Document ·').setInputFiles({name:'lecture.txt',mimeType:'text/plain',buffer:Buffer.from('Refraction occurs when light enters a different medium.')});
  await page.getByRole('button',{name:'Add source'}).click();await expect(page.getByRole('heading',{name:'lecture.txt'})).toBeVisible();

  await openFeature(page,'AI study aid');
  await page.getByLabel('Question or topic').fill('Dijkstra');await page.getByRole('button',{name:'Find source passages'}).click();
  await page.getByRole('link',{name:/Page 2/}).click();await expect(page.getByText(/Dijkstra finds shortest paths/).last()).toBeVisible();
  await openFeature(page,'Creation studio');
  await page.getByRole('button',{name:'Create draft'}).click();
  await page.getByText('Edit and export').click();await page.getByLabel('Heading 1',{exact:true}).fill('Graph paths');await page.getByRole('button',{name:'Save edits'}).click();
  await expect(page.getByRole('button',{name:'Create draft'})).toBeEnabled();
  if(!await page.getByText('Download saved PPTX').isVisible())await page.getByText('Edit and export').click();
  const download=page.waitForEvent('download');await page.getByText('Download saved PPTX').click();expect((await download).suggestedFilename()).toMatch(/\.pptx$/);
  await openFeature(page,'Graph diagnostics');
  await page.getByRole('button',{name:'Generate question'}).click();await page.getByLabel('Distance',{exact:true}).fill('99');await page.getByRole('button',{name:'Check answer'}).click();await expect(page.getByText(/Review this concept/)).toBeVisible();
  await page.setViewportSize({width:390,height:844});await page.reload();await enterNotebook(page,'Data Structures & Algorithms (demo)');await expect(page.getByText(/Review this concept/)).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('dashboard notes persist and can be reopened and edited',async({page})=>{
  await page.goto('/login');await page.getByRole('button',{name:'Create an account'}).click();
  await page.getByLabel('Username').fill('note_'+randomUUID().slice(0,8));
  await page.getByLabel('Password').fill('test-prism-password');
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  await enterNotebook(page);await openFeature(page,'Notetaker');
  const title=page.getByLabel('Note title'),body=page.getByLabel('Note text');
  await page.getByRole('button',{name:/^Features/}).click();
  await expect(page.getByRole('navigation',{name:'Dashboard features'})).toBeHidden();
  await title.fill('Lecture one');await body.fill('A first idea');
  await page.getByRole('button',{name:'Save note'}).click();await expect(page.getByText('Note saved.')).toBeVisible();
  await page.getByRole('button',{name:'New note'}).click();await title.fill('Lecture two');await body.fill('Second idea');
  await page.getByRole('button',{name:'Save note'}).click();await expect(page.getByText('Note saved.')).toBeVisible();
  await page.reload();await enterNotebook(page);await page.getByLabel('Saved notes').selectOption({label:'Lecture one'});
  await expect(body).toHaveValue('A first idea');await body.fill('Revised idea');await page.getByRole('button',{name:'Save note'}).click();
  await expect(page.getByText('Note saved.')).toBeVisible();await page.reload();await enterNotebook(page);await expect(body).toHaveValue('Revised idea');
});

test('dashboard timer, roadmap and classroom work inline',async({page})=>{
  await page.goto('/login');await page.getByRole('button',{name:'Create an account'}).click();
  await page.getByLabel('Username').fill('desk_'+randomUUID().slice(0,8));await page.getByLabel('Password').fill('test-prism-password');
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  await enterNotebook(page);await openFeature(page,'Roadmap creator');
  await page.getByLabel('Learning goal').fill('Graph theory');
  await page.getByLabel('Topics in study order').fill('Vertices\nEdges');
  await page.getByRole('button',{name:'Create roadmap'}).click();
  await expect(page.getByRole('heading',{name:'Graph theory'})).toBeVisible();
  await openFeature(page,'Study timer');
  await page.getByLabel('Timer mode').selectOption('Stopwatch');
  await page.getByRole('button',{name:'Start',exact:true}).click();
  await expect(page.getByRole('timer')).not.toHaveText('00:00');
  await page.reload();await enterNotebook(page);await expect(page.getByRole('button',{name:'Pause',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await openFeature(page,'Classrooms & Meet');
  await page.getByLabel('Classroom name').fill('Friday study');
  await page.getByRole('button',{name:'Create classroom'}).click();
  await expect(page.getByRole('heading',{name:'Friday study'})).toBeVisible();
  await page.getByText('Manage Google Meet').click();await page.getByLabel('Google Meet link').fill('https://meet.google.com/abc-defg-hij');
  await page.getByRole('button',{name:'Save meeting link'}).click();
  await expect(page.getByRole('link',{name:'Join Google Meet'})).toHaveAttribute('href','https://meet.google.com/abc-defg-hij');
  expect(new URL(page.url()).pathname).toBe('/workspace');
});
