import { preview } from './preview.js'
const $ = (s) => document.querySelector(s)
const local =
  location.hostname === '127.0.0.1' &&
  location.pathname === '/' &&
  !new URLSearchParams(location.search).has('preview')
$('#engine').textContent = local ? 'Local service · SQLite' : 'Browser simulation · sample data'
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const requested = new URLSearchParams(location.search).get('as')
let user = ['owner', 'review', 'south', 'guest'].includes(requested) ? requested : 'owner',
  ar = false,
  state,
  timer,
  seq = 0,
  q = '',
  offline = false
const say = (m) => {
  $('#note').textContent = m
  clearTimeout(timer)
  timer = setTimeout(() => ($('#note').textContent = ''), 3500)
}
const btn = (id, title, primary = false, disabled = false) =>
  '<button id="' +
  id +
  '" ' +
  (disabled ? 'disabled' : '') +
  ' class="' +
  (primary ? 'primary' : '') +
  '">' +
  title +
  '</button>'
const on = (id, f) => {
  let b = $('#' + id)
  if (b)
    b.onclick = async () => {
      try {
        await f()
      } catch (e) {
        say(e.message)
      }
    }
}
const entry = (l, r) =>
  '<div class="row entry"><span>' + l + '</span><span>' + r + '</span></div>'
async function api(action = '', more = {}) {
  const payload = { user, q, action, ...more }
  if (!local) return preview(payload)
  const response = await fetch('/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) throw Error(data.error || 'Local service unavailable')
  return data
}
async function load(action, more) {
  const id = ++seq
  const s = await api(action, more)
  if (seq !== id) return
  state = s
  portal(s)
}
function download(data, title) {
  let a = document.createElement('a')
  a.download = title
  a.href = URL.createObjectURL(new Blob([data]))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
function portal(s) {
  const t = (en, arabic) => (ar ? arabic : en)
  $('#demo').innerHTML =
    '<div dir="' +
    (ar ? 'rtl' : 'ltr') +
    '" lang="' +
    (ar ? 'ar' : 'en') +
    '" class="dashboard"><div class="card"><div class="row"><h2>' +
    t('Private files', 'الملفات الخاصة') +
    ' · ' +
    (s.org || '—') +
    '</h2>' +
    btn('lang', ar ? 'English' : 'العربية') +
    '</div>' +
    (s.allowed
      ? s.docs
          .map((d) =>
            entry(
              '<bdi>' + esc(d.title) + '</bdi> <span class="muted">' + d.bytes + ' B</span>',
              btn('f' + d.id, t('Download', 'تنزيل') + ' ↓'),
            ),
          )
          .join('')
      : '<div class="alert">' +
        t('No access to this workspace', 'لا يمكنك الوصول إلى هذا المشروع') +
        '</div>') +
    '</div><div class="stack"><div class="card"><small>' +
    t('TEST IDENTITY', 'هوية الاختبار') +
    '</small><p>' +
    t(
      'Switch a synthetic identity to check file visibility.',
      'اختر هوية تجريبية للتحقق من صلاحيات الوصول.',
    ) +
    '</p><select aria-label="Identity" id="who">' +
    Object.entries({
      owner: 'North · Admin',
      review: 'North · Reviewer',
      south: 'South · Admin',
      guest: 'Guest',
    })
      .map(
        ([id, x]) =>
          '<option value="' + id + '" ' + (user === id ? 'selected' : '') + '>' + x + '</option>',
      )
      .join('') +
    '</select><p class="muted">' +
    (local ? 'SQLite' : 'In memory') +
    ' · ' +
    s.role +
    '</p><div class="tools">' +
    btn('refresh', t('Refresh', 'تحديث')) +
    (user === 'owner'
      ? btn(
          'revoke',
          s.revoked
            ? t('Restore reviewer', 'استعادة المراجع')
            : t('Remove reviewer', 'إزالة المراجع'),
        )
      : '') +
    '</div></div><div class="card"><h3>' +
    t('New version', 'إصدار جديد') +
    '</h3>' +
    (s.allowed && s.role === 'Admin' && s.host === 'source'
      ? '<p>' +
        t('Synthetic files only · TXT / PDF · 512 KB max', 'ملفات تجريبية فقط · 512 كيلوبايت') +
        '</p><label class="choose"><input type="file" accept=".txt,.pdf" id="upload"><span>' +
        t('Choose a sample file', 'اختر ملفًا تجريبيًا') +
        '</span><bdi id="filename"></bdi></label>' +
        btn('send', t('Upload file', 'رفع الملف'), true)
      : '<p>' + t('Read only', 'للقراءة فقط') + '</p>') +
    '</div></div></div>'
  $('#who').onchange = (e) => {
    user = e.target.value
    const address = new URL(location.href)
    address.searchParams.set('as', user)
    history.replaceState({}, '', address)
    load()
  }
  on('lang', () => {
    ar = !ar
    portal(s)
  })
  on('refresh', () => load())
  on('revoke', () => load('toggle'))
  const chooser = $('#upload')
  if (chooser)
    chooser.onchange = () => {
      $('#filename').textContent = chooser.files[0]?.name || ''
    }
  on('send', async () => {
    let f = $('#upload').files[0]
    if (!f || f.size > 524288) return say('Choose a small sample file')
    let data = await new Promise((ok) => {
      let r = new FileReader()
      r.onload = () => ok(r.result.split(',')[1])
      r.readAsDataURL(f)
    })
    await load('upload', { title: f.name, data })
  })
  s.docs.forEach((d) =>
    on('f' + d.id, async () => {
      const r = await api('file', { id: d.id })
      download(
        Uint8Array.from(atob(r.data), (x) => x.charCodeAt(0)),
        r.title,
      )
    }),
  )
}

load().catch((err) => say(err.message))
