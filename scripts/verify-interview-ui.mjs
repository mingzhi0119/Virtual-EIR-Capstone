// Real Chromium and FastAPI/SQLite, with an in-process HTTP transport for offline checks.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { chromium } from '../apps/goat/frontend/node_modules/playwright/index.mjs'

const bridge = String.raw`
import base64, json, sys, tempfile
from pathlib import Path
from fastapi.testclient import TestClient
from eir.app import create_app
from eir.store import Store
class OfflineModel:
    async def models(self): return ["offline-fixture"]
    async def reply(self, *, request, instructions, **kwargs):
        assert request.mode == "interview" and "one tailored follow-up" in instructions
        assert "USD 24" in request.message
        return "What spend and how many paying customers produced the USD 24 estimate?"
with tempfile.TemporaryDirectory() as directory:
    app = create_app(store=Store(Path(directory)/"test.sqlite"), goat=OfflineModel())
    with TestClient(app) as client:
        for line in sys.stdin:
            item = json.loads(line)
            response = client.request(item["method"], item["path"], content=item["body"], headers={"content-type":"application/json"})
            print(json.dumps(dict(id=item["id"], status=response.status_code, contentType=response.headers.get("content-type"), body=base64.b64encode(response.content).decode())), flush=True)
`
const backend = spawn('apps/goat/.venv/Scripts/python.exe', ['-X', 'utf8', '-u', '-c', bridge], { stdio: ['pipe', 'pipe', 'inherit'], windowsHide: true })
const calls = new Map()
let serial = 0, browser
createInterface({ input: backend.stdout }).on('line', line => {
  const { id, body, ...response } = JSON.parse(line)
  calls.get(id)?.({ ...response, body: Buffer.from(body, 'base64') })
  calls.delete(id)
})
function request(method, path, body = null) {
  const id = ++serial
  return new Promise(resolve => {
    calls.set(id, resolve)
    backend.stdin.write(JSON.stringify({ id, method, path, body }) + '\n')
  })
}
try {
  browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  let rejectSave = false
  await page.route('http://eir.test/**', async route => {
    const req = route.request(), url = new URL(req.url())
    if (rejectSave && req.method() === 'PUT' && url.pathname.endsWith('/interview')) {
      rejectSave = false
      await route.fulfill({ status: 409, contentType: 'application/json', body: '{"detail":"Workspace changed."}' })
    } else await route.fulfill(await request(req.method(), url.pathname + url.search, req.postData()))
  })
  await page.goto('http://eir.test/')
  await page.locator('#new').click()
  await page.locator('#open-interview').click()
  const body = page.locator('#interview-body')
  const btn = title => body.getByRole('button', { name: title, exact: true })
  const fill = (key, text) => page.locator('[data-answer="' + key + '"]').fill(text)
  const select = id => page.locator('#interview-topic').selectOption(id)
  await fill('background', 'Fictional founder at a student cafe')
  rejectSave = true
  await btn('Save topic').click()
  await page.waitForFunction(() => document.querySelector('#workspace-status').textContent.includes('Workspace changed'))
  assert.equal(await page.locator('[data-answer="background"]').inputValue(), 'Fictional founder at a student cafe')
  await btn('Save & continue').click()
  await page.locator('[data-answer="concept"]').waitFor()
  await page.reload()
  await page.locator('#open-interview').click()
  await page.locator('[data-answer="concept"]').waitFor()
  await select('economics')
  await page.locator('[data-basis="cac"]').selectOption('estimate')
  await fill('cac', 'USD 24 per new paying customer')
  await page.locator('[data-basis="churn"]').selectOption('unknown')
  await btn('Save topic').click()
  await page.waitForFunction(() => document.querySelector('#interview-count').textContent.includes('3 recorded'))
  await btn('Review interview report').click()
  const report = await body.locator('pre').innerText()
  assert.match(report, /3\/48 recorded, 45 unanswered, 1 unknown, 1 estimated/)
  assert.match(report, /\[estimate\] USD 24/)
  const download = page.waitForEvent('download')
  await btn('Download reviewed interview').click()
  assert.equal((await download).suggestedFilename(), 'Virtual-EIR-Interview.txt')
  const fits = () => page.locator('#workspace-panel').evaluate(el => el.scrollWidth <= el.clientWidth + 1)
  assert.ok(await fits(), 'mobile dialog fits')
  await page.setViewportSize({ width: 1440, height: 900 })
  assert.ok(await fits(), 'desktop dialog fits')
  await page.locator('[data-answer="cac"]').locator('..').locator('..').getByText('Discuss with coach').click()
  assert.match(await page.locator('#message').inputValue(), /Estimate.*USD 24/)
  assert.equal(await page.locator('#workspace-panel').evaluate(el => el.open), false)
  await page.locator('#send').click()
  await page.getByText('What spend and how many paying customers produced the USD 24 estimate?', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log('PASS: create, open before plan, retain failed edit, save, resume after reload, estimate and unknown, report and download, coach handoff, mobile and desktop widths.')
} finally {
  await browser?.close()
  backend.stdin.end()
}
