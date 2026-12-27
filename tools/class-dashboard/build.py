# Turns the raw fight results of test/measure.mjs into the dashboard's tables.
# Run: python3 tools/class-dashboard/build.py <folder of .jsonl results> <folder for the tables>
# index.html is the dashboard's page. Keep the tables out of the repo: they name a player's characters.
import json, glob, collections, os, sys
src, out = sys.argv[1], sys.argv[2]
NAMES = {'fighter': 'Fighter', 'knight': 'Knight', 'martial': 'Martial artist', 'thief': 'Thief', 'wizard': 'Wizard', 'summoner': 'Summoner', 'thaum': 'Thaumaturge'}
rows = [json.loads(l) for f in sorted(glob.glob(src + '/*.jsonl')) for l in open(f)]
by = lambda test, *keys: groups([r for r in rows if r['test'] == test], keys)
def groups(rs, keys):
    g = collections.defaultdict(list)
    for r in rs: g[tuple(r[k] for k in keys)].append(r)
    return g
mean = lambda xs: sum(xs) / len(xs)
def figures(v):
    # Damage a second is all damage over all fighting time. The two shares are of full health, a fight's average.
    t = sum(r['time'] for r in v)
    return {'health': v[0]['maxHp'], 'dps': round(sum(sum(r['dealt'].values()) for r in v) / t, 1), 'hurt': round(sum(r['taken'] for r in v) / t, 1),
            'taken_pct': round(100 * mean([r['taken'] / r['maxHp'] for r in v])), 'paid_pct': round(100 * mean([r['paid'] / r['maxHp'] for r in v])),
            'healed_ps': round(sum(sum(r['healed'].values()) for r in v) / t, 1), 'won_pct': round(100 * mean([r['won'] for r in v])), 'seconds': round(t / len(v))}
levels = [{'key': f'{c}-{l}', 'cls': c, 'name': NAMES[c], 'level': l, 'fights': len(v), **figures(v)} for (c, l), v in sorted(by('packs', 'cls', 'level').items())]
for r in levels:
    peers = [x for x in levels if x['level'] == r['level']]
    r['of'] = len(peers)
    r['rank_dps'] = 1 + sum(x['dps'] > r['dps'] for x in peers)
    r['rank_health'] = 1 + sum(x['health'] > r['health'] for x in peers)
    r['rank_hurt'] = 1 + sum(x['hurt'] < r['hurt'] for x in peers)
abilities = []
for (c, l), v in sorted(by('packs', 'cls', 'level').items()):
    t = sum(r['time'] for r in v)
    for kind in ('dealt', 'healed'):
        total = collections.Counter()
        for r in v:
            for k, n in r[kind].items(): total[k] += n
        whole = sum(total.values()) or 1
        for k, n in total.most_common():
            if n / whole >= 0.005: abilities.append({'key': f'{c}-{l}-{kind}-{k}', 'cls': c, 'level': l, 'kind': kind, 'ability': k, 'per_second': round(n / t, 1), 'share_pct': round(100 * n / whole, 1)})
bosses = [{'key': f'{c}-{k}', 'cls': c, 'name': NAMES[c], 'boss': v[0]['name'].removeprefix('the ').capitalize() if v[0]['name'].startswith('the ') else v[0]['name'], 'level': l, 'fights': len(v), 'won': sum(r['won'] for r in v), 'won_pct': round(100 * mean([r['won'] for r in v])),
           'seconds': round(mean([r['time'] for r in v])), 'dps': figures(v)['dps'], 'left_pct': round(100 * mean([r['left'] for r in v if r['won']])) if any(r['won'] for r in v) else None}
          for (c, l, k), v in sorted(by('bosses', 'cls', 'level', 'kind').items())]
act1 = []
for (c,), v in by('run', 'cls').items():
    killers = collections.Counter(b for r in v for b in r['by'])
    act1.append({'cls': c, 'name': NAMES[c], 'runs': len(v), 'finished': sum(r['won'] for r in v), 'minutes': round(mean([r['minutes'] for r in v]), 1), 'deaths': sum(r['deaths'] for r in v), 'deaths_per_run': round(mean([r['deaths'] for r in v]), 2),
                 'kills_per_run': round(mean([r['kills'] for r in v])), 'killers': ', '.join(f"{k.removeprefix('the ')} {n}" if n > 1 else k.removeprefix('the ') for k, n in killers.most_common(4)) or 'nobody'})
overall = []
for c in NAMES:
    b = [x for x in bosses if x['cls'] == c]; a = next((x for x in act1 if x['cls'] == c), None)
    late = [x for x in b if x['level'] >= 31]
    overall.append({'cls': c, 'name': NAMES[c], 'boss_fights': sum(x['fights'] for x in b), 'boss_deaths': sum(x['fights'] - x['won'] for x in b), 'boss_won_pct': round(100 * sum(x['won'] for x in b) / sum(x['fights'] for x in b)),
                    'late_won_pct': round(100 * sum(x['won'] for x in late) / sum(x['fights'] for x in late)), 'act1_deaths': a and a['deaths'], 'act1_minutes': a and a['minutes']})
mine = []
for (who,), v in by('mine', 'who').items():
    y, t = figures(v), figures([r for r in rows if r['test'] == 'typical' and r['who'] == who])
    for m, label, unit in (('dps', 'Damage a second', ''), ('health', 'Full health', ''), ('hurt', 'Damage taken a second', ''), ('taken_pct', 'Health lost to foes in a fight', '%'), ('won_pct', 'Fights won', '%'), ('seconds', 'Seconds to win', '')):
        mine.append({'key': f'{who}-{m}', 'who': who, 'cls': v[0]['cls'], 'level': v[0]['level'], 'metric': label, 'unit': unit, 'yours': y[m], 'typical': t[m]})
code = open(__file__).read()
measure = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../test/measure.mjs')).read()
for name, data in dict(levels=levels, abilities=abilities, bosses=bosses, act1=act1, overall=overall, mine=mine).items():
    json.dump({'rows': data, 'meta': [{'label': 'measure.mjs', 'value': measure, 'type': 'code', 'lang': 'javascript'}, {'label': 'build.py', 'value': code, 'type': 'code', 'lang': 'python'}]}, open(f'{out}/{name}.json', 'w'))
    print(name, len(data))
if '-v' in sys.argv:
    for r in overall + act1 + mine: print(r)
