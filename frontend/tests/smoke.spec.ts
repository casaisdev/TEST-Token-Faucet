import { test, expect } from '@playwright/test'

// Without real env vars the app uses a placeholder WalletConnect project id, so
// third-party services (WalletConnect/Reown) answer 4xx. Those failed resource
// loads come from external origins and are not app errors; anything else is.
function isThirdPartyResourceError(text: string, url: string, appOrigin: string) {
  return text.startsWith('Failed to load resource') && url !== '' && !url.startsWith(appOrigin)
}

test('production build loads without console errors and shows the connect wallet button', async ({ page, baseURL }) => {
  const appOrigin = new URL(baseURL!).origin
  const errors: string[] = []
  const ignored: string[] = []
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return
    const url = msg.location().url
    if (isThirdPartyResourceError(msg.text(), url, appOrigin)) ignored.push(`${msg.text()} (${url})`)
    else errors.push(`${msg.text()} (${url})`)
  })
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/')

  await expect(page.getByText('TEST Token Faucet')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Connect your wallet' })).toBeVisible()
  await expect(page.getByRole('banner').getByRole('button', { name: 'Connect Wallet' })).toBeVisible()
  await expect(page.getByRole('main').getByRole('button', { name: 'Connect Wallet' })).toBeVisible()

  await page.waitForLoadState('networkidle')
  if (ignored.length) console.log(`Ignored third-party resource errors:\n${ignored.join('\n')}`)
  expect(errors, `Console errors:\n${errors.join('\n')}`).toEqual([])
})
