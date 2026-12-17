import { visit } from './navigation';
import {expect,test,type Page} from '@playwright/test';
import {randomUUID} from 'node:crypto';
async function enterNotebook(page:Page){
  await page.getByRole('button',{name:'Open Study desk',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Study desk',exact:true})).toBeVisible();
}
async function openFeature(page:Page, name:string){
  const toggle=page.getByRole('button',{name:/^Features/});
  if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
  await page.getByRole('navigation',{name:'Dashboard features'}).getByRole('button',{name,exact:true}).click();
}
test('private notebook from source to export and assessment',async({page})=>{
  await page.goto('/workspace');await page.getByRole('button',{name:'Create an account'}).click();
  await page.getByLabel('Username').fill('test_'+randomUUID().slice(0,8));await page.getByLabel('Password').fill('test-prism-password');
  await page.getByRole('button',{name:'Create account',exact:true}).click();await visit(page,'AI Academy');
  await page.getByRole('button',{name:/Explore sample notebook/}).click();
  await expect(page.locator('.desk-title h1')).toHaveText('Graph Algorithms');
  await expect(page.getByRole('navigation',{name:'Dashboard features'}).getByRole('button',{name:/benchmark/i})).toHaveCount(0);
  await openFeature(page,'Import sources');
  await page.getByLabel('Document ·').setInputFiles({name:'lecture.txt',mimeType:'text/plain',buffer:Buffer.from('Refraction occurs when light enters a different medium.')});
  await page.getByRole('button',{name:'Add source'}).click();await expect(page.getByRole('heading',{name:'lecture.txt'})).toBeVisible();

  await openFeature(page,'AI study aid');
  const tools = page.locator('nav details[aria-label="AI tools"]');
  const prompt = page.getByLabel('Question or topic');
  await expect(tools.locator('.rail-item')).toHaveCount(10);
  const input = await prompt.boundingBox();
  expect((await tools.boundingBox())!.x).toBeLessThan(input!.x);
  await prompt.fill('Dijkstra');
  await tools.getByRole('button', { name: 'Run code in isolation', exact: true }).press('Enter');
  await expect(page.getByLabel('Standard input')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  const picker = page.getByRole('combobox', { name: 'AI tool' });
  await expect(picker).toHaveValue('execute');
  await expect(picker.locator('option')).toHaveCount(10);
  await picker.selectOption('passages');
  await expect(prompt).toHaveValue('Dijkstra');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({width:1280,height:720});
  await expect(tools.locator('[aria-current=page]')).toHaveText('Find source passages');
  await page.locator('form').getByRole('button',{name:'Find source passages',exact:true}).click();
  await page.getByRole('link',{name:/Page 2/}).first().click();await expect(page.locator('.record details[open]').getByText(/Dijkstra finds shortest paths/)).toBeVisible();
  await openFeature(page,'Creation studio');
  await page.getByRole('combobox',{name:'Source',exact:true}).selectOption({label:'lecture.txt'});
  await page.getByRole('button',{name:'Create draft'}).click();
  const draft=page.locator('.record').filter({hasText:'lecture.txt'});
  await draft.getByText('Edit and export').click();await draft.getByLabel('Heading 1',{exact:true}).fill('Graph paths');await draft.getByRole('button',{name:'Save edits'}).click();
  await expect(page.getByRole('button',{name:'Create draft'})).toBeEnabled();
  if(!await draft.getByText('Download saved PPTX').isVisible())await draft.getByText('Edit and export').click();
  const download=page.waitForEvent('download');await draft.getByText('Download saved PPTX').click();expect((await download).suggestedFilename()).toMatch(/\.pptx$/);
  await openFeature(page,'Graph diagnostics');
  await page.getByRole('button',{name:'Generate question'}).click();await page.getByLabel('Distance',{exact:true}).fill('99');await page.getByRole('button',{name:'Check answer'}).click();await expect(page.getByText(/Review this concept/)).toBeVisible();
  await page.setViewportSize({width:390,height:844});await page.reload();await expect(page.getByText(/Review this concept/)).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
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
  await page.reload();await page.getByLabel('Saved notes').selectOption({label:'Lecture one'});
  await expect(body).toHaveValue('A first idea');await body.fill('Revised idea');await page.getByRole('button',{name:'Save note'}).click();
  await expect(page.getByText('Note saved.')).toBeVisible();await page.reload();await expect(body).toHaveValue('Revised idea');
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
  await page.getByLabel('Timer mode').selectOption('Countdown');
  await expect(page.getByRole('timer')).toHaveText('10:00');
  // The panel translates on entry. Read both rectangles during the same animation frame.
  const fields = page.getByLabel('Timer mode').or(page.getByLabel('Minutes', { exact: true }));
  await expect(fields).toHaveCount(2);
  const [modeTop, minutesTop] = await fields.evaluateAll(elements =>
    elements.map(element => element.getBoundingClientRect().top),
  );
  expect(minutesTop).toEqual(modeTop);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('button',{name:'Features',exact:true})).toHaveAttribute('aria-controls','feature-dialog');
  const reset = await page.getByRole('button', { name: 'Reset', exact: true }).boundingBox();
  const history = await page.getByRole('heading', { name: 'Focus history' }).boundingBox();
  expect(history!.y).toBeGreaterThan(reset!.y + reset!.height + 12);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByLabel('Timer mode').selectOption('Stopwatch');
  await page.getByRole('button',{name:'Start',exact:true}).click();
  await expect(page.getByRole('timer')).not.toHaveText('00:00');
  await page.reload();await expect(page.getByRole('button',{name:'Pause',exact:true})).toBeVisible();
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

test('create a notebook directly from the picker and find it again', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill('book_' + randomUUID().slice(0, 8));
  await page.getByLabel('Password').fill('test-prism-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByRole('button', { name: 'Notebook', exact: true }).click();

  const picker = page.getByRole('dialog');
  const create = picker.getByRole('button', { name: 'Create notebook', exact: true });
  const search = picker.getByRole('searchbox');
  await expect(create).toBeVisible();
  await search.fill('Discrete mathematics');
  await create.click();
  const title = picker.getByLabel('Notebook name');
  await expect(title).toBeFocused();
  await expect(title).toHaveValue('Discrete mathematics');
  await page.keyboard.press('Escape');
  await expect(search).toHaveValue('Discrete mathematics');
  await create.click();
  await title.fill('   ');
  await create.click();
  await expect(title).toBeVisible();
  await title.fill('  Graph theory  ');
  await create.click();
  await expect(picker).toBeHidden();
  await expect(page.locator('.desk-title h1')).toHaveText('Graph theory');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.getByRole('button', { name: /Switch notebook/ }).click();
  await expect(picker.getByRole('button', { name: 'Graph theory' })).toBeVisible();
  await expect(create).toBeInViewport();
  await create.click();
  await picker.getByRole('button', { name: 'Cancel' }).click();
  await expect(search).toBeFocused();
});
