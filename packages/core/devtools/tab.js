/*
 * Izzy UI tab of the adonisjs-livewire devtools panel. Served by the panel as an ES module;
 * `mount(el, api)` runs once, the first time the tab opens.
 */
const STATES = {
  same: { label: 'Unchanged', level: 'ok' },
  changed: { label: 'Edited', level: 'info' },
  installed: { label: 'Installed', level: 'ok' },
  missing: { label: 'Missing', level: 'warning' },
}

const CSS = `
.iz { display: flex; flex-direction: column; min-height: 0; flex: 1; }
.iz-sum { display: flex; flex-wrap: wrap; gap: 16px; padding: 10px 14px; border-bottom: 1px solid #2E2A27; font-size: 12px; color: #A8A29E; }
.iz-sum b { color: #FAFAF9; font-weight: 600; }
.iz-warn { margin: 10px 14px 0; padding: 8px 12px; border-radius: 10px; background: #3B2A12; color: #FCD34D; font-size: 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.iz-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.iz-table th { position: sticky; top: 0; background: #1C1917; text-align: left; font-weight: 500; color: #78716C; padding: 6px 14px; border-bottom: 1px solid #2E2A27; }
.iz-table td:first-child { width: 45%; }
.iz-table td { padding: 7px 14px; border-bottom: 1px solid #262220; vertical-align: top; }
.iz-table tr:hover td { background: #231F1D; }
.iz-files { display: flex; flex-direction: column; gap: 2px; }
.iz-file { display: flex; align-items: center; gap: 6px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #D6D3D1; }
.iz-state { display: inline-block; padding: 0 6px; border-radius: 999px; font-size: 10.5px; line-height: 17px; font-family: inherit; }
.iz-state.ok { background: #14301F; color: #86EFAC; }
.iz-state.info { background: #172554; color: #93C5FD; }
.iz-state.warning { background: #3B2A12; color: #FCD34D; }
.iz-tier { font-size: 10.5px; padding: 0 6px; border-radius: 999px; background: #2E2A27; color: #A8A29E; margin-left: 6px; }
.iz-tier.pro { background: #3A1F12; color: #FDBA74; }
.iz-desc { color: #A8A29E; }
.iz-btn { height: 26px; padding: 0 10px; border: 0; border-radius: 999px; background: #2E2A27; color: #FAFAF9; cursor: pointer; font: inherit; font-size: 12px; }
.iz-btn:hover { background: #3A3532; }
.iz-btn.primary { background: #E8430E; }
.iz-btn.primary:hover { background: #C2410C; }
`

export function mount(el, api) {
  const { h } = api
  api.css(CSS)
  const state = { status: null, error: null, filter: '', onlyEdited: false }
  const root = h('div', { class: 'iz' })
  el.append(root)

  const toolbar = h(
    'div',
    { class: 'toolbar' },
    h('input', {
      'class': 'field',
      'data-key': 'izzy-filter',
      'placeholder': 'Filter components',
      'value': state.filter,
      'oninput': (event) => {
        state.filter = event.target.value
        render()
      },
    }),
    h(
      'label',
      { class: 'check' },
      h('input', {
        type: 'checkbox',
        checked: state.onlyEdited,
        onchange: (event) => {
          state.onlyEdited = event.target.checked
          render()
        },
      }),
      'Only edited'
    ),
    h('span', { style: 'flex:1' }),
    h('button', { class: 'iz-btn', onclick: load }, 'Refresh'),
    h('button', { class: 'iz-btn primary', onclick: addComponent }, 'Add component')
  )
  const body = h('div', { class: 'iz' })
  root.append(toolbar, body)

  async function load() {
    try {
      state.status = await api.rpc('izzy-ui:status')
      state.error = null
      api.setBadge(state.status.totals.changed || null)
    } catch (error) {
      state.error = error.message
    }
    render()
  }

  function addComponent() {
    const name = prompt('Component to add (button, menu, dialog…)')
    if (name) api.runCommand('ui:add', [name.trim()]).catch((error) => api.toast(error.message))
  }

  function fileRow(component, file) {
    const meta = STATES[file.state]
    const path = `${state.status.componentsDir}/${file.path}`
    return h(
      'div',
      { class: 'iz-file' },
      file.state === 'missing'
        ? h('span', {}, file.path)
        : h('a', { class: 'link', href: api.editorUrl(path, 1) || '#' }, file.path),
      h('span', { class: `iz-state ${meta.level}` }, meta.label)
    )
  }

  function render() {
    const status = state.status
    if (state.error && !status) {
      body.replaceChildren(
        h(
          'div',
          { class: 'empty' },
          h('strong', {}, 'Could not read the Izzy UI status'),
          h('span', { class: 'mono' }, state.error)
        )
      )
      return
    }
    if (!status) {
      body.replaceChildren(h('div', { class: 'empty' }, 'Loading…'))
      return
    }
    const query = state.filter.toLowerCase()
    const rows = status.components.filter(
      (item) =>
        (!query || item.name.includes(query) || item.description.toLowerCase().includes(query)) &&
        (!state.onlyEdited || item.files.some((file) => file.state === 'changed'))
    )
    const pendingLayout = status.layout.pending + status.layout.rewrites

    const parts = [
      h(
        'div',
        { class: 'iz-sum' },
        h('span', {}, '@izzyjs/ui ', h('b', {}, status.version)),
        h('span', {}, h('b', {}, status.components.length), ' components'),
        h('span', {}, h('b', {}, status.totals.same), ' unchanged'),
        h('span', {}, h('b', {}, status.totals.changed), ' edited'),
        status.totals.missing ? h('span', {}, h('b', {}, status.totals.missing), ' missing') : null,
        h('span', { class: 'mono' }, status.componentsDir),
        h('span', { class: 'mono' }, `@${status.namespace}.*`)
      ),
      pendingLayout || status.layout.conflicts
        ? h(
            'div',
            { class: 'iz-warn' },
            h(
              'span',
              {},
              pendingLayout
                ? `${pendingLayout} file${pendingLayout === 1 ? '' : 's'} still use the 0.2 layout (menu-item.edge instead of menu/item.edge).`
                : '',
              status.layout.conflicts
                ? ` ${status.layout.conflicts} famil${status.layout.conflicts === 1 ? 'y exists' : 'ies exist'} in both layouts.`
                : ''
            ),
            h(
              'button',
              {
                class: 'iz-btn',
                onclick: () =>
                  api.runCommand('ui:migrate', [], 0).catch((error) => api.toast(error.message)),
              },
              'Show migration plan'
            )
          )
        : null,
      h(
        'div',
        { class: 'scroll' },
        rows.length
          ? h(
              'table',
              { class: 'iz-table' },
              h('thead', {}, h('tr', {}, h('th', {}, 'Component'), h('th', {}, 'Templates'))),
              h(
                'tbody',
                {},
                rows.map((item) =>
                  h(
                    'tr',
                    {},
                    h(
                      'td',
                      {},
                      h('span', { class: 'mono strong' }, item.name),
                      h(
                        'span',
                        { class: `iz-tier ${item.tier}` },
                        item.tier === 'pro' ? 'Pro' : 'Free'
                      ),
                      h('div', { class: 'iz-desc' }, item.description)
                    ),
                    h(
                      'td',
                      {},
                      h(
                        'div',
                        { class: 'iz-files' },
                        item.files.map((file) => fileRow(item, file))
                      )
                    )
                  )
                )
              )
            )
          : h(
              'div',
              { class: 'empty' },
              status.components.length
                ? 'No component matches the filter'
                : 'No Izzy UI components installed yet'
            )
      ),
    ]
    body.replaceChildren(...parts.filter(Boolean))
  }

  render()
  load()
  const off = api.on('command:exit', () => load())
  return () => off?.()
}
