import { test, expect } from '@playwright/test'

test('Apex loads the GLB, changes paint and orbits on desktop and mobile', async ({ page, baseURL }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
  await page.setViewportSize({ width: 960, height: 600 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const asset = page.waitForResponse(response => response.url().endsWith('/apex/apex.glb'), { timeout: 60000 })
  await page.goto(new URL('./apex/', baseURL).href)
  expect((await (await asset).body()).subarray(0, 4).toString()).toBe('glTF')
  await expect(page.locator('body')).toHaveClass(/\bready\b/, { timeout: 90000 })
  await expect(page.locator('#fallback')).toBeHidden()
  const button = name => page.getByRole('button', { name, exact: true })
  // Restrict the visual comparisons to the car. Toolbars and labels stay outside the crop.
  let clip = { x: 170, y: 210, width: 620, height: 180 }
  const frame = () => page.screenshot({ clip })
  const changed = async (previous, action) => {
    await action()
    await expect.poll(async () => !(await frame()).equals(previous), { timeout: 30000 }).toBe(true)
  }
  await changed(await frame(), () => button('Racing red').click())
  await expect(page.locator('#paint')).toHaveText('Racing red')
  await changed(await frame(), () => button('Front').click())
  await expect(button('Front')).toHaveAttribute('aria-pressed', 'true')
  await changed(await frame(), () => button('Side').click())
  await button('Auto rotate').click()
  await expect(button('Auto rotate')).toHaveAttribute('aria-pressed', 'true')
  const turning = await frame()
  await expect.poll(async () => !(await frame()).equals(turning), { timeout: 30000 }).toBe(true)
  await button('Reset view').click()
  await expect(button('Auto rotate')).toHaveAttribute('aria-pressed', 'false')
  await page.setViewportSize({ width: 393, height: 852 })
  await expect(button('Top')).toBeInViewport()
  await expect(button('Ice silver')).toBeInViewport()
  await expect(button('Auto rotate')).toBeInViewport()
  clip = { x: 50, y: 315, width: 295, height: 115 }
  await changed(await frame(), () => button('Top').click())
  await expect(button('Top')).toHaveAttribute('aria-pressed', 'true')
  await changed(await frame(), async () => {
    await page.mouse.move(190, 375)
    await page.mouse.down()
    await page.mouse.move(255, 425, { steps: 3 })
    await page.mouse.up()
  })
  await expect(button('Top')).toHaveAttribute('aria-pressed', 'false')
  await button('Details').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('link', { name: /Download GLB/ })).toHaveAttribute('href', './apex.glb')
  expect(errors).toEqual([])
})
