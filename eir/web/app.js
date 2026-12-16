import { initializeAppearance, paintIcons, renderMarkdown } from './generated/appearance.js'
import { initializeWorkspace } from './workspace.js'

const $ = id => document.getElementById(id)
let venture = null, session = null, busy = false, sessionList = []
let uncertainRequest = null
const recoveryButtons = []
const initial = { name: 'Campus dinner delivery (fictional)', customer: 'Students studying on campus in the evening', problem: 'Getting an affordable dinner during evening study may be inconvenient', stage: 'idea', assumptions: ['Students care most about delivery speed; not yet tested'], evidence: [], actions: [] }
const initialMessage = 'I want to offer dinner delivery to students studying on campus in the evening. This is only an idea; I have not interviewed anyone. I assume speed matters most. I can interview at most five people this week. Ask two useful questions and suggest one concrete validation action for this week.'
const followupMessage = 'I have saved the interview results. Review them against the previous action plan and suggest how to adjust the next step. Explain the limits of the evidence and do not confuse planned interviews with completed interviews.'
const stored = key => { try { return localStorage.getItem(key) } catch { return null } }
const remember = (key, value) => { try { localStorage.setItem(key, value) } catch { /* Database remains the source of truth. */ } }
function status(text, error = false) {
  for (const id of ['status', 'profile-status', 'appearance-status']) { $(id).textContent = text; $(id).classList.toggle('error', error) }
}
async function api(path, method = 'GET', body) {
  const writes = method !== 'GET' && !path.endsWith('/brief/preview')
  if (writes && uncertainRequest) throw Error('A previous request may already have saved. Use Recover saved state and compare the saved records before submitting again.')
  const timeoutMs = /\/chat$|\/artifacts\/generate$/.test(path) || (method === 'POST' && path.endsWith('/draft')) ? 210000 : 30000
  const snapshot = writes ? { path, method, body, timeoutMs, startedAt: Date.now(), ventureId: venture?.venture_id, sessionId: session?.session_id, turnCount: session?.turns.length || 0, ventureIds: [...$('ventures').options].map(option => option.value), sessionIds: sessionList.map(item => item.session_id) } : null
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  const failed = message => {
    if (writes) {
      uncertainRequest = snapshot
      for (const button of recoveryButtons) button.hidden = false
      return Error(`${message} The save outcome is unknown; it may already be saved. Use Recover saved state before submitting again. Your entered work is retained.`)
    }
    return Error(message)
  }
  try {
    let response
    try { response = await fetch('/api' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, signal: controller.signal }) }
    catch { throw failed(controller.signal.aborted ? 'The service took too long to respond.' : 'Unable to reach the service. Check your connection, then retry.') }
    let data
    try { data = await response.json() }
    catch { throw failed(controller.signal.aborted ? 'The service took too long to respond.' : 'The service returned an unreadable response. It may be waking up or require sign-in. Retry after checking access.') }
    if (!response.ok) {
      const detail = typeof data.detail === 'string' ? data.detail : Array.isArray(data.detail) ? data.detail.slice(0, 3).map(item => `${item.loc?.filter(part => !['body', 'data'].includes(part)).join(' ').replaceAll('_', ' ') || 'Input'}: ${item.msg}`).join('; ') : 'The request could not be completed. Retry or reload the saved workspace.'
      if (response.status >= 500) throw failed(detail)
      throw Error(detail)
    }
    return data
  } finally {
    clearTimeout(timeout)
  }
}
function option(value, text) { const node = document.createElement('option'); node.value = value; node.textContent = text; return node }
const modelLabels = { 'gpt-5.6-luna': 'GPT-5.6 Luna', 'gpt-5.6-terra': 'GPT-5.6 Terra', 'gpt-5.6-sol': 'GPT-5.6 Sol', 'gpt-4.1-mini': 'GPT-4.1 mini' }
function editable() {
  if (!venture) throw Error('Create or select a venture first.')
  let profile
  try { profile = JSON.parse($('profile').value) } catch { throw Error('Profile JSON is invalid. Correct it before continuing; your draft is unchanged.') }
  if (!profile || typeof profile !== 'object' || !Array.isArray(profile.actions) || !Array.isArray(profile.evidence) || !Array.isArray(profile.assumptions)) throw Error('Profile must be a JSON object with actions, evidence and assumptions arrays.')
  return profile
}
function normalized(value) {
  if (Array.isArray(value)) return value.map(normalized)
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, normalized(value[key])]))
  return value
}
function dirty() { return !!venture && JSON.stringify(normalized(editable())) !== JSON.stringify(normalized(venture.profile)) }
function markDraft() { try { $('draft-dot').hidden = !dirty() } catch { $('draft-dot').hidden = false } }
function requireSaved() { if (dirty()) throw Error('You have unsaved profile changes. Confirm and save them first.') }
function requireSwitchReady() { if (uncertainRequest) throw Error('Recover saved state for the previous request before changing venture or session.'); requireSaved(); if (workspaceUI.hasDraft()) throw Error('Confirm or discard unsaved Goal & Plan changes before navigating.'); if ($('message').value.trim()) throw Error('You have an unsent message. Send it or clear it before changing venture or session.') }
function renderMemory(profile) {
  const action = profile.actions?.[0]
  $('action-summary').textContent = action ? `${action.description}\n\nPlanned: ${action.target_count} · Completed: ${action.completed_count} · Remaining: ${Math.max(0, action.target_count - action.completed_count)}\n${action.result || 'No results reported yet.'}` : 'No confirmed action yet.'
  $('evidence-summary').textContent = profile.evidence?.length ? profile.evidence.map(item => `${item.observation}\nSample: ${item.sample_size} · ${item.source}\nLimit: ${item.limitation}`).join('\n\n') : 'No evidence reported yet.'
}
function renderFields(profile) {
  for (const input of document.querySelectorAll('[data-field]')) input.value = profile[input.dataset.field] || ''
  $('field-assumptions').value = (profile.assumptions || []).join('\n')
  renderMemory(profile)
}
function render() {
  if (!venture) return
  $('profile').value = JSON.stringify(venture.profile, null, 2); renderFields(venture.profile)
  $('chat-title').textContent = venture.profile.name
  const action = venture.profile.actions[0]
  $('context-summary').textContent = action ? `Saved context · ${action.target_count} planned / ${action.completed_count} completed / ${Math.max(0, action.target_count - action.completed_count)} remaining` : `Saved venture context · ${venture.profile.stage} stage`
  markDraft(); renderTurns()
}
function renderTurns() {
  const box = $('transcript'); box.replaceChildren()
  const hasTurns = !!session?.turns.length; $('welcome').hidden = hasTurns
  const prompts = document.querySelector('.starter-prompts')
  ;(hasTurns ? $('prompt-tools') : $('welcome')).append(prompts)
  for (const turn of session?.turns || []) {
    const node = document.createElement('article'); node.className = turn.role
    const label = document.createElement('strong'); label.textContent = turn.role === 'user' ? 'You' : 'Virtual EIR'
    const content = document.createElement('div'); content.className = 'message-content'
    if (turn.role === 'assistant') content.innerHTML = renderMarkdown(turn.content)
    else content.textContent = turn.content
    node.append(label, content); box.append(node)
  }
  $('sessionmeta').textContent = session ? `${session.turns.length / 2} exchanges` : ''
  $('conversation').scrollTop = $('conversation').scrollHeight
}
function renderSessionNavigation() {
  $('sessions').replaceChildren(...sessionList.map((item, index) => option(item.session_id, `${index === 0 ? 'First consultation' : `Follow-up ${index}`} · ${item.turns.length / 2} exchanges`)))
  $('session-list').replaceChildren(...sessionList.map((item, index) => {
    const button = document.createElement('button'); button.className = 'session-item'; button.dataset.session = item.session_id
    button.setAttribute('aria-current', String(item.session_id === session?.session_id))
    const icon = document.createElement('span'); icon.dataset.icon = 'chat'
    const title = document.createElement('span'); title.textContent = index === 0 ? 'First consultation' : `Follow-up ${index}`
    button.append(icon, title); button.onclick = () => run(() => selectSession(item.session_id)); return button
  }))
  paintIcons($('session-list')); if (session) $('sessions').value = session.session_id
}
function setSessions(list, selected) {
  sessionList = list; session = list.find(item => item.session_id === selected) || list.at(-1) || null
  if (session) remember(`eir-session-${venture.venture_id}`, session.session_id)
  renderSessionNavigation(); renderTurns()
}
function retainSession(created) {
  session = created; remember(`eir-session-${venture.venture_id}`, created.session_id)
  if (!sessionList.some(item => item.session_id === created.session_id)) sessionList.push(created)
  else sessionList = sessionList.map(item => item.session_id === created.session_id ? created : item)
  renderSessionNavigation(); renderTurns()
}
async function refreshSessions(selected) { setSessions(await api(`/ventures/${venture.venture_id}/sessions`), selected) }
async function load(id, { preserveLocal = false, selectedSession } = {}) {
  try {
    const profileDraft = preserveLocal && venture?.venture_id === id ? $('profile').value : null
    const next = await api(`/ventures/${id}`); const list = await api(`/ventures/${id}/sessions`)
    await workspaceUI.load(id, { preserveLocal })
    venture = next; remember('eir-selected-venture', id); setSessions(list, selectedSession || stored(`eir-session-${id}`)); render()
    if (profileDraft !== null) {
      $('profile').value = profileDraft
      try { renderFields(editable()) } catch { /* Retain invalid profile edits for correction. */ }
      markDraft()
    }
    status('Restored the confirmed venture profile and conversation history.')
  } catch (error) { if (venture) $('ventures').value = venture.venture_id; throw error }
}
async function refreshVentures(selected) {
  const list = await api('/ventures'); $('ventures').replaceChildren(...list.map(item => option(item.venture_id, item.profile.name)))
  const id = selected || stored('eir-selected-venture'); const chosen = list.find(item => item.venture_id === id) || list[0]
  if (chosen) { $('ventures').value = chosen.venture_id; await load(chosen.venture_id) }
}
function disabled(value) {
  busy = value
  for (const element of document.querySelectorAll('button,select,textarea,input')) element.disabled = value
  for (const id of ['plan', 'result', 'save', 'followup', 'initial', 'followtext']) $(id).disabled = value || !venture
  for (const input of document.querySelectorAll('[data-field],#field-assumptions,#profile')) input.disabled = value || !venture
  let invalid = false
  if (venture) { try { editable() } catch { invalid = true } }
  for (const input of document.querySelectorAll('[data-field],#field-assumptions')) input.disabled ||= invalid
  $('send').disabled = value || !$('models').value || !venture || !$('message').value.trim()
  workspaceUI.setBusy(value)
}
async function run(task) { if (busy) return; disabled(true); try { await task() } catch (error) { status(error.message, true) } finally { disabled(false) } }
const workspaceUI = initializeWorkspace({ api, getVenture: () => venture, getModel: () => $('models').value, requireSaved, onStatus: status, run })
async function recoverSavedState() {
  const request = uncertainRequest
  if (!request) return
  const report = (message, error = false) => {
    status(message, error); $('workspace-status').textContent = message; $('workspace-status').classList.toggle('error', error)
  }
  const list = await api('/ventures')
  const created = request.path === '/ventures' ? list.filter(item => !request.ventureIds.includes(item.venture_id)) : []
  const id = created.length === 1 ? created[0].venture_id : request.ventureId
  let saved = request.path === '/ventures' && created.length === 1
  let keepCurrent = false
  if (id && id !== venture?.venture_id) {
    let profileDraft = false
    try { profileDraft = dirty() } catch { profileDraft = true }
    keepCurrent = profileDraft || workspaceUI.hasDraft() || !!$('message').value.trim()
  }
  if (!keepCurrent && id && list.some(item => item.venture_id === id)) {
    const sessions = await api(`/ventures/${id}/sessions`)
    const newSessions = request.path.endsWith('/sessions') ? sessions.filter(item => !request.sessionIds.includes(item.session_id)) : []
    const recoveredSession = newSessions.length === 1 ? newSessions[0].session_id : request.sessionId
    await load(id, { preserveLocal: true, selectedSession: recoveredSession })
    if (request.path.endsWith('/sessions')) saved = newSessions.length === 1
    else if (request.path.includes('/workspace/')) saved = (await api(`/ventures/${id}/workspace`)).revision > request.body.expected_revision
    else if (request.path === `/ventures/${id}` && request.method === 'PUT') saved = venture.revision > request.body.expected_revision
    if (request.path.endsWith('/chat')) {
      const turns = sessions.find(item => item.session_id === request.sessionId)?.turns.slice(request.turnCount)
      saved = !!turns?.some((turn, index) => turn.role === 'user' && turn.content === request.body.message && turns[index + 1]?.role === 'assistant')
      if (saved && $('message').value.trim() === request.body.message) $('message').value = ''
    }
  }
  if (!saved && (Date.now() - request.startedAt < request.timeoutMs || !window.confirm('No matching saved change appears after the processing window. The original request could still finish. Allow a new submission after reviewing the saved records? This may produce a duplicate record or reply.'))) {
    report(`${request.path.endsWith('/chat') ? 'The saved reply' : 'The saved change'} is not visible yet. The original request may still be processing. Use Recover saved state again before submitting; your entered work is retained.`, true)
    return
  }
  $('ventures').replaceChildren(...list.map(item => option(item.venture_id, item.profile.name)))
  if (keepCurrent) $('ventures').value = venture.venture_id
  else if (id) $('ventures').value = id
  uncertainRequest = null
  for (const button of recoveryButtons) button.hidden = true
  report(keepCurrent ? 'The created venture was recovered in the venture list. Your current venture and local edits were retained. Save or discard those edits, then select the new venture.' : 'Saved records recovered. Compare them with your retained local edits before continuing. Requests were not automatically repeated.')
}
for (const [index, target] of ['status', 'workspace-status', 'profile-status'].entries()) {
  const button = document.createElement('button'); button.type = 'button'; button.id = index ? `request-recover-${target}` : 'request-recover'
  button.className = 'secondary'; button.textContent = 'Recover saved state'; button.hidden = true
  button.onclick = () => run(async () => {
    try { await recoverSavedState() }
    catch (error) { $('workspace-status').textContent = error.message; $('workspace-status').classList.add('error'); throw error }
  }); $(target).after(button); recoveryButtons.push(button)
}
async function selectSession(id) {
  const previous = session
  try { requireSwitchReady(); retainSession(await api(`/ventures/${venture.venture_id}/sessions/${id}`)); status('Opened the saved session. The same confirmed venture context is available.') }
  catch (error) { if (previous) $('sessions').value = previous.session_id; throw error }
}
$('new').onclick = () => run(async () => {
  requireSwitchReady(); const created = await api('/ventures', 'POST', initial)
  // Retain a successful POST before any optional GET can fail.
  venture = created; session = null; sessionList = []; remember('eir-selected-venture', created.venture_id)
  $('ventures').append(option(created.venture_id, created.profile.name)); $('ventures').value = created.venture_id
  renderSessionNavigation(); render()
  await workspaceUI.load(created.venture_id)
  try { retainSession(await api(`/ventures/${created.venture_id}/sessions`, 'POST')) }
  catch (error) { status(`Fictional venture created; initial session could not be created: ${error.message}. Send a message to retry in this venture.`, true); return }
  try { await refreshVentures(created.venture_id) }
  catch (error) { status(`Fictional venture created and retained; list refresh failed: ${error.message}. Reload to recover this venture.`, true); return }
  status('Fictional venture created. Start the first consultation, then confirm the action plan.')
})
$('ventures').onchange = () => run(async () => { try { requireSwitchReady(); await load($('ventures').value) } catch (error) { if (venture) $('ventures').value = venture.venture_id; throw error } })
$('sessions').onchange = () => run(() => selectSession($('sessions').value))
$('save').onclick = () => run(async () => {
  const profile = editable(); venture = await api(`/ventures/${venture.venture_id}`, 'PUT', { profile, expected_revision: venture.revision })
  const selected = [...$('ventures').options].find(item => item.value === venture.venture_id)
  if (selected) selected.textContent = venture.profile.name
  render(); status('Venture profile saved. Your coach will use this context in your next conversation.')
})
function draft(profile, text) { $('profile').value = JSON.stringify(profile, null, 2); renderFields(profile); markDraft(); status(text) }
$('plan').onclick = () => run(async () => {
  const profile = editable(); profile.actions = [{ description: 'Interview five students studying on campus in the evening about their most recent dinner purchase, alternatives and cost. Record their concerns and actual words.', target_count: 5, completed_count: 0, result: '' }]
  draft(profile, 'Fictional plan prepared, not saved. Review it and confirm to save.')
})
$('result').onclick = () => run(async () => {
  const profile = editable()
  if (!profile.actions.length || !profile.actions[0] || typeof profile.actions[0] !== 'object') throw Error('Prepare and save the initial action plan first.')
  profile.actions[0].completed_count = 2; profile.actions[0].result = 'Only two interviews completed. Both students reported that price mattered more than delivery speed.'
  profile.evidence = [{ observation: 'Two students reported more concern about price than speed.', sample_size: 2, source: 'Fictional case: founder-confirmed report', limitation: 'Only two convenience samples; does not represent the market or establish willingness to pay.' }]
  draft(profile, 'Fictional results prepared, not saved. Completed: 2; planned: 5. Review and confirm.')
})
$('followup').onclick = () => run(async () => {
  if (!venture) throw Error('Create or select a venture first.')
  requireSwitchReady(); retainSession(await api(`/ventures/${venture.venture_id}/sessions`, 'POST'))
  try { await refreshSessions(session.session_id) } catch (error) { status(`New session created; list refresh failed: ${error.message}`, true); return }
  status('New follow-up session created. It will use the same confirmed venture profile.')
})
function prepareMessage(text) {
  if ($('message').value.trim() && $('message').value.trim() !== text) {
    status('You have an unsent message. Send it or clear it before choosing another starter.', true); return
  }
  delete $('message').dataset.mode
  $('message').value = text; disabled(false); $('message').focus()
}
$('initial').onclick = () => prepareMessage(initialMessage)
$('followtext').onclick = () => prepareMessage(followupMessage)
$('message').oninput = () => { if (!$('message').value.trim()) delete $('message').dataset.mode; disabled(busy) }
$('composer').onsubmit = event => { event.preventDefault(); run(async () => {
  if (!venture) throw Error('Create or select a venture first.')
  requireSaved(); if (workspaceUI.hasDraft()) throw Error('Confirm or discard unsaved Goal & Plan changes before asking the coach.'); const message = $('message').value.trim()
  if (!message) throw Error('Enter a message before sending.')
  if (!$('models').value) throw Error('Choose a coaching model, or refresh the list in Appearance.')
  if (!session) retainSession(await api(`/ventures/${venture.venture_id}/sessions`, 'POST'))
  status('Your coach is considering your question…')
  const result = await api(`/ventures/${venture.venture_id}/sessions/${session.session_id}/chat`, 'POST', { message, model: $('models').value, mode: $('message').dataset.mode || 'coaching' })
  retainSession(result.session); $('message').value = ''; delete $('message').dataset.mode
  const saved = `Reply saved · ${modelLabels[$('models').value] || $('models').value} · ${result.elapsed_seconds}s. Review suggestions before updating facts.`
  try { await refreshSessions(session.session_id) } catch (error) { status(`${saved} List refresh failed: ${error.message}`, true); return }
  status(saved)
}) }
$('message').onkeydown = event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !busy) { event.preventDefault(); $('composer').requestSubmit() } }
for (const input of document.querySelectorAll('[data-field],#field-assumptions')) input.addEventListener('input', () => {
  try {
    const profile = editable()
    if (input.id === 'field-assumptions') profile.assumptions = input.value.split('\n').map(text => text.trim()).filter(Boolean)
    else profile[input.dataset.field] = input.value
    $('profile').value = JSON.stringify(profile, null, 2); renderMemory(profile); markDraft()
  } catch (error) { status(error.message, true) }
})
$('profile').oninput = () => { try { renderFields(editable()) } catch (error) { status(error.message, true) } markDraft(); disabled(busy) }
for (const name of ['profile', 'appearance']) {
  $(`open-${name}`).onclick = () => $(`${name}-panel`).showModal()
  $(`close-${name}`).onclick = () => $(`${name}-panel`).close()
}
window.addEventListener('beforeunload', event => { try { if (uncertainRequest || dirty() || $('message').value.trim()) { event.preventDefault(); event.returnValue = '' } } catch { event.preventDefault(); event.returnValue = '' } })
async function discoverModels() {
  const list = (await api('/models')).models; $('models').replaceChildren(...list.map(model => option(model, modelLabels[model] || model)))
  if (list.includes('gemma4:26b')) $('models').value = 'gemma4:26b'
  if (!list.length) throw Error('Coaching is currently unavailable. Refresh coaching models in Appearance and try again.')
}
$('refresh-models').onclick = () => run(async () => { await discoverModels(); status('Model list refreshed.') })
initializeAppearance()
await run(async () => {
  const results = await Promise.allSettled([refreshVentures(), discoverModels()]); const failures = results.filter(result => result.status === 'rejected')
  if (failures.length) status(failures.map(result => result.reason.message).join(' '), true)
  else status(venture ? 'Venture restored. You can continue the conversation.' : 'Your workspace is ready. Create a fictional venture to begin.')
})
