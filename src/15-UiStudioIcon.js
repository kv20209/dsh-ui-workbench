    function UiStudioIcon(props) {
      var size = props && typeof props.size === 'number' ? props.size : 18
      return h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: size,
          height: size,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          focusable: 'false',
        },
        h('rect', { key: 'board', x: 3, y: 4, width: 14, height: 12, rx: 2.5 }),
        h('path', { key: 'bar', d: 'M3 7.5h14' }),
        h('path', { key: 'cursor', d: 'M16.2 10.6 20 12l-1.7.9-.9 1.7z', fill: 'currentColor', stroke: 'none' }),
        h('path', { key: 'base', d: 'M6 19h7' }),
      )
    }

    var inject = ['slots', 'locale']

    function apply(ctx) {
      ctx.effect(function () {
        var tag = document.createElement('style')
        tag.dataset.plugin = 'dsh-ui-studio'
        tag.textContent = CSS
        document.head.appendChild(tag)
        return function () { tag.remove() }
      }, 'ui-studio: styles')

      var t = function (key) { return FALLBACK[key] || key }
      try {
        if (ctx.locale && typeof ctx.locale.register === 'function') {
          ctx.effect(function () {
            return ctx.locale.register(NS, {
              zh: { 'sidebar.panel': 'UI 工作台' },
              en: { 'sidebar.panel': 'UI studio' },
            })
          }, 'ui-studio: dictionaries')
          if (typeof ctx.locale.bind === 'function') t = ctx.locale.bind(NS)
        }
      } catch (error) {
        // 字典注册失败不影响界面：回落到内置中文
      }

      ctx.slots.inject('main', function () {
        return ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, function () {
          return h(UiStudioPanel, null)
        })
      })
      ctx.slots.inject('sidebar.panellist', function () {
        return ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, order: 24, locale: NS, label: function () { return t('sidebar.panel') } },
          UiStudioIcon,
        )
      })
    }

    return { inject: inject, apply: apply }
  },
})

function askText(title, value, cb) {
  var old = document.querySelector('.uis-ask-wrap')
  if (old) old.parentNode.removeChild(old)
  var wrap = document.createElement('div')
  wrap.className = 'uis-ask-wrap'
  wrap.innerHTML = '<div class="uis-ask"><div class="uis-ask-h"></div><div class="uis-ask-t"></div><input class="uis-ask-i" /><div class="uis-ask-f"><button class="uis-ask-b" data-ask="0">取消</button><button class="uis-ask-b pri" data-ask="1">确定</button></div></div>'
  wrap.querySelector('.uis-ask-h').textContent = title || '输入'
  wrap.querySelector('.uis-ask-t').textContent = '回车确定 · Esc 取消'
  document.body.appendChild(wrap)
  var inp = wrap.querySelector('.uis-ask-i')
  inp.value = value == null ? '' : String(value)
  var done = false
  function fin(ok) {
    if (done) return
    done = true
    if (wrap.parentNode) wrap.parentNode.removeChild(wrap)
    cb(ok ? inp.value : null)
  }
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); fin(true) }
    else if (e.key === 'Escape') { e.preventDefault(); fin(false) }
  })
  wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) fin(false) })
  wrap.querySelectorAll('.uis-ask-b').forEach(function (b) { b.addEventListener('click', function () { fin(b.getAttribute('data-ask') === '1') }) })
  setTimeout(function () { inp.focus(); inp.select() }, 0)
}
