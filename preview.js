// These are browser-only sample identities. Authorization is verified separately in service.mjs.
const roles = {
  owner: ['North', 'Admin'],
  review: ['North', 'Reviewer'],
  south: ['South', 'Admin'],
  guest: ['', 'Guest'],
}
const files = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  org: i < 6 ? 'North' : 'South',
  title: ['Proposal', 'Brief', 'Sketch', 'Scope', 'Schedule', 'Delivery'][i % 6] + '-Q4.txt',
  data: btoa('Sample document ' + (i + 1)),
}))
let revoked = false
export async function preview({ action, user, id, title, data }) {
  const [org, role] = roles[user] || roles.guest
  if (action === 'toggle' && user === 'owner') revoked = !revoked
  const allowed = !!org && !(user === 'review' && revoked)
  if (action === 'upload') {
    if (role !== 'Admin' || !allowed) throw Error('Read only')
    if (!data || !/^[A-Za-z0-9 _.-]{1,80}\.(txt|pdf)$/i.test(title))
      throw Error('Use a small sample .txt or .pdf file with an ASCII name')
    files.push({ org, title, data, id: files.length + 1 })
  }
  const visible = allowed ? files.filter((d) => d.org === org) : []
  if (action === 'file') {
    const row = visible.find((f) => f.id === id)
    if (!row) throw Error('Access denied')
    return row
  }
  return {
    allowed,
    org,
    role,
    revoked,
    host: 'source',
    docs: visible.map((d) => ({ ...d, bytes: atob(d.data).length })).reverse(),
  }
}
