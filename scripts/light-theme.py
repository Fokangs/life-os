# Regenerates light.css from style.css by mirroring lightness. Run after changing colours.
import re, colorsys
src = re.sub(r'/\*.*?\*/', '', open('apps/web/src/style.css').read(), flags=re.S)
def flip(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r/255, g/255, b/255)
    if s > .6 and .35 < l < .92:  # lime accent: darken so it stays readable as text
        l = .30
    else:
        l = 1 - l * .92
    return [round(x*255) for x in colorsys.hls_to_rgb(h, l, s)]
def hexsub(m):
    v = m[1]
    if len(v) < 6: v = ''.join(c*2 for c in v)
    return '#%02x%02x%02x' % tuple(flip(*[int(v[i:i+2], 16) for i in (0, 2, 4)])) + v[6:]
def rgbsub(m):
    r, g, b = int(m[1]), int(m[2]), int(m[3])
    if r == g == b == 0: return m[0]  # keep shadows dark
    return 'rgba(%d,%d,%d,' % tuple(flip(r, g, b))
out = []
for sel, body in re.findall(r'([^{}@]+)\{([^{}]*)\}', src):
    sel = sel.strip()
    if re.match(r'^(from|to|\d)', sel): continue
    decls = []
    for d in body.split(';'):
        if not re.search(r'#[0-9a-fA-F]{3}|rgba?\(', d) or 'url(' in d or 'shadow' in d: continue
        decls.append(re.sub(r'rgba\((\d+),\s*(\d+),\s*(\d+),', rgbsub, re.sub(r'#([0-9a-fA-F]{3,8})\b', hexsub, d.strip())))
    if decls:
        p = 'html[data-theme="light"]'
        sels = ','.join(p if s.strip() in (':root', 'html') else f'{p} {s.strip()}' for s in sel.split(','))
        out.append(sels + '{' + ';'.join(decls) + '}')
out.append('html[data-theme="light"]{color-scheme:light}')
open('apps/web/src/light.css', 'w').write('\n'.join(out) + '\n')
