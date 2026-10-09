# 评审 I-3 的反证：在副本里写入这些内容，守卫应该失败
set -e
C="$1"; N=$(printf 'd%s' dds)
mkdir -p "$C/.github/workflows" "$C/scripts"
printf 'jobs:\n  sync:\n    steps:\n      - run: cat ~/App/%s/x\n' "$N" > "$C/.github/workflows/ci.yml"
printf '#!/bin/sh\ncp -r ~/App/%s/src .\n' "$N" > "$C/scripts/sync.sh"
printf '# 说明\n参考 ~/App/%s 的实现\n' "$N" > "$C/CLAUDE.md"
python3 - "$C/package.json" "$N" <<'PY'
import json,sys
p,n=sys.argv[1],sys.argv[2]
d=json.load(open(p)); d.setdefault('scripts',{})['sync:legacy']=f'node ~/App/{n}/a.js'
open(p,'w').write(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
PY
printf '{ "cmd": "node ~/App/%s/a.js" }\n' "$N" > "$C/extra.json"
printf '// %s note\n' "$N" >> "$C/tools/governance/src/seeds-phase1.ts"
python3 - "$C/packages/blocks/test/browser/touch-targets.test.tsx" "$N" <<'PY'
import sys
p,n=sys.argv[1],sys.argv[2]
t=open(p).read(); t+=f"\nexport const extra = {{ reason: '{n}' }}\n"; open(p,'w').write(t)
PY
