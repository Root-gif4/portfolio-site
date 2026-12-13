// 最初の表示でちらつかないよう、<head> で明るさを決める（自分で選んだ明るさがあればそれ、なければ黒）
(function () {
  var t = null
  try { t = localStorage.getItem('pf-theme') } catch (e) { /* 保存できない環境 */ }
  if (t !== 'light' && t !== 'dark') t = 'dark' // 初めての人には、黒い画面で見せる
  document.documentElement.dataset.theme = t
  // ホームに入るときの動き。このタブで初めて来たときと、読み込み直したときは全部、それ以外は短く
  if (/^\/(index\.html)?$/.test(location.pathname) && !location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var seen = true
    try {
      var nav = performance.getEntriesByType('navigation')[0]
      seen = sessionStorage.getItem('pf-intro') === '1' && !(nav && nav.type === 'reload')
      sessionStorage.setItem('pf-intro', '1')
    } catch (e) { /* 覚えておけない環境では、短い動きだけ */ }
    document.documentElement.classList.add(seen ? 'enter' : 'intro')
  }
  document.documentElement.classList.add('js') // プログラムが動くときだけ、動き・絞り込みを使う
})()
