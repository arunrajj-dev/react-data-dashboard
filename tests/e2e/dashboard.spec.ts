import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mkdir, writeFile } from 'node:fs/promises'
test('validates the real API and returns bounded filtered pages', async ({
  request,
}) => {
  const response = await request.get(
    '/api/bookings?page=2&pageSize=10&providerId=p1&status=completed&sortBy=amountMinor&sortOrder=asc',
  )
  expect(response.ok()).toBe(true)
  const page = await response.json()
  expect(page.pagination).toMatchObject({ page: 2, pageSize: 10 })
  expect(page.pagination.total).toBeGreaterThan(20)
  expect(page.data).toHaveLength(10)
  const amounts = page.data.map(
    (row: { amountMinor: number }) => row.amountMinor,
  )
  expect(amounts).toEqual(amounts.toSorted((a: number, b: number) => a - b))
  for (const row of page.data)
    expect(row).toMatchObject({
      providerId: 'p1',
      status: 'completed',
      currency: 'INR',
    })
  for (const url of [
    '/api/bookings?page=0',
    '/api/bookings?page=1&page=2',
    '/api/bookings?unknown=1',
    '/api/dashboard/trends?range=31',
  ]) {
    const invalid = await request.get(url)
    expect(invalid.status()).toBe(400)
    expect(await invalid.json()).toMatchObject({
      error: { message: expect.any(String) },
    })
  }
  const oversized = await request.patch('/api/bookings/b1', {
    data: { status: 'x'.repeat(5000) },
  })
  expect(oversized.status()).toBe(413)
  expect((await request.get('/api/bookings/b100000')).status()).toBe(404)
})
test('renders accurate totals, sorts, pages and restores history', async ({
  page,
}) => {
  await page.goto('/dashboard')
  await expect(
    page
      .getByRole('region', { name: 'Booking summary' })
      .getByText('10,000', { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('table', { name: 'Service bookings' }).locator('tbody tr'),
  ).toHaveCount(20)
  await page.getByRole('button', { name: 'Amount', exact: true }).click()
  await expect(
    page.getByRole('columnheader', { name: 'Amount' }),
  ).toHaveAttribute('aria-sort', 'ascending')
  await page.getByRole('button', { name: 'Amount', exact: true }).click()
  await expect(
    page.getByRole('columnheader', { name: 'Amount' }),
  ).toHaveAttribute('aria-sort', 'descending')
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page).toHaveURL(/page=2/)
  await expect(page.getByText('Page 2 of 500')).toBeVisible()
  await page
    .getByRole('combobox', { name: 'Status', exact: true })
    .selectOption('confirmed')
  await expect(page).toHaveURL(/status=confirmed/)
  await expect(
    page.getByRole('button', { name: 'Previous page' }),
  ).toBeDisabled()
  await expect(page.locator('tbody .badge').first()).toHaveText('Confirmed')
  await page.goBack()
  await expect(page.getByText('Page 2 of 500')).toBeVisible()
  await page.goForward()
  await expect(
    page.getByRole('combobox', { name: 'Status', exact: true }),
  ).toHaveValue('confirmed')
  await page.reload()
  await expect(
    page.getByRole('combobox', { name: 'Status', exact: true }),
  ).toHaveValue('confirmed')
  await page.getByRole('combobox', { name: 'Rows per page' }).selectOption('10')
  await expect(page.locator('.bookings tbody tr')).toHaveCount(10)
  await page.getByRole('button', { name: 'Last page' }).click()
  await expect(page.getByRole('button', { name: 'First page' })).toBeEnabled()
  await page.getByRole('button', { name: 'First page' }).click()
  await expect(
    page.getByRole('button', { name: 'Previous page' }),
  ).toBeDisabled()
})
test('combines provider and dates, toggles columns and selects bookings', async ({
  page,
}) => {
  await page.goto('/dashboard')
  await page
    .getByRole('combobox', { name: 'Provider', exact: true })
    .selectOption('p1')
  await page.getByLabel('From date').fill('2026-11-28')
  await page.getByLabel('To date').fill('2026-11-28')
  await expect(page.locator('.bookings tbody tr').first()).toContainText(
    'Apex Auto Care',
  )
  await expect(page.locator('.bookings tbody tr').first()).toContainText(
    '28 Nov 2026',
  )
  await page.getByText('Columns', { exact: true }).click()
  await page.getByRole('checkbox', { name: 'Service', exact: true }).check()
  await expect(
    page.getByRole('columnheader', { name: 'Service', exact: true }),
  ).toBeVisible()
  await page.getByRole('checkbox', { name: 'Select current page' }).check()
  await expect(page.getByText(/\d+ selected/)).toBeVisible()
  await page.getByRole('button', { name: 'Clear selection' }).click()
  await expect(
    page.getByRole('checkbox', { name: 'Select current page' }),
  ).not.toBeChecked()
})
test('debounces search into one list request and recovers from no results', async ({
  page,
}, info) => {
  let requests = 0
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.pathname === '/api/bookings' && url.searchParams.has('search'))
      requests++
  })
  await page.goto('/dashboard')
  const search = page.getByRole('textbox', { name: 'Search bookings' })
  await search.fill('SL-')
  await search.fill('SL-100')
  await search.fill('SL-10001')
  await expect(page.locator('.bookings tbody tr')).toHaveCount(1)
  await expect(search).toBeFocused()
  expect(requests).toBe(1)
  await info.attach('debounced-search-count', {
    body: String(requests),
    contentType: 'text/plain',
  })
  await search.fill('nothing matches this')
  await expect(page.getByText('No bookings match these filters.')).toBeVisible()
  await search.clear()
  await expect(page.locator('.bookings tbody tr')).toHaveCount(20)
})
test('opens by keyboard, restores focus and persists a mutation through the API', async ({
  page,
  request,
}) => {
  await page.goto('/dashboard?search=SL-10001')
  const row = page.getByRole('button', { name: 'SL-10001' })
  await row.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(row).toBeFocused()
  const original = (await (await request.get('/api/bookings/b1')).json()).status
  const next = original === 'completed' ? 'pending' : 'completed'
  try {
    await row.click()
    await dialog.getByLabel('Change status').selectOption(next)
    await dialog.getByRole('button', { name: 'Save status' }).click()
    await expect(dialog.getByText('Booking status updated.')).toBeVisible()
    expect((await (await request.get('/api/bookings/b1')).json()).status).toBe(
      next,
    )
    await dialog.getByRole('button', { name: 'Close booking details' }).click()
    await expect(page.locator('.bookings .badge')).toHaveText(
      next === 'pending' ? 'Pending' : 'Completed',
    )
  } finally {
    await request.patch('/api/bookings/b1', { data: { status: original } })
  }
})
test('supports mobile navigation, theme persistence and horizontal table scrolling', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/dashboard')
  const menu = page.getByRole('button', { name: 'Toggle navigation' })
  await expect(page.getByRole('navigation')).toBeHidden()
  await menu.click()
  await expect(page.getByRole('navigation')).toBeVisible()
  await page.getByRole('link', { name: 'Bookings', exact: true }).click()
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(
    page.getByRole('region', { name: 'Scrollable bookings table' }),
  ).toBeVisible()
  expect(
    await page
      .getByRole('region', { name: 'Scrollable bookings table' })
      .evaluate((el) => el.scrollWidth > el.clientWidth),
  ).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  )
  await page.getByRole('button', { name: 'Use dark theme' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})
test('windows 10,000 records and scrolls to the last item', async ({
  page,
}, info) => {
  await page.goto('/lab')
  const viewport = page.getByRole('region', {
    name: 'Scrollable synthetic records',
  })
  await expect(
    viewport.getByText('Synthetic record 1', { exact: true }),
  ).toBeVisible()
  const mounted = await viewport.getByRole('listitem').count()
  expect(mounted).toBeLessThan(30)
  await viewport.evaluate((el) => (el.scrollTop = el.scrollHeight))
  await expect(
    viewport.getByText('Synthetic record 10000', { exact: true }),
  ).toBeVisible()
  await page.getByLabel('Virtualize rows').uncheck()
  await expect(viewport.getByRole('listitem')).toHaveCount(10000)
  await info.attach('mounted-row-comparison', {
    body: mounted + ' windowed / 10000 unwindowed',
    contentType: 'text/plain',
  })
  if (process.env.CAPTURE_DASHBOARD)
    console.log('Mounted rows:', mounted, 'windowed / 10000 unwindowed')
})
test('checks automated accessibility and captures real desktop and mobile screenshots', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1050 })
  await page.goto('/dashboard')
  await expect(
    page.getByRole('table', { name: 'Service bookings' }),
  ).toBeVisible()
  await expect(page.getByText('View daily figures')).toBeVisible()
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
    ).violations,
  ).toEqual([])
  if (process.env.CAPTURE_DASHBOARD) {
    await mkdir('docs/screenshots', { recursive: true })
    await page.screenshot({
      path: 'docs/screenshots/dashboard-desktop.png',
      animations: 'disabled',
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Use dark theme' }).click()
    await page.screenshot({
      path: 'docs/screenshots/dashboard-mobile.png',
      animations: 'disabled',
      fullPage: true,
    })
  }
})
test('measures React development profiler commits when a dev server is supplied', async ({
  page,
}, info) => {
  const url = process.env.DASHBOARD_DEV_URL
  test.skip(!url, 'Requires a separate Vite development server')
  await page.goto(url + '/lab')
  await expect(page.getByText(/mounted of 10,000/)).toBeVisible()
  const rows = page.getByRole('table').locator('tbody tr')
  const samples: Record<string, string[]> = {}
  for (const memoized of [true, false]) {
    await page.getByLabel('Memoize list').setChecked(memoized)
    for (let i = 0; i < 5; i++)
      await page.getByRole('button', { name: /Update parent/ }).click()
    await page.getByRole('button', { name: 'Read profiler samples' }).click()
    samples[String(memoized)] = await Promise.all(
      (await rows.all())
        .slice(-5)
        .map((row) => row.getByRole('cell').nth(1).innerText()),
    )
    expect(samples[String(memoized)]).toHaveLength(5)
  }
  await info.attach('profiler-samples', {
    body: JSON.stringify(samples),
    contentType: 'application/json',
  })
  if (process.env.CAPTURE_DASHBOARD)
    await writeFile(
      'test-results/profiler.json',
      JSON.stringify(samples, null, 2),
    )
})
