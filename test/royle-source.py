"""Audit the claimed source line of each licensed 17-clue board. No solver needed."""
import hashlib, itertools, json, re, sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
mapping = json.loads((root / 'data/royle-provenance.json').read_text())
raw = Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(raw).hexdigest() == mapping['snapshot_sha256']
source = raw.decode('ascii').splitlines()
assert len(source) == 49151
bank = json.loads((root / 'src/bank.json').read_text())
p3 = list(itertools.permutations(range(3)))
perms = [tuple(t * 3 + c for t, group in zip(blocks, within) for c in group)
         for blocks in p3 for within in itertools.product(p3, repeat=3)]

def axes(a, b):
    return (perm for perm in perms if all(a[q] == b[j] for j, q in enumerate(perm)))

def equivalent(original, target):
    # Check all allowed row/column maps in both orientations. Clue counts prune
    # whole groups before testing the 17 nonzero cells and digit bijection.
    if original == target:
        return True
    counts = lambda a: [sum(ch != '0' for ch in row) for row in a]
    tgt = [target[i:i+9] for i in range(0, 81, 9)]
    src = [original[i:i+9] for i in range(0, 81, 9)]
    occupied = [(i, j, c) for i, row in enumerate(tgt) for j, c in enumerate(row) if c != '0']
    if len(occupied) != sum(counts(src)) or len(occupied) != 17:
        return False
    for s in (src, list(zip(*src))):
        rows = list(axes(counts(s), counts(tgt)))
        cols = list(axes(counts(zip(*s)), counts(zip(*tgt))))
        for rr in rows:
            for cc in cols:
                direct, inverse = {}, {}
                for i, j, digit in occupied:
                    value = s[rr[i]][cc[j]]
                    if (value == '0' or direct.setdefault(value, digit) != digit
                            or inverse.setdefault(digit, value) != value):
                        break
                else:
                    return True
    return False

seen = set()
for tier, numbers in mapping['source_lines_by_tier_zero_based'].items():
    boards = bank[int(tier)]
    assert len(boards) == len(numbers)
    for index, ((board, score), n) in enumerate(zip(boards, numbers)):
        assert 1 <= n <= len(source) and n not in seen, (tier, index, n)
        assert equivalent(source[n-1], board), (tier, index, n)
        seen.add(n)
assert len(seen) == 1361
sample = re.search(r"const sample = '([0-9]{81})'", (root/'src/core.js').read_text()).group(1)
assert sample == source[mapping['default_reference_source_line']-1]
extra = json.loads((root/'src/extra.json').read_text())
origins = json.loads((root/'data/extra-sources.json').read_text())['origin']
for tier, rows in extra.items():
    assert len(rows) == len(origins[tier])
    for index, ((board, score, _), n) in enumerate(zip(rows, origins[tier])):
        if isinstance(n, str):
            assert board.count('0') != 64
            continue
        assert 1 <= n <= len(source) and n not in seen and n != mapping['default_reference_source_line']
        assert board.count('0') == 64 and board == source[n-1], (tier, index, n)
        seen.add(n)
assert len(seen) == 3086
print('Verified 3,086 tier puzzles and the separate default example against the licensed snapshot.')
