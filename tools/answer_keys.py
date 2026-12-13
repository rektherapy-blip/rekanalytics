#!/usr/bin/env python3
"""Practice Insights: answer keys.

Computes the expected value of every insight for each test scenario, straight from the clean
records the test files were generated from (test-data/<scenario>/truth/). This is a separate
implementation in a different language that shares no code with the tool, so the unit tests can
check the tool's file reading and math end to end.

Definitions follow DECISIONS.md ("How each number is calculated").
Run: python3 tools/answer_keys.py
"""
import json, os, datetime as dt
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TD = os.path.join(ROOT, 'test-data')
FEE, TARGET, LATE_FEE = 150.0, 25.0, 75.0
STATUS = {'Show': 'show', 'No show': 'noshow', 'Late canceled': 'late', 'Canceled': 'canceled', 'Clinician canceled': 'clinician'}

def D(s): return dt.date.fromisoformat(s)
def ratio(a, b): return a / b if b else None
def load(folder, name):
    p = os.path.join(folder, 'truth', name + '.json')
    return json.load(open(p)) if os.path.exists(p) else None

def month_add(ym, n):
    y, m = map(int, ym.split('-')); t = y * 12 + m - 1 + n
    return f'{t // 12}-{t % 12 + 1:02d}'

def days_in_month(ym):
    y, m = map(int, ym.split('-'))
    nxt = dt.date(y + (m == 12), m % 12 + 1, 1)
    return (nxt - dt.timedelta(days=1)).day

def flow(appts, data_start, anchor, eff_start):
    shows = defaultdict(list)
    for a in appts:
        if a['status'] == 'show': shows[a['client']].append(D(a['date']))
    r = dict(newClients=0, dropEligible=0, dropped=0, retEligible=0, retained=0)
    for days in shows.values():
        days.sort(); first = days[0]
        base_ok = first >= data_start + dt.timedelta(days=28) and first >= eff_start
        if base_ok: r['newClients'] += 1
        if base_ok and first <= anchor - dt.timedelta(days=28):
            r['dropEligible'] += 1
            if len(days) == 1: r['dropped'] += 1
        if base_ok and first <= anchor - dt.timedelta(days=84):
            r['retEligible'] += 1
            if sum(1 for d in days if d <= first + dt.timedelta(days=83)) >= 4: r['retained'] += 1
    r['dropoffRate'] = r['dropped'] / r['dropEligible'] if r['dropEligible'] >= 5 else None
    r['retentionRate'] = r['retained'] / r['retEligible'] if r['retEligible'] >= 5 else None
    return r

def active(appts, anchor, days=30):
    return len({a['client'] for a in appts if a['status'] == 'show' and anchor - dt.timedelta(days=days) < D(a['date']) <= anchor})

def compute(t, range_key, clinician=None):
    net_missed = max(FEE - LATE_FEE, 0)
    all_att = [dict(a, status=STATUS[a['status']]) for a in t['attendance']]
    att = [a for a in all_att if not clinician or a['clinician'] == clinician]
    anchor = max(D(a['date']) for a in all_att)
    data_start = min(D(a['date']) for a in all_att)
    rd = {'30': 30, '90': 90, '365': 365, 'all': None}[range_key]
    eff = max(anchor - dt.timedelta(days=rd - 1), data_start) if rd else data_start
    days = (anchor - eff).days + 1
    weeks = days / 7
    A = [a for a in att if eff <= D(a['date']) <= anchor]
    c = {k: sum(1 for a in A if a['status'] == k) for k in ['show', 'noshow', 'late', 'canceled', 'clinician']}
    total = len(A); missed = c['noshow'] + c['late']
    k = {'counts': dict(c, total=total), 'missedRate': ratio(missed, total),
         'overallRate': ratio(missed + c['canceled'] + c['clinician'], total), 'noShowRate': ratio(c['noshow'], total),
         'lostIncome': missed * net_missed, 'clinicianCanceledValue': c['clinician'] * FEE}
    wd_missed = [0] * 7
    for a in A:
        if a['status'] in ('noshow', 'late'): wd_missed[D(a['date']).weekday()] += 1
    top = max(range(7), key=lambda i: (wd_missed[i], -i)) if missed else None
    k['topDay'] = None if top is None else {'day': top, 'missed': wd_missed[top], 'share': wd_missed[top] / missed}
    # Repeat no-shows, last 90 days
    per = defaultdict(int)
    for a in att:
        if anchor - dt.timedelta(days=89) <= D(a['date']) <= anchor and a['status'] in ('noshow', 'late'): per[a['client']] += 1
    rep = [n for n in per.values() if n >= 2]
    k['repeat'] = {'count': len(rep), 'missed': sum(rep), 'lost': sum(rep) * net_missed}
    bym = defaultdict(int)
    for a in A:
        if a['status'] == 'show': bym[a['date'][:7]] += 1
    k['showsByMonth'] = dict(sorted(bym.items()))
    timed = [a for a in A if a.get('time')]
    if timed and len(timed) >= 0.5 * len(A):
        def part(tm):
            h, m = map(int, tm.split(':')); mins = h * 60 + m
            return 0 if mins < 720 else 1 if mins < 1020 else 2
        combos = defaultdict(int)
        for a in timed:
            if a['status'] in ('noshow', 'late'): combos[(D(a['date']).weekday(), part(a['time']))] += 1
        best = max(sorted(combos), key=lambda key: combos[key]) if combos else None
        # ties: the earliest (day, part) wins, matching the order we sort in
        if combos:
            mx = max(combos.values()); best = min(key for key in combos if combos[key] == mx)
        k['topSlot'] = None if best is None else {'day': best[0], 'part': best[1], 'missed': combos[best]}
    clin_count = 1 if clinician else max(1, len({a['clinician'] for a in A if a['clinician']}))
    spw = c['show'] / weeks if weeks else 0
    open_pw = max(TARGET * clin_count - spw, 0)
    k['capacity'] = {'showsPerWeek': spw, 'targetWeekly': TARGET * clin_count, 'openPerWeek': open_pw,
                     'openIncomePerMonth': open_pw * FEE * 52 / 12, 'fillRate': ratio(spw, TARGET * clin_count)}
    # Caseload
    f = flow(att, data_start, anchor, eff)
    f['activeClients'] = active(att, anchor)
    details = {d['client']: d for d in (t.get('details') or []) if not clinician or d.get('clinician') == clinician}
    last_any, last_show, n_show = {}, {}, defaultdict(int)
    for a in att:
        d = D(a['date'])
        last_any[a['client']] = max(last_any.get(a['client'], d), d)
        if a['status'] == 'show':
            n_show[a['client']] += 1; last_show[a['client']] = max(last_show.get(a['client'], d), d)
    quiet = 0
    for cl, last in last_show.items():
        gap = (anchor - last).days
        if n_show[cl] >= 3 and 21 <= gap <= 90 and last_any[cl] <= last:
            dd = details.get(cl)
            if dd and (dd['status'] != 'Active' or dd['next']): continue
            quiet += 1
    recent = [a for a in att if a['status'] == 'show' and anchor - dt.timedelta(days=89) <= D(a['date']) <= anchor]
    rc = len({a['client'] for a in recent})
    per_client_month = len(recent) / rc / 3 if rc else 0
    f['quietCount'] = quiet
    f['quietMonthlyValue'] = quiet * per_client_month * FEE
    k['caseload'] = f
    # Money
    inc = sorted(t.get('income') or [], key=lambda r: r['month'])
    if inc:
        last_m = inc[-1]['month']
        partial = last_m if anchor.strftime('%Y-%m') == last_m and anchor.day < days_in_month(last_m) - 2 else None
        start_m = eff.strftime('%Y-%m') if rd else inc[0]['month']
        rows = [r for r in inc if start_m <= r['month'] <= anchor.strftime('%Y-%m')]
        comp = [r for r in inc if r['month'] != partial]
        l3, p3 = comp[-3:], comp[-6:-3]
        g = sum(r['gross'] for r in rows)
        m = {'gross': g, 'client': sum(r['clientPayments'] for r in rows), 'insurance': sum(r['insurancePayments'] for r in rows),
             'cardFees': sum(r['cardFees'] for r in rows), 'net': sum(r['net'] for r in rows), 'monthCount': len(rows), 'partialMonth': partial}
        s3 = sum(r['gross'] for r in l3) if len(l3) == 3 else None
        sp3 = sum(r['gross'] for r in p3) if len(p3) == 3 else None
        m['trend'] = (s3 - sp3) / sp3 if s3 is not None and sp3 else None
        m['projection3'] = s3
        if not clinician:
            months = {r['month'] for r in rows}
            shows = sum(1 for a in all_att if a['status'] == 'show' and a['date'][:7] in months)
            m['grossPerSession'] = ratio(g, shows)
        k['income'] = m
    fees = [x for x in (t.get('fees') or []) if (not clinician or x['clinician'] == clinician) and eff <= D(x['date']) <= anchor]
    if fees:
        k['fees'] = {'count': len(fees), 'avgFee': sum(x['fee'] for x in fees) / len(fees)}
    bal = [b for b in (t.get('balances') or []) if not clinician or b['clinician'] == clinician]
    if bal:
        owing = [b['clientBalance'] for b in bal if b['clientBalance'] > 0]
        unb = [b['uninvoiced'] for b in bal if b['uninvoiced'] > 0]
        k['collections'] = {'clientOwed': sum(owing), 'owingClients': len(owing), 'unbilled': sum(unb), 'unbilledClients': len(unb),
                            'credits': sum(-b['clientBalance'] for b in bal if b['clientBalance'] < 0),
                            'insuranceOwed': sum(max(b['insuranceBalance'], 0) for b in bal)}
    ag = [a for a in (t.get('aging') or []) if not clinician or a['clinician'] == clinician]
    if ag:
        k['aging'] = {'past61': sum(a['past61'] for a in ag), 'pastDue': sum(a['past30'] + a['past60'] + a['past61'] for a in ag),
                      'chaseCount': sum(1 for a in ag if a['past61'] > 0 or a['past60'] > 0), 'total': sum(a['total'] for a in ag)}
    names = sorted({a['clinician'] for a in all_att if a['clinician']})
    if len(names) >= 2:
        bc = {}
        for n in names:
            ca = [a for a in all_att if a['clinician'] == n]
            cr = [a for a in ca if eff <= D(a['date']) <= anchor]
            ms = sum(1 for a in cr if a['status'] in ('noshow', 'late'))
            bc[n] = {'shows': sum(1 for a in cr if a['status'] == 'show'), 'missedRate': ratio(ms, len(cr)), 'lost': ms * net_missed,
                     'activeClients': active(ca, anchor)}
        k['byClinician'] = bc
    return k

def main():
    for name in sorted(os.listdir(TD)):
        folder = os.path.join(TD, name)
        if not os.path.isdir(os.path.join(folder, 'truth')): continue
        # Only use the reports that the scenario actually provides as files.
        files = {'income': 'income', 'balances': 'outstanding-balances', 'aging': 'client-invoice-aging', 'details': 'client-details', 'fees': 'appointment-status'}
        have = lambda f: any(os.path.exists(os.path.join(folder, f + e)) for e in ('.csv', '.xlsx'))
        t = {'attendance': load(folder, 'attendance')}
        for n, f in files.items():
            t[n] = load(folder, n) if have(f) else None
        keys = {r: compute(t, r) for r in ['30', '90', '365', 'all']}
        names = sorted({a['clinician'] for a in t['attendance'] if a['clinician']})
        if len(names) >= 2:
            keys['90|' + names[1]] = compute(t, '90', names[1])
        with open(os.path.join(folder, 'answer-key.json'), 'w') as fh:
            json.dump({'settings': {'fee': FEE, 'target': TARGET, 'lateFee': LATE_FEE}, 'keys': keys}, fh, indent=1)
        print('answer key:', name)

if __name__ == '__main__':
    main()
