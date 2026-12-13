"""サイトのページを組み立てる。

    py -3.11 src/build.py

src/works.json（作品の文章と写真）・src/pages/（本文の部品）・src/demos/（触れる見本）から、
public/ の中の HTML をまとめて作る。ヘッダー・フッターを直すときは、このファイルだけを直せば全ページに反映される。
public/ の *.html は書き出したものなので、直接は直さない（次に組み立てたときに消える）。
"""
from __future__ import annotations

import json
import re
from html import escape
from pathlib import Path

SRC = Path(__file__).resolve().parent
OUT = SRC.parent / "public"
SITE = "https://reon-portfolio.pages.dev"
CW = "https://crowdworks.jp/public/employees/4675967"
WORKS = json.loads((SRC / "works.json").read_text(encoding="utf-8"))
BY_NO = {w["no"]: w for w in WORKS}
CATS = [("data", "CSV・在庫・注文"), ("customer", "お客さん・予約"), ("money", "お金・帳簿"), ("life", "実際に使っているもの"), ("tool", "その場で使えるツール")]

EXT = '<svg class="ext" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>'


def part(name: str) -> str:
    return (SRC / name).read_text(encoding="utf-8")


def nb(words: list[str]) -> str:
    """文節ごとに折れるようにする（語の途中で改行しない）"""
    return "".join(f'<span class="nb">{escape(x)}</span>' for x in words)


def tests_total() -> int:
    n = 0
    for w in WORKS:
        for k, v in w["facts"]:
            if k == "自動テスト":
                n += int(re.match(r"(\d+)", v)[1])
    return n


def page(path: str, title: str, desc: str, body: str, here: str = "", demos: bool = False, viewer: bool = False) -> None:
    url = SITE + path
    full = f"{title}｜れおん" if path != "/" else title
    cur = lambda k: ' aria-current="page"' if here == k else ""
    html = f"""<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(full)}</title>
  <meta name="description" content="{escape(desc)}">
  <link rel="canonical" href="{url}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="{url}">
  <meta property="og:site_name" content="れおん ポートフォリオ">
  <meta property="og:locale" content="ja_JP">
  <meta property="og:title" content="{escape(full)}">
  <meta property="og:description" content="{escape(desc)}">
  <meta property="og:image" content="{SITE}/images/og.jpg">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="れおん 業務システム開発ポートフォリオ">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" href="/images/favicon-48.png" type="image/png" sizes="48x48">
  <link rel="apple-touch-icon" href="/images/apple-touch-icon.png">
  <link rel="stylesheet" href="/style.css">
  <script src="/theme.js"></script>
</head>
<body>
  <a class="skip" href="#main">本文へ移動</a>

  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="/" aria-label="れおん トップページへ">
        <img class="brand-mark" src="/images/brand.webp" width="36" height="36" alt="">
        <span>れおん<small>Portfolio</small></span>
      </a>
      <nav class="nav" aria-label="ページの案内">
        <a href="/"{cur("home")}>ホーム</a>
        <a href="/works/"{cur("works")}>作品</a>
        <a href="/about/"{cur("about")}>できること・進め方</a>
        <a href="/contact/"{cur("contact")}>ご相談</a>
      </nav>
      <button class="theme-toggle" type="button" id="themeToggle" aria-label="ライトモード・ダークモードを切り替える">
        <svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
        <svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      </button>
    </div>
  </header>

  <main id="main">
{body}
  </main>

  <footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        <p class="footer-name">れおん</p>
        <p>CSV・在庫・顧客・予約・帳簿の業務システムを作っています。</p>
      </div>
      <nav class="footer-links" aria-label="フッターの案内">
        <p class="footer-head">ページ</p>
        <ul>
          <li><a href="/">ホーム</a></li>
          <li><a href="/works/">作品</a></li>
          <li><a href="/about/">できること・進め方</a></li>
        </ul>
      </nav>
      <div class="footer-links">
        <p class="footer-head">ご相談</p>
        <ul>
          <li><a href="/contact/#inquiry">お問い合わせフォーム</a></li>
          <li><a href="{CW}" target="_blank" rel="noopener noreferrer">クラウドワークスのプロフィール</a></li>
        </ul>
      </div>
    </div>
    <div class="wrap footer-bottom">
      <p><a href="/privacy/">個人情報の取り扱いについて</a></p>
      <p>掲載している画面のデータは、すべて架空のものです。</p>
      <p>© 2026 れおん</p>
    </div>
  </footer>
{VIEWER if viewer else ""}
  <script src="/script.js" defer></script>
{'  <script src="/demos.js" defer></script>' if demos else ""}
</body>
</html>
"""
    # 数字と単位（2 件・8 つ など）が、行の変わり目で離れないようにする
    html = re.sub(r"(?<=\d) (?=[件つ点人段時回行か項個日分歳枚種])", "&nbsp;", html)
    f = OUT / path.strip("/") / "index.html" if not path.endswith(".html") else OUT / path.strip("/")
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text("\n".join(x.rstrip() for x in html.split("\n")), encoding="utf-8", newline="\n")


VIEWER = """
  <dialog id="viewer" class="viewer" aria-label="画面写真の拡大">
    <button type="button" class="viewer-close" aria-label="閉じる">×</button>
    <button type="button" class="viewer-nav prev" aria-label="前の写真">‹</button>
    <figure>
      <img id="viewerImg" alt="">
      <figcaption id="viewerCap"></figcaption>
    </figure>
    <button type="button" class="viewer-nav next" aria-label="次の写真">›</button>
  </dialog>
"""

CTA = """
    <section class="cta">
      <div class="wrap cta-inner">
        <div>
          <h2><span class="nb">「これ、うちでもできる？」</span><span class="nb">からどうぞ</span></h2>
          <p>作るものが決まっていなくてもかまいません。今の作業の流れを教えてください。</p>
        </div>
        <a class="btn btn-primary btn-big" href="/contact/">相談のしかたを見る</a>
      </div>
    </section>"""

STEPS = [
    ("ヒアリング", "今の業務の流れと、困っていることをうかがいます。"),
    ("要件定義・設計", "作るものと画面・データの形を資料にして、確認していただきます。"),
    ("開発・自動テスト", "決まりごとはテストで確かめながら作ります。"),
    ("セキュリティチェック", "20 項目を確認し、結果を表でお渡しします。"),
    ("納品・使い方の説明", "操作マニュアルつきでお渡しし、使い始めまでお手伝いします。"),
]


def steps_html() -> str:
    return '<ol class="steps" data-draw>' + "".join(f"<li><b>{a}</b><span>{b}</span></li>" for a, b in STEPS) + "</ol>"


# ------------------------------------------------------------ トップ

# ホームに入るときの動き：ばらばらの書き方（左）が、そろった表（右）になる
INTRO = [("2026年10月3日", "2026-10-03"), ("ＴＢ－０２０", "TB-020"), ("2,750円", "2,750"),
         ("2026/10/3", "2026-10-03"), ("ＴＳ－００１", "TS-001"), ("７，４４０", "7,440"),
         ("10月4日", "2026-10-04"), ("ＮＢ－５００", "NB-500"), ("２６４０円", "2,640"),
         ("2026/10/05", "2026-10-05"), ("ＭＧ－０１０", "MG-010"), ("１，６５０", "1,650")]


def intro_html() -> str:
    cells = "".join(f"<li><s>{a}</s><b>{b}</b></li>" for a, b in INTRO)
    return f"""    <div class="intro-screen" id="intro">
      <div class="intro-in" aria-hidden="true">
        <img src="/images/apple-touch-icon.png" width="180" height="180" alt="">
        <ul>{cells}</ul>
      </div>
      <button type="button" id="introSkip">とばす</button>
    </div>
"""

def home() -> None:
    rows, shots = [], []
    for i, w in enumerate(WORKS):
        s = w["shots"][0]
        rows.append(f"""            <li><a href="/works/{w['slug']}/" data-i="{i}">
              <img class="wl-thumb" src="/images/{s['src']}" width="{s['w']}" height="{s['h']}" alt="" loading="lazy">
              <span class="wl-text"><b>{nb(w['worry'])}</b><span class="wl-work">{escape(w['title'])}</span></span>
            </a></li>""")
        shots.append(f"""            <img class="vt-{w['slug']}" src="/images/{s['src']}" width="{s['w']}" height="{s['h']}" alt="" loading="lazy"{'' if i == 0 else ' hidden'}>""")
    body = f"""{intro_html()}    <section class="hero">
      <div class="wrap hero-grid">
        <div class="hero-text">
          <p class="kicker"><span class="nb">CSV・在庫・顧客・予約・帳簿の</span><span class="nb">業務システムを作る、</span><span class="nb">れおんです</span></p>
          <h1><span class="nb">毎月の</span><span class="nb">手作業を、</span><br><span class="nb">設計書と</span><span class="nb">テストの</span><span class="nb">付いた</span><br><span class="nb">システムに</span><span class="nb">置きかえます。</span></h1>
          <p class="lead">小さなお店や少人数の会社で、手作業の集計や管理に追われている方へ。どう変わるのか、この場で試せます。ボタンを押してみてください。</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="/works/">{len(WORKS)} の作品を見る</a>
            <a class="btn btn-ghost" href="/contact/"><span class="nb">相談の</span><span class="nb">しかたを見る</span></a>
          </div>
        </div>
        <div class="hero-demo">
{part("demos/csv.html")}
          <p class="demo-note">作品「業務データ処理ツール」のしくみを小さくした見本です。データは架空です。</p>
        </div>
      </div>
    </section>

    <section class="hello" aria-label="はじめまして">
      <div class="wrap hello-grid">
        <div class="hello-me">
          <img src="/images/apple-touch-icon.png" width="180" height="180" alt="">
          <div>
            <h2>はじめまして、れおんです</h2>
            <p>「これ、毎回手でやるの？」と思う作業を見つけて、しくみに変えるのが好きです。</p>
          </div>
        </div>
        <ul class="guide">
          <li><a href="/works/"><div><b>作ったものを見る</b><span>{len(WORKS)} の作品と、画面の写真</span></div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg></a></li>
          <li><a href="/about/"><div><b>頼めることと、流れを知る</b><span>できること・進め方・お渡しするもの</span></div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg></a></li>
          <li><a href="/contact/"><div><b>相談してみる</b><span>お問い合わせフォームと、クラウドワークス</span></div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg></a></li>
        </ul>
      </div>
    </section>

    <section class="section worries">
      <div class="wrap">
        <header class="section-head">
          <h2><span class="nb">困りごとから、</span><span class="nb">作品を探す</span></h2>
          <p>どれも、実際に動くところまで作っています。近いものを押すと、どう変わるかと、画面を見られます。</p>
        </header>
        <div class="wl-grid">
          <ol class="wl" data-worries>
{chr(10).join(rows)}
          </ol>
          <div class="wl-stage" aria-hidden="true">
{chr(10).join(shots)}
          </div>
        </div>
      </div>
    </section>

    <section class="section alt">
      <div class="wrap touch-grid">
        <div>
          <h2><span class="nb">写真だけでなく、</span><span class="nb">しくみを動かせます</span></h2>
          <p>予約システムでいちばん困るのは、同じ時間に 2 件入ってしまうこと。2 人が同時にボタンを押したらどうなるか、試してみてください。</p>
          <p class="touch-links">ほかにも：<a href="/works/inventory/#try">在庫の計算</a><a href="/works/tax-note/#try">質問に答えるだけの仕訳</a><a href="/works/resale-ops/#try">注文の流れ</a><a href="/works/crm/#try">権限の違い</a></p>
          <p class="touch-links">そのまま使えるツール：<a href="/works/seiribako/">あたまの整理ばこ</a><a href="/works/slide-mihoncho/">スライド見本帳</a></p>
        </div>
{part("demos/booking.html")}
      </div>
    </section>

    <section class="section">
      <div class="wrap process-grid">
        <div>
          <h2><span class="nb">うかがう所から、</span><span class="nb">使い始めるまで</span></h2>
          <p class="section-text">業務システムの作品は、すべてこの順で作りました。</p>
          <ul class="stats" aria-label="作品の数字">
            <li><span class="stat-label">作品</span><b>{len(WORKS)}<small>点</small></b></li>
            <li><span class="stat-label">自動テスト</span><b>{tests_total()}<small>件</small></b></li>
            <li><span class="stat-label">セキュリティチェック</span><b>20<small>項目</small></b></li>
          </ul>
          <p><a class="more" href="/about/">できることと、お渡しするものを見る</a></p>
        </div>
        {steps_html()}
      </div>
    </section>
{CTA}"""
    page("/", "れおん｜業務システム開発ポートフォリオ",
         f"CSV の自動処理・在庫・顧客・予約・帳簿など、手作業を置きかえる業務システムとツールの作品 {len(WORKS)} 点。しくみを実際に触って試せます。設計書・自動テスト・セキュリティチェックつき。",
         body, here="home", demos=True)


# ------------------------------------------------------------ 作品の一覧

def works() -> None:
    items = []
    for w in WORKS:
        s = w["shots"][0]
        badge = '<span class="can-try">そのまま使える</span>' if w["use"] else '<span class="can-try">触れる見本つき</span>' if w["demo"] or w["live"] else ""
        items.append(f"""          <li data-cats="{' '.join(w['cats'])}"><a href="/works/{w['slug']}/">
            <span class="wi-img"><img class="vt-{w['slug']}" src="/images/{s['src']}" width="{s['w']}" height="{s['h']}" alt="" loading="lazy"></span>
            <span class="wi-worry">{nb(w['worry'])}</span>
            <span class="wi-title">{escape(w['title'])}</span>
            <span class="wi-kind">{escape(w['kind'])}{badge}</span>
          </a></li>""")
    chips = '<button type="button" data-cat="" aria-pressed="true">すべて</button>' + "".join(
        f'<button type="button" data-cat="{k}" aria-pressed="false">{v}</button>' for k, v in CATS)
    body = f"""    <section class="section page-top">
      <div class="wrap">
        <header class="section-head">
          <h1>作品</h1>
          <p>業務を想定して作ったシステムが 5 つ、実際に使っているアプリが 3 つ、だれでもその場で使えるツールが 2 つあります。画面のデータは、すべて架空です。</p>
        </header>
        <div class="chips" role="group" aria-label="作品を絞り込む" data-filter>{chips}</div>
        <p class="chip-count" role="status" data-count></p>
        <ul class="wi" data-items>
{chr(10).join(items)}
        </ul>
      </div>
    </section>
{CTA}"""
    page("/works/", "作品", "在庫管理・顧客管理・予約受付・仕入れ販売・CSV 処理・家計簿・確定申告・考えごとの整理など、動くところまで作った作品の一覧です。", body, here="works")


# ------------------------------------------------------------ 作品ごとのページ

DEMO_TITLE = {
    "csv": (["散らかった CSV を、", "整えてみる"], "直せるものは直し、重複と空の金額は消さずに知らせます。"),
    "booking": (["ふたり同時に、", "予約してみる"], "予約の直前に空きを計算し直し、それでも重なったときはデータベースが 2 件目を断ります。"),
    "stock": (["入庫と出庫を、", "記録してみる"], "在庫数は保存していません。記録を足すと、計算し直されます。"),
    "perm": (["立場を変えて、", "できることを比べる"], "同じ画面でも、ログインした人と担当によって、できることが変わります。"),
    "flow": (["注文を 1 件、", "入金まで進めてみる"], "段階ごとに、できる操作が決まっています。間違えたら、一つ前に戻せます。"),
    "ledger": (["3 つの質問に、", "答えてみる"], "借方・貸方を知らなくても、答えを選ぶだけで仕訳ができます。"),
}


def detail(i: int) -> None:
    w = WORKS[i]
    nxt = WORKS[(i + 1) % len(WORKS)]
    def shot(s: dict, main: bool = False) -> str:
        load = "" if main else ' loading="lazy"'
        vt = f' class="vt-{w["slug"]}"' if main else ""
        return (f'<button type="button" class="shot" data-full="/images/{s["src"]}" data-caption="{escape(s["caption"])}">'
                f'<img{vt} src="/images/{s["src"]}" width="{s["w"]}" height="{s["h"]}" alt="{escape(s["alt"])}"{load}></button>')
    figs = []
    for s in w["shots"][1:]:
        head, _, text = s["caption"].partition("：")
        figs.append(f'          <figure class="screen" data-rise>{shot(s)}<figcaption><b>{escape(head)}</b>{escape(text)}</figcaption></figure>')
    links = ""
    if w["use"]:
        links += f'<a class="btn btn-primary" href="{w["use"]}">このツールを使ってみる</a>'
    if w["live"]:
        links += f'<a class="btn btn-primary" href="{escape(w["live"])}" target="_blank" rel="noopener noreferrer"><span class="nb">見本データで</span><span class="nb">アプリを試す</span>{EXT}</a>'
    if w["demo"]:
        links += '<a class="btn btn-primary" href="#try">しくみを触ってみる</a>'
    if w["repo"]:
        links += f'<a class="btn btn-ghost" href="{w["repo"]}" target="_blank" rel="noopener noreferrer"><span class="nb">コードと設計書を見る</span><span class="nb">（GitHub）</span>{EXT}</a>'
    demo = ""
    if w["demo"]:
        t, d = DEMO_TITLE[w["demo"]]
        demo = f"""
      <section class="section alt" id="try">
        <div class="wrap try-grid">
          <div>
            <h2>{nb(t)}</h2>
            <p>{escape(d)}</p>
            <p class="demo-note">しくみを伝えるための小さな見本です。実物の画面は、下の写真をご覧ください。</p>
          </div>
{part(f"demos/{w['demo']}.html")}
        </div>
      </section>"""
    s0 = w["shots"][0]
    body = f"""    <article data-gallery>
      <header class="work-head">
        <div class="wrap">
          <p class="crumb"><a href="/works/">作品</a></p>
          <div class="work-head-grid">
            <div>
              <h1>{escape(w['title'])}</h1>
              <p class="work-catch">{nb(w['catch'])}</p>
            </div>
            <div>
              <p class="work-desc">{escape(w['desc'])}</p>
              <div class="hero-actions">{links}</div>
            </div>
          </div>
          <figure class="work-main">{shot(s0, True)}<figcaption>{escape(s0['caption'])}</figcaption></figure>
        </div>
      </header>

      <section class="section">
        <div class="wrap">
          <h2><span class="nb">何が、</span><span class="nb">どう変わるか</span></h2>
          <div class="change">
            <p class="change-head" aria-hidden="true"><span>今まで</span><span>これから</span></p>
            <ul data-change>
{chr(10).join(f'              <li><span class="was"><em>今まで</em>{escape(a)}</span><i aria-hidden="true"></i><span class="now"><em>これから</em>{escape(b)}</span></li>' for a, b in w['change'])}
            </ul>
          </div>
        </div>
      </section>
{demo}
      <section class="section">
        <div class="wrap">
          <h2>画面</h2>
          <p class="section-text">押すと大きく表示されます。</p>
          <div class="screens n{len(figs)}">
{chr(10).join(figs)}
          </div>
        </div>
      </section>

      <section class="section rule">
        <div class="wrap point-grid">
          <h2>工夫した点</h2>
          <dl class="points">
{chr(10).join(f'            <div><dt>{escape(a)}</dt><dd>{escape(b)}</dd></div>' for a, b in w['points'])}
          </dl>
        </div>
      </section>

      <section class="section rule">
        <div class="wrap point-grid">
          <h2>作品の詳細</h2>
          <dl class="spec">
            <div><dt>種類</dt><dd>{escape(w['kind'])}</dd></div>
            <div><dt>使った技術</dt><dd>{escape('、'.join(w['tags']))}</dd></div>
{chr(10).join(f'            <div><dt>{escape(a)}</dt><dd>{escape(b)}</dd></div>' for a, b in w['facts'])}
          </dl>
        </div>
      </section>
    </article>

    <nav class="next" aria-label="次の作品">
      <a class="wrap" href="/works/{nxt['slug']}/">
        <span class="next-text"><span>次の作品</span><b>{nb(nxt['worry'])}</b><span>{escape(nxt['title'])}</span></span>
        <img class="vt-{nxt['slug']}" src="/images/{nxt['shots'][0]['src']}" width="{nxt['shots'][0]['w']}" height="{nxt['shots'][0]['h']}" alt="" loading="lazy">
      </a>
    </nav>
{CTA}"""
    page(f"/works/{w['slug']}/", w["title"], "".join(w["catch"]) + "。" + w["desc"][:70] + "…", body, here="works", demos=bool(w["demo"]), viewer=True)


# ------------------------------------------------------------ できること・進め方／ご相談／個人情報／404

def about() -> None:
    link = lambda *nos: "".join(f'<a href="/works/{BY_NO[n]["slug"]}/">{escape(BY_NO[n]["title"])}</a>' for n in nos)
    skills = [
        ("データ処理・自動化", "CSV・Excel 向けデータの整形、検証、照合、集計、レポート作成。毎月同じ手順でしている作業を、ボタンを押すだけにします。", "Python / pandas / Google Apps Script", link("01", "06")),
        ("業務アプリ・データベース", "在庫・備品・受発注などの管理ツール。数字がずれない・記録が消えないデータベースの設計。", "SQLite / PostgreSQL / SQLAlchemy / Streamlit", link("02", "08")),
        ("Webシステム・API", "ログイン・権限つきの業務システム、予約の受付、メールの自動送信、REST API の設計と開発。スマホでも使えます。", "React / TypeScript / FastAPI / Docker", link("03", "07", "05")),
        ("品質・資料", "自動テスト、設計書・操作マニュアル、20 項目のセキュリティチェック。ほかの人に引き継げる形で納品します。", "pytest / Vitest / pip-audit / npm audit", ""),
    ]
    sk = "".join(f'<div data-rise><dt>{a}</dt><dd>{b}</dd><dd class="skill-tech">{c}</dd>{f"<dd class=skill-works><span>作品</span>{d}</dd>" if d else ""}</div>'.replace("class=skill-works", 'class="skill-works"') for a, b, c, d in skills)
    docs = [
        ("動くシステム", "使い始めるところまで、お手伝いします。"),
        ("設計書", "何を、どんな決まりで作ったか。あとで直す人の手がかりになります。"),
        ("操作マニュアル", "毎日使う人が、迷わないための説明です。"),
        ("自動テスト", "直したときに、ほかが壊れていないかを機械が確かめます。"),
        ("セキュリティチェックの結果", "20 項目を、〇・×・該当なしの表にします。"),
    ]
    body = f"""    <section class="section page-top">
      <div class="wrap">
        <header class="section-head">
          <h1><span class="nb">できること・</span><span class="nb">進め方</span></h1>
          <p>小さなお店や少人数の会社の、手作業の集計や管理を、動くシステムに置きかえます。</p>
        </header>
        <dl class="skills">{sk}</dl>
      </div>
    </section>

    <section class="section alt">
      <div class="wrap point-grid">
        <div>
          <h2>進め方</h2>
          <p class="section-text">業務システムの作品は、すべてこの順で作りました。</p>
          <p class="note">開発には AI（Claude Code）も活用し、設計・テスト・資料づくりを早く・丁寧に進めています。</p>
        </div>
        {steps_html()}
      </div>
    </section>

    <section class="section">
      <div class="wrap point-grid">
        <div>
          <h2>お渡しするもの</h2>
          <p class="section-text">中身は、作品の GitHub でそのまま見られます。</p>
          <p><a class="more" href="https://github.com/Root-gif4/portfolio03-crm/tree/main/docs" target="_blank" rel="noopener noreferrer">顧客・案件管理システムの設計書を見る（GitHub）</a></p>
        </div>
        <dl class="points">{"".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in docs)}</dl>
      </div>
    </section>
{CTA}"""
    page("/about/", "できること・進め方", "データ処理の自動化、在庫・顧客・予約などの業務システム。ヒアリングから設計・テスト・納品までの進め方と、お渡しするもの。", body, here="about")


def contact() -> None:
    body = f"""    <section class="section page-top contact">
      <div class="wrap">
        <header class="section-head">
          <h1><span class="nb">ご相談・</span><span class="nb">お問い合わせ</span></h1>
          <p>「こんなことはできる？」という段階でもかまいません。ご覧になった場所によって、窓口が分かれています。</p>
        </header>
        <div class="contact-grid">
          <div class="contact-side">
{part("pages/contact-side.html")}
          </div>
{part("pages/contact-form.html")}
        </div>
      </div>
    </section>"""
    page("/contact/", "ご相談・お問い合わせ", "業務システムや自動化のご相談は、お問い合わせフォームまたはクラウドワークスからどうぞ。", body, here="contact")


def privacy() -> None:
    body = f"""    <section class="section page-top">
      <article class="wrap doc">
        <h1><span class="nb">個人情報の</span><span class="nb">取り扱いについて</span></h1>
{part("pages/privacy.html")}
        <p><a class="btn btn-ghost" href="/contact/"><span class="nb">ご相談・お問い合わせへ</span><span class="nb">戻る</span></a></p>
      </article>
    </section>"""
    page("/privacy/", "個人情報の取り扱いについて", "れおんのポートフォリオサイトの問い合わせフォームでお預かりする個人情報の取り扱いについて。", body)


def not_found() -> None:
    body = """    <section class="section page-top">
      <div class="wrap lost">
        <img src="/images/apple-touch-icon.png" width="180" height="180" alt="">
        <div>
          <h1><span class="nb">ページが</span><span class="nb">見つかりません</span></h1>
          <p>アドレスが変わったか、打ち間違いかもしれません。</p>
          <div class="hero-actions"><a class="btn btn-primary" href="/works/">作品の一覧を見る</a><a class="btn btn-ghost" href="/">トップへ戻る</a></div>
        </div>
      </div>
    </section>"""
    page("/404.html", "ページが見つかりません", "ページが見つかりませんでした。", body)


def extras() -> None:
    paths = ["/", "/works/", *[f"/works/{w['slug']}/" for w in WORKS], "/about/", "/contact/", "/privacy/"]
    tools = [w["use"] for w in WORKS if w["use"]]  # public/tools/ のツール（組み立てず、そのまま置いてある）
    (OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{SITE}{p}</loc></url>\n" for p in paths + tools) + "</urlset>\n", encoding="utf-8", newline="\n")
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8", newline="\n")
    old = OUT / "privacy.html"
    if old.exists():
        old.unlink()
    (OUT / "_redirects").write_text("/privacy.html /privacy/ 301\n", encoding="utf-8", newline="\n")
    print(f"{len(paths) + 1} ページを作りました（作品 {len(WORKS)}・自動テスト {tests_total()} 件）")


if __name__ == "__main__":
    home(); works()
    for n in range(len(WORKS)):
        detail(n)
    about(); contact(); privacy(); not_found(); extras()
