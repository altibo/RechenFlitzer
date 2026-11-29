# Headless-Test v2: spielt alle 6 Welten komplett durch und macht Screenshots.
# python3 tools/shots.py [base_url]
import sys, time, os
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
OUT = 'shots/'
synth = open('tools/synth.js').read().replace('module.exports=', 'window.Synth=')
errors = []
ALL = ['dach', 'rennen', 'schleuder', 'gleiter', 'blasen', 'graben', 'apfel', 'monster', 'bruecke', 'piraten', 'sterne', 'angeln', 'bowling', 'asteroiden', 'dino', 'ski', 'zug', 'rakete', 'schneeball', 'klettern']
WORLDS = os.environ.get('ONLY', ','.join(ALL)).split(',')
MAXQ = int(os.environ.get('MAXQ', '15'))

def write_answer(pg, text, seed):
    box = pg.locator('#pad-canvas').bounding_box()
    strokes = pg.evaluate("""([t,s,w,h])=>{const r=Synth.rng(s);const size=Math.min(h*0.58,(w-110)/(t.length*0.95));let st=Synth.makeNumber(t,r,size);
      let mx=1e9,my=1e9,Mx=-1e9;st.forEach(a=>a.forEach(p=>{mx=Math.min(mx,p.x);my=Math.min(my,p.y);Mx=Math.max(Mx,p.x);}));
      const ox=Math.max(20,(w-90-(Mx-mx))/2)-mx, oy=h*0.2-my; return st.map(a=>a.map(p=>[p.x+ox,p.y+oy]));}""", [text, seed, box['width'], box['height']])
    for s in strokes:
        pg.mouse.move(box['x'] + s[0][0], box['y'] + s[0][1]); pg.mouse.down()
        for p in s[1::2]: pg.mouse.move(box['x'] + p[0], box['y'] + p[1])
        pg.mouse.up()

def do_action(pg, a):
    b = pg.locator('#stage').bounding_box(); X = lambda x: b['x'] + x; Y = lambda y: b['y'] + y
    if a['action'] == 'tap':
        pg.mouse.click(X(a['x']), Y(a['y']))
    elif a['action'] == 'drag':
        pg.mouse.move(X(a['x0']), Y(a['y0'])); pg.mouse.down()
        for k in range(1, 11): pg.mouse.move(X(a['x0'] + (a['x1'] - a['x0']) * k / 10), Y(a['y0'] + (a['y1'] - a['y0']) * k / 10))
        pg.mouse.up()
    elif a['action'] == 'hold':
        pg.mouse.move(X(a['x']), Y(a['y'])); pg.mouse.down(); pg.wait_for_timeout(int(a['ms'])); pg.mouse.up()
    elif a['action'] == 'rub':
        pts = a['pts']; pg.mouse.move(X(pts[0][0]), Y(pts[0][1])); pg.mouse.down()
        for p in pts[1:]: pg.mouse.move(X(p[0]), Y(p[1])); pg.wait_for_timeout(15)
        pg.mouse.up()

def play(pg, g, tag, gi, stats):
    pg.evaluate(f"RF.startRound('{g}')"); pg.wait_for_timeout(700)
    choice = pg.evaluate('RF.R.choice')
    wrong_at, i, shot_mid, shot_wrong, t0 = 3, 0, False, False, time.time()
    answered_q = None
    while not pg.evaluate("!document.getElementById('scr-results').classList.contains('hidden')"):
        if pg.evaluate('RF.R.results.length') >= MAXQ and MAXQ < 15: break
        if time.time() - t0 > 240: raise Exception('Timeout in ' + g + ' bei Aufgabe ' + str(pg.evaluate('RF.R.results.length')))
        st = pg.evaluate("({busy: RF.R.busy, n: RF.R.results.length, key: RF.R.q && RF.R.q.key + '#' + RF.R.n, ans: RF.R.q && RF.R.q.answer, wait: !!RF.R.wait})")
        n = st['n']; want_wrong = (n == wrong_at)
        if not st['busy'] and not choice and answered_q != st['key']:
            ans = str(st['ans']); txt = ans if not want_wrong else str((int(ans) + 1) % (10 ** len(ans)) or 1)
            answered_q = st['key']
            if n < 5:
                write_answer(pg, txt, 1000 + gi * 100 + n); stats['hw_n'] += 1
                pg.wait_for_timeout(250)
                if n == 2 and tag == 'portrait': pg.screenshot(path=OUT + f'{ALL.index(g)+1:02d}a_{g}_schreiben.png')
                pg.wait_for_function(f'RF.R.results.length > {n}', timeout=6000)
                res = pg.evaluate('RF.R.results[RF.R.results.length-1]')
                if (res is True) == (not want_wrong): stats['hw_ok'] += 1
                else: print('  HW miss: wrote', txt, 'recognized', pg.evaluate('RF.R.lastRec'))
            else:
                pg.keyboard.type(txt)
            continue
        a = pg.evaluate(f"RF.game.test && RF.game.test({'true' if want_wrong and choice and not st['busy'] else 'false'})")
        if a and (choice or st['busy']):
            do_action(pg, a)
            if a['action'] != 'tap' or not choice: stats['actions'][a['action']] = stats['actions'].get(a['action'], 0) + 1
            else: stats['actions']['tap'] = stats['actions'].get('tap', 0) + 1
        if n == wrong_at + 1 and not shot_wrong:
            pg.wait_for_timeout(350); shot_wrong = True
            pg.screenshot(path=OUT + (f'{ALL.index(g)+1:02d}b_{g}_falsch.png' if tag == 'portrait' else f'L{ALL.index(g)+1:02d}_{g}_quer_falsch.png'))
        if n == min(7, MAXQ - 1) and not shot_mid and st['busy'] == False:
            pg.wait_for_timeout(1300 if choice else 300); shot_mid = True
            pg.screenshot(path=OUT + (f'{ALL.index(g)+1:02d}c_{g}_spiel.png' if tag == 'portrait' else f'L{ALL.index(g)+1:02d}_{g}_quer.png'))
        pg.wait_for_timeout(120)
    pg.wait_for_timeout(500)
    r = pg.evaluate("({ok: RF.R.results.filter(Boolean).length, n: RF.R.results.length, score: RF.R.score, secs: Math.round((performance.now()-RF.R.t0)/1000)})")
    stats['worlds'][g] = r
    if tag == 'portrait' and MAXQ >= 15: pg.screenshot(path=OUT + f'{ALL.index(g)+1:02d}d_{g}_ergebnis.png')

def run(vp, tag, klasse, mobile=True):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        ctx = b.new_context(viewport=vp, device_scale_factor=2 if mobile else 1, is_mobile=mobile, has_touch=mobile, locale='de-DE')
        pg = ctx.new_page(); pg.on('console', lambda m: m.type == 'error' and errors.append(tag + ': ' + m.text)); pg.on('pageerror', lambda e: errors.append(tag + ': ' + str(e)))
        pg.goto(BASE); pg.wait_for_timeout(1200)
        stats = {'hw_ok': 0, 'hw_n': 0, 'actions': {}, 'worlds': {}}
        if tag == 'portrait':
            pg.screenshot(path=OUT + '01_klassenwahl.png')
            pg.locator('#class-cards .polaroid').nth(klasse - 1).click(); pg.wait_for_timeout(600)
            pg.screenshot(path=OUT + '02_start_menue.png'); pg.screenshot(path=OUT + '02b_start_menue_voll.png', full_page=True)
            pg.click('#btn-settings'); pg.wait_for_timeout(300); pg.screenshot(path=OUT + '03_eltern_einstellungen.png', full_page=True); pg.click('[data-back]')
        else:
            pg.evaluate(f"localStorage.setItem('rechenflitzer.v1', JSON.stringify({{settings:{{klasse:{klasse},input:'hand',sound:true,music:true,mix:{{}},topic:{{}},phase:2}}}}))"); pg.reload(); pg.wait_for_timeout(1000)
            pg.screenshot(path=OUT + 'L0_start_quer.png')
        pg.add_script_tag(content=synth)
        for gi, g in enumerate(WORLDS): play(pg, g, tag, gi, stats)
        pg.evaluate("RF.startRound('rennen')"); pg.wait_for_timeout(500)
        stats['fps_box'] = pg.evaluate("new Promise(r=>{let n=0,t0=performance.now();(function f(){n++;if(performance.now()-t0<2000)requestAnimationFrame(f);else r(n/2);})();})")
        b.close(); return stats
def auto_run():
    """Automatik: Lernweg auf der Startseite + Elternansicht nach einigen Aufgaben."""
    global OUT, MAXQ
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='de-DE')
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append('auto: ' + str(e)))
        pg.goto(BASE); pg.wait_for_timeout(1000)
        pg.locator('#class-cards .polaroid').nth(4).click(); pg.wait_for_timeout(600)
        pg.screenshot(path=OUT + 'A1_automatik_start.png')
        pg.add_script_tag(content=synth)
        keep = OUT; OUT = '/tmp/auto_'
        old = MAXQ; MAXQ = 12; st = {'hw_ok': 0, 'hw_n': 0, 'actions': {}, 'worlds': {}}
        for gname in ['apfel', 'klettern']:
            play(pg, gname, 'auto', 0, st)
            pg.evaluate("RF.show('home')"); pg.wait_for_timeout(500)
        MAXQ = old; OUT = keep
        pg.screenshot(path=OUT + 'A2_automatik_lernweg.png')
        pg.click('#btn-settings'); pg.wait_for_timeout(400); pg.screenshot(path=OUT + 'A3_automatik_eltern.png', full_page=True)
        prog = pg.evaluate("JSON.stringify(RF.store().auto).slice(0, 300)")
        b.close(); return {'worlds': st['worlds'], 'skills_touched': prog}

if __name__ == '__main__':
    if os.environ.get('AUTO'): print('auto', auto_run()); print('errors', errors[:10]); sys.exit()
    print('portrait K2', run({'width': 390, 'height': 844}, 'portrait', 2))
    MAXQ = int(os.environ.get('LMAXQ', '8'))
    print('landscape K3', run({'width': 844, 'height': 390}, 'landscape', 3))
    print('errors', errors[:10])
