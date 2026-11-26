# Headless-Test + Screenshots: python3 tools/shots.py [base_url]
import sys, json, time
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
OUT = 'shots/'
synth = open('tools/synth.js').read().replace('module.exports=', 'window.Synth=')
errors = []
def write_answer(pg, text, seed):
    # Ziffern als synthetische Handschrift-Striche mit der Maus ins Schreibfeld zeichnen
    box = pg.locator('#pad-canvas').bounding_box()
    strokes = pg.evaluate("""([t,s,w,h])=>{const r=Synth.rng(s);const size=Math.min(h*0.58,(w-110)/(t.length*0.95));let st=Synth.makeNumber(t,r,size);
      let mx=1e9,my=1e9,Mx=-1e9;st.forEach(a=>a.forEach(p=>{mx=Math.min(mx,p.x);my=Math.min(my,p.y);Mx=Math.max(Mx,p.x);}));
      const ox=Math.max(20,(w-90-(Mx-mx))/2)-mx, oy=h*0.2-my; return st.map(a=>a.map(p=>[p.x+ox,p.y+oy]));}""", [text, seed, box['width'], box['height']])
    for s in strokes:
        pg.mouse.move(box['x'] + s[0][0], box['y'] + s[0][1]); pg.mouse.down()
        for p in s[1::2]: pg.mouse.move(box['x'] + p[0], box['y'] + p[1])
        pg.mouse.up()
def run(vp, tag, mobile=True):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        ctx = b.new_context(viewport=vp, device_scale_factor=2 if mobile else 1, is_mobile=mobile, has_touch=mobile, locale='de-DE')
        pg = ctx.new_page(); pg.on('console', lambda m: m.type == 'error' and errors.append(m.text)); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(BASE); pg.wait_for_timeout(1200); pg.add_script_tag(content=synth)
        stats = {}
        if tag == 'portrait':
            pg.screenshot(path=OUT + '01_klassenwahl.png')
            pg.locator('#class-cards .polaroid').nth(1).click(); pg.wait_for_timeout(500)
            pg.screenshot(path=OUT + '02_start_menue.png'); pg.screenshot(path=OUT + '02b_start_menue_voll.png', full_page=True)
            pg.click('#btn-settings'); pg.wait_for_timeout(300); pg.screenshot(path=OUT + '03_eltern_einstellungen.png'); pg.click('[data-back]')
        else:
            pg.evaluate("localStorage.setItem('rechenflitzer.v1', JSON.stringify({settings:{klasse:3,input:'hand',sound:true,music:true,mix:{},topic:{}}}))"); pg.reload(); pg.wait_for_timeout(1000); pg.add_script_tag(content=synth)
            pg.screenshot(path=OUT + 'L1_start_quer.png')
        games = ['dach', 'rennen', 'schleuder']
        hw_ok = hw_n = 0
        for gi, g in enumerate(games):
            pg.evaluate(f"RF.startRound('{g}')"); pg.wait_for_timeout(700)
            for i in range(15):
                pg.wait_for_function('RF.R && !RF.R.busy', timeout=10000)
                ans = str(pg.evaluate('RF.R.q.answer'))
                wrong = (i == 3)
                txt = ans if not wrong else str((int(ans) + 1) % (10 ** len(ans)) or 1)
                if i < 6:  # Handschrift echt zeichnen
                    write_answer(pg, txt, 1000 + gi * 100 + i); hw_n += 1
                    pg.wait_for_timeout(250)
                    if i == 2 and tag == 'portrait': pg.screenshot(path=OUT + f'1{gi}a_{g}_schreiben.png')
                    pg.wait_for_timeout(700)
                    res = pg.evaluate('RF.R.results[RF.R.results.length-1]')
                    if (res is True) == (not wrong): hw_ok += 1
                    else: print('  HW miss: wrote', txt, 'recognized', pg.evaluate('RF.R.lastRec'))
                    if i == 3 and tag == 'portrait': pg.screenshot(path=OUT + f'1{gi}b_{g}_falsch.png')
                    if i == 5: pg.wait_for_timeout(250); pg.screenshot(path=OUT + (f'1{gi}c_{g}_spiel.png' if tag == 'portrait' else f'L2_{g}_quer.png'))
                    pg.wait_for_timeout(1400 if wrong else 200)
                else:
                    pg.keyboard.type(txt); pg.wait_for_timeout(300)
                    if i == 11 and gi == 0 and tag == 'portrait': pg.wait_for_timeout(500); pg.screenshot(path=OUT + '10e_dach_feuer_serie.png')
            pg.wait_for_selector('#scr-results:not(.hidden)', timeout=15000); pg.wait_for_timeout(500)
            if tag == 'portrait': pg.screenshot(path=OUT + f'1{gi}d_{g}_ergebnis.png')
        # fps probe
        pg.evaluate("RF.startRound('rennen')"); pg.wait_for_timeout(500)
        fps = pg.evaluate("new Promise(r=>{let n=0,t0=performance.now();(function f(){n++;if(performance.now()-t0<2000)requestAnimationFrame(f);else r(n/2);})();})")
        stats.update(hw_ok=hw_ok, hw_n=hw_n, fps_box=fps)
        b.close(); return stats
print('portrait', run({'width': 390, 'height': 844}, 'portrait'))
print('landscape', run({'width': 844, 'height': 390}, 'landscape'))
print('errors', errors[:10])
