#!/usr/bin/env python3
"""每次改完要上傳前執行：python3 bump.py
用時間戳產生新版本號，同時寫進 index.html、sw.js、version.json（三處一致，自動更新才會生效）。
只改 content.json 的內容時，不需要執行這個。"""
import re, time, json
v = time.strftime('1.%Y%m%d.%H%M')
def sub(f, pat, rep):
    s = open(f, encoding='utf8').read()
    n, c = re.subn(pat, rep, s, count=1)
    assert c == 1, f
    open(f, 'w', encoding='utf8').write(n)
sub('index.html', r'(<meta name="xp-ver" content=")[^"]*(")', r'\g<1>' + v + r'\g<2>')
sub('sw.js', r"var VER = '[^']*';", "var VER = '" + v + "';")
json.dump({'v': v}, open('version.json', 'w'))
print('版本', v)
