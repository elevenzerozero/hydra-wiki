(function () {
  if (window.__wiki && window.__wiki.v === 2) {
    s1.init({ src: window.__wiki.cv, dynamic: true })
    return
  }

  window.T = Object.assign({ imgSize: 0.5, speed: 0.03, cat: "" }, window.T || {})
  const CENTER = 0.6, FADE = 1, MAX = 40

  const cv = document.createElement("canvas")
  const P = window.__wiki = { v: 2, imgs: [], cv, lists: {} }

  const resize = () => { cv.width = innerWidth; cv.height = innerHeight }
  resize()
  addEventListener("resize", resize)
  s1.init({ src: cv, dynamic: true })

  T.img = (url) => {
    const im = new Image()
    im.crossOrigin = "anonymous"
    im.onload = () => {
      const a = Math.random() * Math.PI * 2
      P.imgs.push({ im, u: 0.5 + (Math.random() - 0.5) * CENTER, v: 0.5 + (Math.random() - 0.5) * CENTER,
                    dx: Math.cos(a), dy: Math.sin(a), age: 0 })
      while (P.imgs.length > MAX) P.imgs.shift()
    }
    im.src = url
  }

  const API = "https://commons.wikimedia.org/w/api.php?format=json&origin=*&"

  async function izKategorije(cat) {
    if (!P.lists[cat]) {
      let titles = [], cont = ""
      for (let n = 0; n < 4; n++) {
        const r = await fetch(API + "action=query&list=categorymembers&cmtype=file&cmlimit=500&cmtitle=" + encodeURIComponent("Category:" + cat) + cont)
        const d = await r.json()
        titles = titles.concat(d.query.categorymembers.map(m => m.title).filter(t => /\.(jpe?g|png)$/i.test(t)))
        if (!d.continue) break
        cont = "&cmcontinue=" + encodeURIComponent(d.continue.cmcontinue)
      }
      P.lists[cat] = titles
      console.log("wiki: " + cat + " ima " + titles.length + " slik")
    }
    const list = P.lists[cat]
    if (!list.length) return
    const title = list[Math.floor(Math.random() * list.length)]
    const r = await fetch(API + "action=query&prop=imageinfo&iiprop=url&iiurlwidth=600&titles=" + encodeURIComponent(title))
    const d = await r.json()
    const pg = Object.values(d.query.pages)[0]
    if (pg.imageinfo) T.img(pg.imageinfo[0].thumburl)
  }

  async function nakljucno() {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(API + "action=query&generator=random&grnnamespace=6&grnlimit=10&prop=imageinfo&iiprop=url|mime&iiurlwidth=600&_=" + Date.now() + i, { cache: "no-store" })
      const d = await r.json()
      const slike = Object.values(d.query.pages).filter(p => p.imageinfo && /^image\/(jpeg|png)/.test(p.imageinfo[0].mime))
      if (slike.length) { T.img(slike[Math.floor(Math.random() * slike.length)].imageinfo[0].thumburl); return }
    }
  }

  T.wiki = async () => {
    try {
      const cats = [].concat(T.cat || []).filter(Boolean)
      if (cats.length) await izKategorije(cats[Math.floor(Math.random() * cats.length)])
      else await nakljucno()
    } catch (e) { console.log("wiki: napaka", e) }
  }

  T.auto = (ms) => {
    clearInterval(P.timer)
    P.timer = setInterval(T.wiki, ms || 5000)
  }
  T.stop = () => clearInterval(P.timer)
  T.clear = () => { P.imgs.length = 0 }

  let last = performance.now()
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now
    const W = cv.width, H = cv.height, c = cv.getContext("2d")
    c.clearRect(0, 0, W, H)
    P.imgs = P.imgs.filter(w => {
      w.age += dt
      w.u += w.dx * T.speed * H / W * dt
      w.v += w.dy * T.speed * dt
      const k = T.imgSize * H / Math.max(w.im.width, w.im.height)
      const hw = w.im.width * k / 2, hh = w.im.height * k / 2
      const x = w.u * W, y = w.v * H
      if (x + hw < 0 || x - hw > W || y + hh < 0 || y - hh > H) return false
      c.globalAlpha = Math.min(1, w.age / FADE)
      c.drawImage(w.im, x - hw, y - hh, hw * 2, hh * 2)
      return true
    })
    c.globalAlpha = 1
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
})()
