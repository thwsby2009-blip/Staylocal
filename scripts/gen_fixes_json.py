#!/usr/bin/env python3
"""從 src/services/*.ts 的詞庫陣列生成 fixes.json（App 遠端更新用）。

規則：shortInput=Record、phrases={en,bad[],good}、sourceFixes/places=
{context|null, wrong_pattern, wrong_flags, right}，context RegExp 序列化 '/pattern/flags'。
用法：python3 scripts/gen_fixes_json.py（在 repo 根目錄執行）
"""
import re, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def extract_fix_objects(block):
    items = []
    for m in re.finditer(r'\{\s*context:', block, re.S):
        start = m.start()
        depth = 0
        in_str = False
        str_char = ''
        end = start
        for i in range(start, len(block)):
            ch = block[i]
            if in_str:
                if ch == '\\':
                    continue
                if ch == str_char:
                    in_str = False
                continue
            if ch in ('"', "'"):
                in_str = True
                str_char = ch
                continue
            if ch == '{':
                depth += 1
            elif ch == '}':
                depth -= 1
                if depth == 0:
                    end = i + 1
                    break
        obj_text = block[start:end]
        ctx_m = re.search(r'context:\s*(null|[^,]+?),', obj_text)
        wrong_m = re.search(r'wrong:\s*(/[^/]+/[gi]*)', obj_text)
        right_m = re.search(r"right:\s*'([^']*)'", obj_text)
        if ctx_m and wrong_m and right_m:
            ctx_raw = ctx_m.group(1).strip()
            wrong_raw = wrong_m.group(1)
            right = right_m.group(1)
            context = None if ctx_raw == 'null' else ctx_raw
            wr_match = re.match(r'/(.*)/([gi]*)', wrong_raw)
            if wr_match:
                items.append({'context': context, 'wrong_pattern': wr_match.group(1), 'wrong_flags': wr_match.group(2), 'right': right})
    return items

ts = open(os.path.join(ROOT, 'src/services/translationService.ts'), encoding='utf-8').read()
places_ts = open(os.path.join(ROOT, 'src/services/taiwanPlaces.ts'), encoding='utf-8').read()

s0 = ts.index('const SHORT_INPUT_FIXES')
s1 = ts.index('\n}', s0)
short = dict(re.findall(r"(\w+):\s*'([^']*)'", ts[s0:s1]))

p0 = ts.index('const PHRASE_FIXES')
p1 = ts.index('/**\n * 來源預處理', p0)
phrase_block = ts[p0:p1]
phrases = []
for m in re.finditer(r"en:\s*'([^']*)',\s*bad:\s*\[([^\]]*)\],\s*good:\s*'([^']*)'", phrase_block, re.S):
    bad = [x.strip().strip("'") for x in m.group(2).split(',') if x.strip()]
    phrases.append({'en': m.group(1), 'bad': bad, 'good': m.group(3)})

so0 = ts.index('const SOURCE_FIXES')
so1 = ts.index('...PLACE_FIXES', so0)
source_fixes = extract_fix_objects(ts[so0:so1])

pl0 = places_ts.index('export const PLACE_FIXES')
place_fixes = extract_fix_objects(places_ts[pl0:])

data = {'version': 1, 'shortInput': short, 'phrases': phrases, 'sourceFixes': source_fixes, 'places': place_fixes}
out = os.path.join(ROOT, 'fixes.json')
open(out, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, indent=2))
print('shortInput:', len(short))
print('phrases:', len(phrases))
print('sourceFixes:', len(source_fixes))
print('places:', len(place_fixes))
print('total:', len(short) + len(phrases) + len(source_fixes) + len(place_fixes))
print('written to', out)
