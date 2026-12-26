"""Stills of chosen frames: python stills.py PROJECT film.js 25,90,135 out/prefix  (PROJECT holds three/)"""
import sys,subprocess,time,base64,os
from playwright.sync_api import sync_playwright
P,scene,frames,out=sys.argv[1],sys.argv[2],[int(x) for x in sys.argv[3].split(',')],sys.argv[4]
os.makedirs(os.path.dirname(os.path.abspath(out)),exist_ok=True)
srv=subprocess.Popen([sys.executable,P+'/three/serve.py','8871'],stdout=subprocess.DEVNULL)
time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':540,'height':960})
    pg.on('console',lambda m:print(m.type,m.text[:300]) if m.type=='error' else None); pg.on('pageerror',lambda e:print('ERR',e))
    pg.add_init_script("window.requestAnimationFrame=()=>0")
    pg.goto(f'http://localhost:8871/three/index.html?f={frames[0]}&scene={scene}')
    pg.wait_for_function('window.mp',timeout=150000,polling=300)
    for f in frames:
      t=time.time()
      d=pg.evaluate("async f=>{await mp.ready; mp.setFrame(f); return document.querySelector('canvas').toDataURL('image/jpeg',.92)}",f)
      open(f'{out}_{f}.jpg','wb').write(base64.b64decode(d.split(',')[1])); print(f,round(time.time()-t,1),flush=True)
    b.close()
finally: srv.kill()
