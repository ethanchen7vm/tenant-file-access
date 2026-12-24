import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openService } from './service.mjs'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
test('Recheck tenant membership on each list, upload and download', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vm-service-'))
  const path = join(dir, 'test.sqlite')
  let s = openService(path)
  const { run } = s
  try {
    const reviewer = { user: 'review' }
    const { id } = run(reviewer).docs[0]
    assert.ok(run({ ...reviewer, action: 'file', id }).data)
    assert.throws(() => run({ action: 'file', user: 'south', id }), /Access denied/)
    assert.equal(run({ user: 'guest' }).docs.length, 0)
    assert.throws(() => run({ ...reviewer, action: 'toggle' }), /Admin/)
    run({ action: 'toggle', user: 'owner' })
    assert.equal(run(reviewer).docs.length, 0)
    assert.throws(() => run({ ...reviewer, action: 'file', id }), /Access denied/)
    run({ action: 'toggle', user: 'owner' })
    assert.ok(run({ ...reviewer, action: 'file', id }).data)
    const upload = {
      action: 'upload',
      title: 'Sample.txt',
      data: Buffer.from('Test').toString('base64'),
    }
    assert.throws(() => run({ ...reviewer, ...upload }), /Read only/)
    const latest = run({ user: 'owner', ...upload }).docs[0]
    assert.equal(run({ ...reviewer, action: 'file', id: latest.id }).data, upload.data)
  } finally {
    s.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
