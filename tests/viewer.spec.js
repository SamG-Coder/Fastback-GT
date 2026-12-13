import {test,expect} from '@playwright/test'
import {createHash} from 'node:crypto'

test('the live 3D canvas responds to the viewer controls', async ({page,baseURL})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('response',r=>{ if(!r.ok() && r.status()>=400) errors.push(r.status()+' '+r.url()) })
  const glb=page.waitForResponse(r=>r.url().endsWith('/fastback.glb'),{timeout:60000})
  await page.goto(baseURL)
  const model=await glb
  expect((await model.body()).subarray(0,4).toString()).toBe('glTF')
  await expect(page.locator('body')).toHaveClass('ready',{timeout:45000})
  await expect(page.locator('#fallback')).toBeHidden()
  const frame=async()=>{
    // Compare just the 3D subject, away from buttons and labels.
    const crop=await page.screenshot({clip:{x:160,y:250,width:1000,height:380}})
    return createHash('sha256').update(crop).digest('hex')
  }
  const front=await frame()
  const button=label=>page.getByRole('button',{name:label,exact:true})
  const change=async (label,previous)=>{
    await button(label).click()
    await expect.poll(frame,{timeout:30000,message:'Rendered model changed after '+label}).not.toEqual(previous)
  }
  await change('Garnet red',front)
  await expect(page.locator('#finish-name')).toHaveText('Garnet red')
  const red=await frame()
  await change('Doors',red)
  await page.waitForTimeout(1100)
  await expect(button('Doors')).toHaveAttribute('aria-pressed','true')
  await change('Rear ¾',await frame())
  await page.waitForTimeout(950)
  await button('Auto rotate').click()
  const turning=await frame()
  await expect.poll(frame,{timeout:30000}).not.toEqual(turning)
  await button('Auto rotate').click()
  await page.emulateMedia({reducedMotion:'reduce'})
  for(const label of ['Top','Side','Zoom in','Zoom out','Reset view']) await change(label,await frame())
  await page.mouse.move(600,430)
  await page.mouse.down()
  await page.mouse.move(700,405,{steps:5})
  await page.mouse.up()
  await expect(button('Front ¾')).toHaveAttribute('aria-pressed','false')
  await page.keyboard.press('Home')
  await expect(button('Front ¾')).toHaveAttribute('aria-pressed','true')
  if(await button('Fullscreen').isVisible()){
    await button('Fullscreen').click()
    await expect(button('Exit fullscreen')).toBeVisible()
    await button('Exit fullscreen').click()
  }
  await button('Build notes').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  for(const angle of ['Front','Rear']) {
    await button(angle).click()
    await expect.poll(()=>page.locator('dialog img').evaluateAll(ims=>ims.map(i=>i.naturalWidth)),{timeout:25000}).toEqual([1774,3200])
  }
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  for (const [width,height] of [[844,390],[393,852],[320,640]]) {
    await page.setViewportSize({width,height})
    await expect(button('Top')).toBeInViewport()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  expect(errors).toEqual([])
})
test('the fallback labels its static render when WebGL is unavailable',async({page,baseURL})=>{
  await page.addInitScript(()=> { HTMLCanvasElement.prototype.getContext=()=>null })
  await page.goto(baseURL)
  await expect(page.locator('#fallback')).toBeVisible()
  await expect.poll(()=>page.locator('#fallback img').evaluate(i=>i.naturalWidth),{timeout:20000}).toBe(3200)
  await expect(page.locator('.angles')).toBeHidden()
})
