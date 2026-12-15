// Founder-confirmed reports share the same revision and edit guards as the plan.
export function initializeInterview({ getWorkspace, getVenture, node, field, textarea, button, ensureClean, mutate, api, path, dispatch, updateLocks }) {
  const $ = id => document.getElementById(id)
  const panel = $('interview-panel'), root = $('interview-body')
  const labels = { reported: 'Founder report', estimate: 'Estimate', unknown: 'Not known yet', excluded: 'Does not apply' }
  let guide, topic, owner, controls = new Map()
  const saved = () => getWorkspace()?.interview || {}
  const entries = () => Object.entries(guide)
  const keys = id => Object.keys(guide[id].questions)
  const all = () => entries().flatMap(([id]) => keys(id))
  const progress = ids => ids.filter(k => saved()[k]).length
  const pending = k => ['estimate', 'unknown'].includes(saved()[k]?.status)
  const nextTopic = () => entries().find(([id]) => keys(id).some(k => !saved()[k]))?.[0]
    || entries().find(([id]) => keys(id).some(pending))?.[0] || entries()[0][0]
  function changes() {
    const patch = {}
    for (const [key, { status, text }] of controls) {
      const before = saved()[key]
      if (status.value !== (before?.status || 'reported') || text.value !== (before?.text || '')) {
        patch[key] = { status: status.value, text: text.value }
      }
    }
    return patch
  }
  const hasDraft = () => Object.keys(changes()).length > 0
  function switchTo(id) {
    topic = id
    render()
    updateLocks()
    panel.scrollIntoView({ block: 'start' })
  }
  async function open() {
    root.textContent = 'Opening your interview…'
    try {
      guide ||= await api('/interview-guide')
      switchTo(topic || nextTopic())
    } catch (error) {
      root.textContent = 'Close and reopen the interview to retry.'
      throw error
    }
  }
  $('open-interview').onclick = () => {
    $('workspace-panel').showModal()
    if (!panel.open) panel.open = true
    else panel.scrollIntoView({ block: 'start' })
  }
  panel.ontoggle = () => {
    if (panel.open && !guide) dispatch(open)
  }
  async function save(advance) {
    ensureClean('interview')
    const patch = changes()
    if (!Object.keys(patch).length) throw Error('Enter an answer or choose Not known yet.')
    for (const [key, answer] of Object.entries(patch)) {
      if (!answer.text.trim() && answer.status !== 'unknown') {
        controls.get(key).text.setAttribute('aria-invalid', 'true')
        throw Error('Add an answer or a reason for exclusion. Use Clear saved answer to remove a record.')
      }
    }
    await mutate('/interview', 'PUT', { topic, changes: patch }, 'Interview saved. Evidence and task counts are unchanged.', true, undefined, 'interview')
    if (advance) {
      const ids = Object.keys(guide), i = ids.indexOf(topic)
      const order = [...ids.slice(i + 1), ...ids.slice(0, i + 1)]
      switchTo(order.find(id => keys(id).some(k => !saved()[k])) || nextTopic())
    }
  }
  function ask(key) {
    ensureClean()
    if ($('message').value.trim()) throw Error('Send or clear your existing chat draft first.')
    const a = saved()[key]
    const detail = a ? labels[a.status] + ' — ' + a.text : 'Unanswered'
    $('message').value = [
      'Interview topic — ' + guide[topic].title,
      guide[topic].questions[key], detail,
      'Ask one specific follow-up based on this answer and suggest one way to test it. Treat estimates as assumptions. If excluded, check the reason before proposing work.'
    ].join('\n')
    $('message').dataset.mode = 'interview'
    $('workspace-panel').close()
    $('message').dispatchEvent(new Event('input'))
    requestAnimationFrame(() => $('message').focus())
  }
  function question(key, prompt) {
    const box = node('div', undefined, 'interview-question')
    const answer = saved()[key], text = textarea(answer?.text, 2), status = node('select')
    text.maxLength = 1000
    text.dataset.answer = key
    status.dataset.basis = key
    status.setAttribute('aria-label', 'Answer type for ' + prompt)
    for (const [value, title] of Object.entries(labels)) status.add(new Option(title, value))
    status.value = answer?.status || 'reported'
    controls.set(key, { status, text })
    const hint = node('p', '', 'hint')
    function explain() {
      text.removeAttribute('aria-invalid')
      hint.textContent = {
        reported: 'What specific example or source supports this?',
        estimate: 'What assumptions drive this estimate? How could you check them?',
        unknown: 'What would help you find out? You can leave the note blank.',
        excluded: 'Explain why this does not apply at your current stage.'
      }[status.value]
    }
    explain()
    status.onchange = explain
    text.oninput = explain
    const row = node('div', undefined, 'row')
    row.append(status, button('Discuss with coach', () => ask(key)))
    if (answer) row.append(button('Clear saved answer', async () => {
      ensureClean()
      if (window.confirm('Clear this saved answer? Earlier revisions remain in history.')) {
        await mutate('/interview', 'PUT', { topic, changes: { [key]: null } }, 'Answer cleared.', true, undefined, 'interview')
      }
    }))
    box.append(field(prompt, text), row, hint)
    return box
  }
  function render(id = owner) {
    if (owner !== id) { owner = id; topic = null; panel.open = false }
    controls.clear()
    root.replaceChildren()
    $('interview-count').textContent = ' · ' + Object.keys(saved()).length + ' recorded'
    if (!guide || !getWorkspace()) return
    topic ||= nextTopic()
    const ids = all(), count = progress(ids), bar = node('progress')
    bar.max = ids.length; bar.value = count; bar.setAttribute('aria-label', 'Recorded answers')
    const summary = node('p', count + ' of ' + ids.length + ' recorded · ' + ids.filter(pending).length + ' to verify · ' + ids.filter(k => saved()[k]?.status === 'excluded').length + ' excluded', 'memory-summary')
    const picker = node('select')
    picker.id = 'interview-topic'
    entries().forEach(([id, item], i) => {
      const fields = keys(id), open = fields.filter(pending).length
      picker.add(new Option(`${i + 1}. ${item.title} · ${progress(fields)}/${fields.length}${open ? ' · ' + open + ' to verify' : ''}`, id))
    })
    picker.value = topic
    picker.onchange = () => {
      const target = picker.value
      picker.value = topic
      dispatch(() => { if (hasDraft()) throw Error('Save or discard the current interview edits first.'); switchTo(target) })
    }
    root.append(summary, bar, node('p', 'Record what you know. Mark gaps explicitly. Coverage includes exclusions and does not prove demand. Use fictional data only.', 'hint'), field('Interview topic', picker))
    const profile = getVenture()?.profile
    const context = { founder: profile?.founder_background, idea: profile?.name, segment: profile?.customer, needs: profile?.problem }[topic]
    if (context && getVenture()?.venture_id === owner) root.append(node('p', 'From your profile — ' + context, 'memory-summary'))
    for (const [key, prompt] of Object.entries(guide[topic].questions)) root.append(question(key, prompt))
    const actions = node('div', undefined, 'row')
    actions.append(button('Save & continue', () => save(true), 'primary'), button('Save topic', () => save(false)),
      button('Discard topic edits', () => { if (!hasDraft() || window.confirm('Discard unsaved interview edits?')) switchTo(topic) }))
    root.append(actions)
    const report = node('div')
    root.append(button('Review interview report', async () => {
      ensureClean()
      const { text } = await api(path('/interview/report?revision=' + getWorkspace().revision))
      report.replaceChildren(node('pre', text, 'workspace-json'), button('Download reviewed interview', () => {
        ensureClean()
        const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
        const link = node('a'); link.href = url; link.download = 'Virtual-EIR-Interview.txt'; link.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }))
    }), report)
  }
  return {
    render, hasDraft,
    ensureClean(except) { if (except !== 'interview' && hasDraft()) throw Error('Save or discard your interview edits first.') },
    capture(except) { return except !== 'interview' && hasDraft() ? { topic, patch: changes() } : null },
    restore(edit) {
      if (!edit) return
      topic = edit.topic; render()
      for (const [key, answer] of Object.entries(edit.patch)) {
        const { status, text } = controls.get(key)
        status.value = answer.status; text.value = answer.text; status.onchange()
      }
    }
  }
}
