import csv, sys
paths = [
    '/home/projects/face-photo-restorer/docs/pricing/cost-model.csv',
    '/home/projects/face-photo-restorer/docs/pricing/competitor-pricing-ledger.csv',
]
all_ok = True
for path in paths:
    print('===', path, '===')
    with open(path, newline='') as f:
        rdr = csv.reader(f)
        try:
            cols = next(rdr)
        except StopIteration:
            print('  EMPTY')
            continue
        print('  header cols:', len(cols))
        print('  header:', cols)
        for i, row in enumerate(rdr, start=2):
            if len(row) != len(cols):
                print(f'  row {i}: cols={len(row)} (expected {len(cols)})  content={row!r}')
                all_ok = False
    print()
sys.exit(0 if all_ok else 1)
