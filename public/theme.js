// 最初の表示でちらつかないよう、<head> で明るさを決める（自分で選んだ明るさがあればそれ、なければ黒）
(function () {
  var t = null
  try { t = localStorage.getItem('pf-theme') } catch (e) { /* 保存できない環境 */ }
  if (t !== 'light' && t !== 'dark') t = 'dark' // 初めての人には、黒い画面で見せる
  document.documentElement.dataset.theme = t
  document.documentElement.classList.add('js') // プログラムが動くときだけ、動き・絞り込みを使う
})()
