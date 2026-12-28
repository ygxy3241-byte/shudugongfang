"""Cross-check the complete offline library with an independent exact-cover solver."""
import json
from pathlib import Path

def check(p):
    n = 6 if len(p) == 36 else 9
    h = n//3
    # Place a row for each possible assignment in the exact cover matrix.
    groups = {k:set() for k in range(4*n*n)}
    cols = {}
    for i, given in enumerate(map(int, p)):
        x, y = i%n, i//n
        box = (y//h)*(n//3) + x//3
        for d in ([given-1] if given else range(n)):
            options = (i, n*n+y*n+d, 2*n*n+x*n+d, 3*n*n+box*n+d)
            cols[(i,d)] = options
            for col in options:
                groups[col].add((i,d))
    results=[]
    values=[0]*(n*n)
    def solve():
        if not groups:
            results.append(values.copy())
            return
        chosen=min(groups,key=lambda k:len(groups[k]))
        for choice in list(groups[chosen]):
            removed=[]
            for col in cols[choice]:
                for row in groups[col]:
                    for other in cols[row]:
                        if other!=col:
                            groups[other].remove(row)
                removed.append(groups.pop(col))
            values[choice[0]]=choice[1]+1
            solve()
            if len(results)>1:
                return
            for col in reversed(cols[choice]):
                groups[col]=removed.pop()
                for row in groups[col]:
                    for other in cols[row]:
                        if other!=col:
                            groups[other].add(row)
    solve()
    assert len(results)==1,(p,len(results))
    return results[0]

if __name__=='__main__':
    sets=json.loads(Path('src/bank.json').read_text())
    extra=json.loads(Path('src/extra.json').read_text())
    seen={p for group in sets for p,_ in group}
    for tier, rows in extra.items():
        for p, score, _ in rows:
            assert p not in seen and score>800,(p,score)
            seen.add(p)
            sets[int(tier)].append([p,score])
    for idx, group in enumerate(sets):
        for p, _ in group:
            check(p)
        print('tier',idx,len(group),'unique',flush=True)
    examples=json.loads(Path('src/examples.json').read_text())
    items=[(key,position) for key,ex in examples.items() for position in [ex,*ex.get('more',[])]]
    for key,e in items:
        answer=check(e['p'])
        s=e['step']
        if s.get('place'):
            i,d=s['place']
            assert answer[i]==d,(key,'placement')
        for i,d in s['cuts']:
            assert answer[i]!=d,(key,'removal')
        for i,m in enumerate(e.get('remove',[])):
            assert not m & (1<<(answer[i]-1)),(key,'mask')
    print('verified',len(examples),'lessons,',len(items),'positions')
    print(check('000060300200000800670000000000840000100000020000300000003000570000201000050000000'))
