import re
d='/home/claude/kitchen-journal/'
p1=open(d+'src/p1.html').read()
p1=re.sub(r'<meta name="claude:[^>]*>\n','',p1)
p1=p1.replace('<div id="app" class="app"></div>','')
extra="""<style>
:root{--pb:max(10px,env(safe-area-inset-bottom,0px))}
@supports (height:100lvh){:root{--pb:max(10px,calc(env(safe-area-inset-bottom,0px) - clamp(0px,100lvh - 100dvh,60px)))}}
html,body{height:100%;overflow:hidden;margin:0}
body{position:relative}
.lock{position:absolute;inset:0;z-index:50;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:24px 20px var(--pb);overflow:auto}
.lock[hidden]{display:none}
.lockin{width:100%;max-width:380px;text-align:center}
.lkmark{width:64px;height:64px;border-radius:20px;background:var(--tint);color:var(--moss);display:flex;align-items:center;justify-content:center;margin:0 auto 12px}
.lkmark svg{width:32px;height:32px}
*{touch-action:manipulation}
.app{padding-bottom:var(--pb)}
.tabbar{margin-bottom:0}
.screen{padding-bottom:var(--pb)}
.sheet{padding-bottom:calc(22px + var(--pb))}
</style>"""
js=''.join(open(d+'src/'+f).read()+'\n' for f in ['appkey-licence.js','p2.js','p3.js','p4.js','p5.js','p6.js','p7.js','features.js','timerviz.js','importtext.js','magic-tab-bar.js','mtab.js','mostloved.js','daynight.js','uikit.js','pullhand.js','measure-slider.js','measure.js','licence.js','cloud.js','p8.js'])
head='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"><meta name="theme-color" content="#F1F5DF"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Pinch of Home"><meta name="apple-mobile-web-app-status-bar-style" content="default"><script>try{var t=localStorage.getItem("kj-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t);if(localStorage.getItem("kj-look")==="picnic")document.documentElement.setAttribute("data-look","picnic")}catch(e){}</script><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png"><link rel="icon" href="icons/favicon-32.png">'
extra=extra.replace('</style>',open(d+'src/magic-tab-bar.css').read()+open(d+'src/mtab.css').read()+open(d+'src/mostloved.css').read()+open(d+'src/daynight.css').read()+open(d+'src/uikit.css').read()+open(d+'src/measure-slider.css').read()+open(d+'src/measure.css').read()+'</style>')
out=head+p1+extra+'</head><body><div id="app" class="app"></div><script src="config.js"></script><script>\n'+js+'</script></body></html>'
open(d+'index.html','w').write(out)
print(len(out))
