import { DatabaseSync } from 'node:sqlite'

/** Open one isolated local lab. Identities and events are synthetic. */
export function openService(path = ':memory:') {
  const db = new DatabaseSync(path)
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;')
  const get = (sql, ...args) => db.prepare(sql).get(...args)
  const all = (sql, ...args) => db.prepare(sql).all(...args)
  const write = (sql, ...args) => db.prepare(sql).run(...args)
  const fail = (message, status = 400) => {
    throw Object.assign(new Error(message), { status })
  }
  function transaction(work) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const value = work()
      db.exec('COMMIT')
      return value
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  db.exec(`CREATE TABLE IF NOT EXISTS files(id INTEGER PRIMARY KEY,org TEXT,title TEXT,body BLOB);
CREATE TABLE IF NOT EXISTS reviewers(id INTEGER PRIMARY KEY,revoked INTEGER);
INSERT OR IGNORE INTO reviewers VALUES(1,0)`)
  const identities = {
    owner: ['North', 'Admin'],
    review: ['North', 'Reviewer'],
    south: ['South', 'Admin'],
    guest: ['', 'Guest'],
  }
  if (!get('SELECT count(*) n FROM files').n) {
    transaction(() =>
      ['North', 'South'].forEach((org) =>
        ['Proposal', 'Brief', 'Sketch', 'Scope', 'Schedule', 'Delivery'].forEach((t) =>
          write(
            'INSERT INTO files(org,title,body) VALUES(?,?,?)',
            org,
            t + '-Q4.txt',
            Buffer.from(org + ' / Sample ' + t),
          ),
        ),
      ),
    )
  }
  function run({ user = 'guest', action = '', id, title, data }) {
    if (!Object.hasOwn(identities, user)) fail('Unknown sample identity', 403)
    const [org, role] = identities[user]
    if (action === 'toggle') {
      if (user !== 'owner') fail('Admin only', 403)
      write('UPDATE reviewers SET revoked=1-revoked WHERE id=1')
    }
    // Re-read membership on every list and download, including existing links.
    const revoked = get('SELECT revoked FROM reviewers WHERE id=1').revoked
    const allowed = !!org && !(user === 'review' && revoked)
    if (action === 'file') {
      const row = allowed && get('SELECT title,body FROM files WHERE org=? AND id=?', org, id)
      if (!row) fail('Access denied', 403)
      return { title: row.title, data: Buffer.from(row.body).toString('base64') }
    }
    if (action === 'upload') {
      if (!allowed || role !== 'Admin') fail('Read only', 403)
      if (
        typeof title !== 'string' ||
        typeof data !== 'string' ||
        !/^[A-Za-z0-9 _.-]{1,80}\.(txt|pdf)$/i.test(title)
      )
        fail('Use a short ASCII name ending in .txt or .pdf')
      const content = Buffer.from(data, 'base64')
      if (!content.length || content.length > 524288) fail('Upload 1 byte to 512 KB')
      write('INSERT INTO files(org,title,body) VALUES(?,?,?)', org, title, content)
    } else if (!['', 'toggle'].includes(action)) fail('Unknown action')
    return {
      org,
      role,
      revoked,
      allowed,
      host: 'source',
      docs: allowed
        ? all('SELECT id,title,length(body) bytes FROM files WHERE org=? ORDER BY id DESC', org)
        : [],
    }
  }
  return { run, close: () => db.close() }
}
