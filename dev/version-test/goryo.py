# Dessine l'illustration d'exemple du Goryō (goryo.svg), dessin original.
import random
random.seed(7)
def flame(x,y,k,o=1):
    return f'<g transform="translate({x} {y}) scale({k})" opacity="{o}"><ellipse cy="6" rx="46" ry="52" fill="url(#glow)"/><path d="M0 34C-20 34-27 18-22 2-18-10-8-14-10-34 4-26 8-16 9-7c4-3 5-8 4-13C24-8 28 6 23 19 19 29 11 34 0 34Z" fill="#2f9e98"/><path d="M0 29C-11 29-15 18-11 8-8 1-3-2-3-13 6-4 13 6 12 17 11 25 6 29 0 29Z" fill="#c9fffa"/></g>'
def bolt(pts,w,o):
    d='M'+' L'.join(f'{x} {y}' for x,y in pts)
    return f'<path d="{d}" fill="none" stroke="#8fe6de" stroke-width="{w*4}" opacity="{o*.18}" stroke-linejoin="miter"/><path d="{d}" fill="none" stroke="#e9fffc" stroke-width="{w}" opacity="{o}" stroke-linejoin="miter"/>'
pos=[(x,y) for x,y in ((random.randint(20,580),random.randint(60,760)) for _ in range(60)) if not (225<x<370 and 90<y<530)][:26]
petals=''.join(f'<path transform="translate({x} {y}) rotate({random.randint(0,360)}) scale({random.uniform(.6,1.4):.2f})" d="M0 0C5-7 13-6 14 0 13 6 5 7 0 0Z" fill="{random.choice(["#d0604f","#b94a42","#e79a8b"])}" opacity="{random.uniform(.45,.95):.2f}"/>' for x,y in pos)
def ofuda(x,y,r,k,o):
    return f'<g transform="translate({x} {y}) rotate({r}) scale({k})" opacity="{o}"><path d="M-17-52H17V44L9 52 3 45-4 54-10 46-17 51Z" fill="#e6dcc0"/><path d="M-10-42H10M0-42V-20M-9-30H9M-7-14 7-8M7-16-8-4M0-2V30M-8 8H8M-6 20C-2 24 4 24 8 18" stroke="#a5362c" stroke-width="3.4" fill="none" stroke-linecap="round"/></g>'
mist=lambda y,o,c,s: f'<path d="M-20 {y}C60 {y-30*s} 120 {y+22*s} 200 {y-6*s}S330 {y-34*s} 420 {y}S560 {y+20*s} 640 {y-14*s}V820H-20Z" fill="{c}" opacity="{o}"/>'
wave=''.join(f'<path d="M{x} {y}q9-9 18 0 9-9 18 0" fill="none" stroke="#3a6c70" stroke-width="1.6"/>' for y in range(430,640,26) for x in range(196+(y//26%2)*18,400,36))
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#050b10"/><stop offset=".45" stop-color="#0e2a31"/><stop offset="1" stop-color="#0b1517"/></linearGradient>
<radialGradient id="moon"><stop stop-color="#f1fffb"/><stop offset=".7" stop-color="#bfe9e2"/><stop offset="1" stop-color="#7fc4be"/></radialGradient>
<radialGradient id="glow"><stop stop-color="#8fe6de" stop-opacity=".75"/><stop offset="1" stop-color="#2f9e98" stop-opacity="0"/></radialGradient>
<linearGradient id="robe" x2="0" y2="1"><stop stop-color="#16191f"/><stop offset=".55" stop-color="#1b2a33"/><stop offset="1" stop-color="#2f7f7d" stop-opacity="0"/></linearGradient>
<linearGradient id="slv" x2="0" y2="1"><stop stop-color="#20262e"/><stop offset="1" stop-color="#12181d"/></linearGradient>
<linearGradient id="face" x2="0" y2="1"><stop stop-color="#f6f7ee"/><stop offset="1" stop-color="#b9d3cd"/></linearGradient>
<clipPath id="rb"><path d="M232 330C200 420 170 560 150 760H450C430 560 400 420 368 330Z"/></clipPath>
<filter id="b"><feGaussianBlur stdDeviation="9"/></filter><filter id="b2"><feGaussianBlur stdDeviation="2.2"/></filter>
</defs>
<rect width="600" height="800" fill="url(#sky)"/>
<circle cx="300" cy="222" r="215" fill="url(#glow)" opacity=".7"/><circle cx="300" cy="222" r="150" fill="url(#moon)"/>
<g fill="#8fc7c1" opacity=".35"><circle cx="228" cy="176" r="20"/><circle cx="372" cy="148" r="13"/><circle cx="390" cy="262" r="26"/><circle cx="208" cy="270" r="11"/></g>
<path d="M-10 190C60 160 110 205 180 186S260 170 300 196 230 226 170 216 40 236-10 226Z" fill="#10252b" opacity=".92"/>
<path d="M610 118C540 96 500 140 430 126S350 140 372 158 480 160 520 156 590 170 610 158Z" fill="#10252b" opacity=".9"/>
{bolt([(86,-10),(120,92),(98,100),(142,196),(116,204),(150,300),(134,306),(158,392)],4,.95)}{bolt([(142,196),(176,240),(166,248),(196,290)],2,.7)}
{bolt([(520,-10),(494,70),(514,78),(470,170),(490,178),(452,262)],3,.75)}
<!-- toits d'une résidence de cour -->
<g fill="#07121a"><path d="M-20 610C40 596 60 574 74 540 88 574 120 596 176 606L168 618H150V700H10V618H-20Z"/><path d="M620 600C560 590 536 560 522 520 508 560 478 588 420 598L430 612H446V700H600V612H620Z"/><path d="M-20 660H620V800H-20Z"/></g>
<g fill="#d0604f" opacity=".75"><path d="M40 636h16v26H40zM74 636h16v26H74zM108 636h16v26h-16zM478 630h16v28h-16zM514 630h16v28h-16zM550 630h16v28h-16z"/></g>
{mist(640,.55,'#1d4a4d',1.1)}
<!-- halo du corps -->
<path d="M300 150C400 170 470 330 480 520 486 640 420 740 300 760 180 740 114 640 120 520 130 330 200 170 300 150Z" fill="#2f9e98" opacity=".35" filter="url(#b)"/>
<!-- cheveux dénoués -->
<g fill="none" stroke="#080b0f" stroke-linecap="round"><path stroke-width="13" d="M262 236C236 300 250 360 206 426M338 236C364 300 350 360 398 420"/><path stroke-width="5" d="M256 240C214 296 214 350 170 392M344 240C388 296 390 346 436 380M268 250C244 330 262 380 232 452M334 250C356 330 344 384 372 448"/></g>
<!-- robe -->
<path d="M232 330C196 420 166 570 128 770 200 730 240 790 300 756 360 790 400 730 472 770 434 570 404 420 368 330Z" fill="url(#robe)"/>
<g clip-path="url(#rb)" opacity=".75">{wave}</g>
<path d="M286 352C280 470 276 590 262 740M316 352C322 470 326 590 340 740" stroke="#8fe6de" stroke-opacity=".22" stroke-width="2" fill="none"/>
<!-- traîne blanche et pans déchirés -->
<path d="M168 560C120 600 116 670 60 700 110 704 140 690 164 664 150 710 120 740 96 760 160 748 196 700 206 640Z" fill="#17323a" opacity=".85"/>
<path d="M432 560C480 600 484 670 540 700 490 704 460 690 436 664 450 710 480 740 504 760 440 748 404 700 394 640Z" fill="#17323a" opacity=".85"/>
<!-- manches -->
<path d="M238 318C196 330 150 380 112 470 96 510 84 552 78 598 104 576 122 580 140 600 156 572 178 566 204 582 216 530 250 484 292 470L300 352Z" fill="url(#slv)" stroke="#3c7f80" stroke-width="1.6"/>
<path d="M362 318C404 330 450 380 488 470 504 510 516 552 522 598 496 576 478 580 460 600 444 572 422 566 396 582 384 530 350 484 308 470L300 352Z" fill="url(#slv)" stroke="#3c7f80" stroke-width="1.6"/>
<path d="M78 598C104 576 122 580 140 600 156 572 178 566 204 582L208 562C180 548 158 552 142 574 122 556 104 556 84 570Z" fill="#a5362c"/>
<path d="M522 598C496 576 478 580 460 600 444 572 422 566 396 582L392 562C420 548 442 552 458 574 478 556 496 556 516 570Z" fill="#a5362c"/>
<g fill="none" stroke="#5fb3ad" stroke-opacity=".55" stroke-width="2"><circle cx="158" cy="486" r="19"/><circle cx="442" cy="486" r="19"/><path d="M158 467v38M139 486h38M145 473l26 26M171 473l-26 26M442 467v38M423 486h38M429 473l26 26M455 473l-26 26"/></g>
<!-- col, buste -->
<path d="M246 322C262 300 280 296 300 296S338 300 354 322L336 356 300 372 264 356Z" fill="#14181e" stroke="#3c7f80" stroke-width="1.6"/>
<path d="M272 300 300 344 328 300 318 294 300 322 282 294Z" fill="#dfe9e2"/><path d="M279 303 300 336 321 303" fill="none" stroke="#a5362c" stroke-width="4"/>
<!-- mains et tablette de cour -->
<path d="M289 380 311 380 316 520 300 530 284 520Z" fill="#cbb98e"/><path d="M289 380 311 380 312 398H288Z" fill="#e8dbb6"/><path d="M297 404 294 512" stroke="#8a744a" stroke-width="1.6"/>
<path d="M262 468C272 456 290 456 306 462L314 474C304 472 298 474 312 482L308 492C298 488 296 490 304 498L298 505C280 500 266 494 256 488Z" fill="url(#face)"/>
<path d="M338 480C328 470 314 470 300 476L294 487 303 489 296 499 304 502 302 512C320 512 334 506 344 500Z" fill="url(#face)"/>
<!-- tête -->
<path d="M262 214C258 262 270 300 300 312 330 300 342 262 338 214 330 180 270 180 262 214Z" fill="url(#face)"/>
<path d="M264 246C270 280 282 302 300 312 318 302 330 280 336 246 330 276 316 292 300 294 284 292 270 276 264 246Z" fill="#6fa39f" opacity=".5"/>
<g fill="#2b3a40" opacity=".85"><ellipse cx="282" cy="207" rx="9" ry="4.500"/><ellipse cx="318" cy="207" rx="9" ry="4.500"/></g>
<path d="M268 236C274 226 288 228 294 240 286 246 274 245 268 236ZM332 236C326 226 312 228 306 240 314 246 326 245 332 236Z" fill="#0a1114"/>
<g fill="#8fe6de"><circle cx="283" cy="237.500" r="9" opacity=".45" filter="url(#b2)"/><circle cx="317" cy="237.500" r="9" opacity=".45" filter="url(#b2)"/></g><circle cx="283" cy="237" r="3.400" fill="#eafffc"/><circle cx="317" cy="237" r="3.400" fill="#eafffc"/>
<path d="M278 246C277 262 281 276 279 292M322 246C323 262 319 276 321 290" stroke="#a5362c" stroke-width="2.600" fill="none" stroke-linecap="round"/>
<path d="M300 236 296 262 303 263" stroke="#6d8f8b" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M287 279C294 273 306 273 313 279 308 288 292 288 287 279Z" fill="#1a0f12"/><path d="M291 278.500H309" stroke="#5b1f22" stroke-width="2"/>
<!-- coiffe de cour et son long pan -->
<path d="M334 168C386 150 410 190 402 240 396 290 420 320 446 326 408 338 376 300 380 246 384 204 366 186 338 188Z" fill="#0b0e13" stroke="#3c7f80" stroke-width="1.400"/>
<path d="M256 210C254 184 266 170 280 166L284 112C290 100 312 100 318 112L322 166C336 170 346 184 344 210 316 194 284 194 256 210Z" fill="#0d1116" stroke="#3c7f80" stroke-width="1.600"/><path d="M262 194C286 180 314 180 338 194" stroke="#5fb3ad" stroke-opacity=".6" stroke-width="2" fill="none"/>
<path d="M240 188 360 176" stroke="#cbb98e" stroke-width="4" stroke-linecap="round"/>
<path d="M266 206C258 236 262 262 250 292M334 206C342 236 338 262 350 292" stroke="#080b0f" stroke-width="6" fill="none" stroke-linecap="round"/>
{ofuda(98,330,-24,.85,.95)}{ofuda(508,392,19,.95,.95)}{ofuda(470,250,48,.55,.7)}
{flame(66,494,1.05)}{flame(538,500,.95)}{flame(196,86,.55,.85)}{flame(430,60,.5,.8)}{flame(222,664,.7,.9)}{flame(392,690,.8,.9)}
{mist(716,.5,'#2b6a6b',.9)}{mist(752,.75,'#123036',.8)}
{petals}
</svg>'''
open('goryo.svg','w').write(svg)
