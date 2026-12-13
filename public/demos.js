// 触れる見本：作品のしくみを小さくしたもの。すべてこのページの中だけで動き、どこにも送らない・保存しない
;(function () {
  'use strict'
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  var wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, calm.matches ? 0 : ms) }) }
  var yen = function (n) { return n.toLocaleString('ja-JP') }
  function say(box, text, hop) {
    // 数字と単位（1 件・5 日 など）が、行の変わり目で離れないようにする
    box.querySelector('[data-say]').textContent = text.replace(/(\d) (?=[^\x00-\x7f])/g, '$1\u00a0')
    if (!hop) return
    var im = box.querySelector('.demo-say img')
    im.classList.remove('hop'); void im.offsetWidth; im.classList.add('hop')
  }
  var DEMOS = {}

  // ---- CSV を整える（業務データ処理ツール） ----
  DEMOS.csv = function (box) {
    var run = box.querySelector('[data-run]')
    var cells = Array.prototype.slice.call(box.querySelectorAll('[data-fix]'))
    var rows = box.querySelectorAll('tbody tr')
    cells.forEach(function (c) { c.setAttribute('data-raw', c.textContent) })
    var first = box.querySelector('[data-say]').textContent
    var done = false
    var turn = 0 // 途中で押し直されたら、前の動きを止めるための番号

    function reset() {
      turn++
      done = false
      cells.forEach(function (c) { c.textContent = c.getAttribute('data-raw'); c.classList.remove('fixed') })
      rows.forEach(function (r) { r.className = ''; r.querySelector('.st').textContent = '' })
      box.querySelectorAll('.csv-bars i').forEach(function (i) { i.style.transform = 'scaleX(0)' })
      box.querySelectorAll('.csv-bars b').forEach(function (b) { b.textContent = '0' })
      run.textContent = 'この CSV を整える'
      run.className = 'btn btn-primary'
      say(box, first)
    }
    function count(b, my) {
      var to = Number(b.getAttribute('data-n'))
      var t0 = performance.now()
      ;(function step(t) {
        if (my !== turn) return
        var k = calm.matches ? 1 : Math.min(1, (t - t0) / 800)
        b.textContent = yen(Math.round(to * (1 - Math.pow(1 - k, 3))))
        if (k < 1) requestAnimationFrame(step)
      })(t0)
    }
    async function go() {
      var my = ++turn
      run.textContent = '元に戻す'
      run.className = 'btn btn-ghost'
      done = true
      say(box, '書き方をそろえています。')
      for (var r = 0; r < rows.length; r++) {
        var row = rows[r]
        var fix = row.querySelectorAll('[data-fix]')
        for (var i = 0; i < fix.length; i++) {
          fix[i].textContent = fix[i].getAttribute('data-fix')
          fix[i].classList.add('fixed')
          await wait(130)
          if (my !== turn) return
        }
        row.querySelector('.st').textContent = row.querySelector('.st').getAttribute('data-status')
        if (row.hasAttribute('data-dup')) row.classList.add('dup')
        if (row.hasAttribute('data-ng')) row.classList.add('ng')
        await wait(180)
        if (my !== turn) return
      }
      box.querySelectorAll('.csv-bars i').forEach(function (el) { el.style.transform = 'scaleX(' + el.getAttribute('data-w') + ')' })
      box.querySelectorAll('.csv-bars b').forEach(function (b) { count(b, my) })
      say(box, cells.length + ' か所を直して集計しました。重複 1 行と金額なし 1 行は、消さずにお知らせします。', true)
    }
    run.addEventListener('click', function () { touched = true; if (done) reset(); else go() })

    // 最初の画面では、見えてから少し待って 1 回だけ自分で動いて見せる（先に押した人の邪魔はしない）
    var touched = false
    if (box.closest('.hero') && !calm.matches) {
      var auto = function () { setTimeout(function () { if (!touched && !document.hidden) go() }, 1000) }
      if (document.documentElement.classList.contains('intro')) addEventListener('pf-intro-end', auto, { once: true })
      else auto()
    }
  }

  // ---- 同時に予約しても 1 件だけ（予約受付システム） ----
  DEMOS.booking = function (box) {
    var run = box.querySelector('[data-run]')
    var lanes = box.querySelectorAll('.bk-lane')
    var radios = box.querySelectorAll('input')
    var names = ['見本さん', '例題さん']
    var busy = false
    function clear() {
      lanes.forEach(function (l) {
        l.querySelectorAll('li').forEach(function (li) { li.className = '' })
        l.querySelector('[data-result]').textContent = '結果'
      })
    }
    function left() { return Array.prototype.filter.call(radios, function (r) { return !r.disabled }) }
    run.addEventListener('click', async function () {
      var r = box.querySelector('input:checked')
      if (!r || busy) return
      busy = true
      var time = r.value
      var win = Math.random() < 0.5 ? 0 : 1
      var at = function (lane, i) { return lanes[lane].querySelectorAll('li')[i] }
      clear()
      run.disabled = true
      radios.forEach(function (x) { x.setAttribute('data-was', x.disabled ? '1' : ''); x.disabled = true })
      say(box, time + ' は、ふたりの画面に「空き」と出ています。')
      at(0, 0).className = at(1, 0).className = 'on'
      await wait(1100)
      at(win, 1).className = 'on'
      say(box, 'ほんの少し早かった' + names[win] + 'から順に、空きを計算し直します。')
      await wait(1000)
      at(win, 2).className = 'win'
      at(win, 2).textContent = '予約できました'
      at(1 - win, 1).className = 'on'
      await wait(1000)
      at(1 - win, 2).className = 'lose'
      at(1 - win, 2).textContent = 'ほかの予約が入りました'
      radios.forEach(function (x) { x.disabled = x.getAttribute('data-was') === '1' })
      r.disabled = true
      r.checked = false
      r.parentNode.classList.add('taken')
      var rest = left()
      busy = false
      if (rest.length) { rest[0].checked = true; run.disabled = false }
      say(box, time + ' に入った予約は 1 件だけです。' + names[1 - win] + 'には、別の時間を選んでもらいます。' + (rest.length ? '' : 'これで満席です。'), true)
    })
    box.querySelector('[data-reset]').addEventListener('click', function () {
      if (busy) return
      clear()
      radios.forEach(function (x) { x.disabled = false; x.parentNode.classList.remove('taken') })
      radios[2].checked = true
      run.disabled = false
      say(box, '時間を選んで、ボタンを押してください。入る予約は、かならず 1 件だけです。')
    })
  }

  // ---- 在庫数は記録から計算（在庫管理システム） ----
  DEMOS.stock = function (box) {
    var log = [{ n: 20 }, { n: -8 }]
    var out = box.querySelector('[data-stock]')
    var ol = box.querySelector('[data-log]')
    var state = box.querySelector('[data-state]')
    var sum = function () { return log.reduce(function (s, x) { return s + x.n }, 0) }
    var sign = function (n) { return (n < 0 ? '−' : '＋') + Math.abs(n) }
    function draw() {
      var s = sum()
      out.textContent = s
      out.classList.remove('bump'); void out.offsetWidth; out.classList.add('bump')
      state.hidden = s > 6
      state.textContent = s === 0 ? '在庫切れ' : '発注が必要'
      state.classList.toggle('zero', s === 0)
      box.querySelector('[data-calc]').textContent = log.map(function (x) { return sign(x.n) }).join(' ') + ' ＝ ' + s
      ol.textContent = ''
      log.forEach(function (x) {
        var li = document.createElement('li')
        var a = document.createElement('span')
        var b = document.createElement('b')
        a.textContent = x.back ? '取り消し' : x.n > 0 ? '入庫' : '出庫'
        b.textContent = sign(x.n)
        if (x.gone) li.className = 'void'
        li.appendChild(a); li.appendChild(b); ol.appendChild(li)
      })
      ol.scrollTop = ol.scrollHeight
    }
    box.querySelectorAll('[data-add]').forEach(function (b) {
      b.addEventListener('click', function () {
        var n = Number(b.getAttribute('data-add'))
        if (sum() + n < 0) { say(box, '在庫が足りません。今の在庫は ' + sum() + ' 個なので、この出庫は記録しませんでした。', true); return }
        if (log.length >= 12) { say(box, '見本はここまでです。ページを開き直すと、最初からになります。'); return }
        log.push({ n: n })
        draw()
        say(box, n > 0 ? '入庫の記録を 1 行足しました。在庫数は計算し直されています。' : '出庫の記録を 1 行足しました。在庫数は計算し直されています。')
      })
    })
    box.querySelector('[data-cancel]').addEventListener('click', function () {
      var t = log.filter(function (x) { return !x.back && !x.gone }).pop()
      if (!t) { say(box, '取り消せる記録は、もうありません。同じ記録は 1 回しか取り消せません。'); return }
      if (sum() - t.n < 0) { say(box, 'この入庫を取り消すと在庫がマイナスになるので、取り消せません。', true); return }
      t.gone = true
      log.push({ n: -t.n, back: true })
      draw()
      say(box, '前の記録は消さずに、逆向きの記録（' + sign(-t.n) + '）を足しました。', true)
    })
    draw()
  }

  // ---- 立場ごとにできること（顧客・案件管理） ----
  DEMOS.perm = function (box) {
    var NAME = { admin: '管理者', manager: 'マネージャー', member: 'メンバー' }
    function draw() {
      var who = box.querySelector('input[name=pm]:checked').value
      var mine = box.querySelector('input[name=po]:checked').value === 'mine'
      var boss = who !== 'member'
      var can = { view: true, edit: boss || mine, del: boss, log: boss, user: who === 'admin' }
      box.querySelectorAll('[data-can]').forEach(function (li) {
        var ok = can[li.getAttribute('data-can')]
        li.className = ok ? 'yes' : 'no'
        li.querySelector('b').textContent = ok ? 'できる' : 'できない'
      })
      say(box, who === 'admin' ? '管理者は、利用者の追加や権限の変更もできます。'
        : boss ? NAME[who] + 'は、だれの案件でも直せます。利用者の管理だけはできません。'
          : mine ? 'メンバーは、自分が担当の案件なら直せます。削除はできません。'
            : 'メンバーは、ほかの人の案件は見るだけ。アドレスの番号を書き換えても、サーバーが断ります。')
    }
    box.addEventListener('change', draw)
    draw()
  }

  // ---- 注文 1 件の流れ（仕入れ・販売管理） ----
  DEMOS.flow = function (box) {
    var li = box.querySelectorAll('.fl-line li')
    var next = box.querySelector('[data-next]')
    var prev = box.querySelector('[data-prev]')
    var T = [
      ['発送された', '一つ前に戻す', '注文したばかりです。5 日たっても発送されないと、毎朝の画面に出ます。'],
      ['届いた', '一つ前に戻す', 'お店から発送されました。届くのを待ちます。'],
      ['請求書を出す', '一つ前に戻す', '商品が届きました。売り先ごとにまとめて、請求書を出せます。'],
      ['入金を割り当てる', '請求書を取り消す', '請求書を出しました。期限を過ぎると、毎朝の画面に出ます。'],
      ['入金済みです', '割り当てを取り消す', '入金と請求書がつながりました。これで、この注文の利益が確定です。']
    ]
    var at = 0
    function draw(hop) {
      li.forEach(function (x, i) {
        x.classList.toggle('done', i < at)
        if (i === at) x.setAttribute('aria-current', 'step')
        else x.removeAttribute('aria-current')
      })
      next.textContent = T[at][0]
      next.disabled = at === 4
      prev.textContent = T[at][1]
      prev.disabled = at === 0
      box.querySelector('[data-plabel]').textContent = at === 4 ? '利益（確定）' : '利益の見込み'
      box.querySelector('.fl-profit').classList.toggle('fixed', at === 4)
      say(box, T[at][2], hop)
    }
    next.addEventListener('click', function () { if (at < 4) { at++; draw(at === 4); if (at === 4) prev.focus() } })
    prev.addEventListener('click', function () { if (at > 0) { at--; draw(); if (at === 0) next.focus() } })
    draw()
  }

  // ---- 質問に答えるだけの仕訳（確定申告ノート） ----
  DEMOS.ledger = function (box) {
    function draw() {
      var a = box.querySelector('input[name=la]:checked')
      var pay = box.querySelector('input[name=lp]:checked')
      var total = Number(a.getAttribute('data-yen'))
      var biz = Math.floor(total * Number(box.querySelector('input[name=lr]:checked').value) / 100)
      var own = pay.value === '事業主借'
      var lines = [[a.value, biz]]
      // 私用の分は、事業のお金から払ったときだけ「事業主貸」として記録する
      if (total - biz > 0 && !own) lines.push(['事業主貸', total - biz])
      var body = box.querySelector('[data-lines]')
      body.textContent = ''
      lines.forEach(function (l) {
        var tr = document.createElement('tr')
        ;[l[0], yen(l[1]), pay.value, yen(l[1])].forEach(function (v) { var td = document.createElement('td'); td.textContent = v; tr.appendChild(td) })
        body.appendChild(tr)
      })
      say(box, yen(total) + ' 円のうち、' + (biz === total ? '全部が経費です。' : yen(biz) + ' 円が経費です。' + (own ? '私用の分は、帳簿に入れません。' : '私用の分は、事業のお金を自分で使った記録になります。')))
    }
    box.addEventListener('change', draw)
    draw()
  }

  document.querySelectorAll('[data-demo]').forEach(function (box) { DEMOS[box.getAttribute('data-demo')](box) })
})()
