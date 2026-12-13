#!/usr/bin/env python3
"""Practice Insights: synthetic SimplePractice-style exports for tests and the public demo.

Every name, number and practice here is made up. Client names look like "Test Client A014".
Column layouts follow research/simplepractice-exports.md (from SimplePractice's public help pages).

For each scenario this writes, under test-data/<scenario>/:
  - the report files as CSV and Excel (.xlsx), shaped like SimplePractice exports
  - truth/*.json: the clean records the files were written from, used by answer_keys.py

Run: python3 tools/make_test_data.py
"""
import json, os, random, datetime as dt, struct, zlib
from openpyxl import Workbook

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'test-data')
EXPORT_DATE = dt.date(2026, 12, 11)  # a Friday; the "day the reports were exported"

SERVICES = {  # code: (fee, insurance allowed amount)
    '90791': (175, 140),  # first session (intake)
    '90837': (150, 118),  # 53+ minute session
    '90834': (130, 98),   # 38-52 minute session
    '90847': (160, 120),  # family / couples session
}

# Made-up insurance companies. What each pays is a share of the allowed amount above.
PAYERS = [('Northwind Health', 1.0), ('Summit Mutual', 0.84), ('Lakeshore Care Plan', 0.93), ('Prairie Benefits', 1.08)]

def payer_of(client, insured):
    if not insured:
        return None
    return PAYERS[int(''.join(ch for ch in client if ch.isdigit()) or 0) % len(PAYERS)][0]

def ins_amount(code, client):
    mult = dict(PAYERS)[payer_of(client, True)]
    return round(SERVICES[code][1] * mult)

def money(x):
    return '${:,.2f}'.format(x)

def us_date(d):
    return d.strftime('%m/%d/%Y')

# ------------------------------------------------------------------ simulation

def simulate(seed, start, end, clinicians, weekly_new, fee_scale=1.0, insurance_share=0.4,
             base=None, day_bias=None, clin_bias=None, first_drop=0.22, with_times=False, existing=True):
    """Simulate appointments for a practice.

    clinicians: list of (name, specialty, weekly_target)
    weekly_new: new clients per week per clinician
    base: status probabilities (show, noshow, late, canceled, clinician)
    day_bias: {weekday: extra no-show+late probability}
    """
    rng = random.Random(seed)
    base = base or {'noshow': 0.035, 'late': 0.035, 'canceled': 0.055, 'clinician': 0.015}
    day_bias = day_bias or {}
    clin_bias = clin_bias or {}
    appts, clients = [], {}
    n = 0
    for ci, (cname, specialty, target) in enumerate(clinicians):
        letter = chr(ord('A') + ci)
        # Existing caseload at the start of the data, plus a steady flow of new clients.
        arrivals = [start - dt.timedelta(days=rng.randint(30, 400)) for _ in range(int(target * 1.1) if existing else 0)]
        d = start
        while d <= end:
            # Poisson number of new clients this week
            k, p, lim = 0, 1.0, pow(2.718281828, -weekly_new)
            while True:
                p *= rng.random()
                if p < lim: break
                k += 1
            for _ in range(k):
                arrivals.append(d + dt.timedelta(days=rng.randint(0, 6)))
            d += dt.timedelta(days=7)
        for arrival in arrivals:
            n += 1
            name = f'Test Client {letter}{n:03d}'
            couples = specialty == 'couples' and rng.random() < 0.6
            insured = rng.random() < insurance_share
            cadence = rng.choice([7, 7, 7, 14]) if not couples else rng.choice([7, 14])
            wd = rng.choice([0, 1, 1, 2, 3, 3, 4] if specialty != 'child' else [0, 1, 2, 3, 3, 4])
            hour = rng.choice([8, 9, 10, 11, 13, 14, 15, 16, 17, 18] if specialty != 'child' else [15, 16, 16, 17, 17, 18])
            risk = rng.betavariate(1.2, 12)  # each client's own chance of missing
            pre_existing = arrival < start
            # How many sessions this client will have in total.
            if pre_existing:
                total = int(rng.expovariate(1 / 28)) + 3
            elif rng.random() < first_drop:
                total = 1
            else:
                total = int(rng.expovariate(1 / 18)) + 2
            first = arrival
            while first.weekday() != wd:
                first += dt.timedelta(days=1)
            sess = 0
            day = first
            # Pre-existing clients: skip forward to the data start
            done = 0
            if pre_existing:
                while day < start:
                    day += dt.timedelta(days=cadence)
            code_main = '90847' if couples else rng.choice(['90837', '90837', '90834'])
            last_show = None
            status_list = []
            while sess + done < total and day <= end + dt.timedelta(days=60):
                p_miss = base['noshow'] + base['late'] + day_bias.get(day.weekday(), 0) + clin_bias.get(cname, 0) + risk * 0.35
                r = rng.random()
                if r < p_miss * 0.5:
                    st = 'No show'
                elif r < p_miss:
                    st = 'Late canceled'
                elif r < p_miss + base['canceled']:
                    st = 'Canceled'
                elif r < p_miss + base['canceled'] + base['clinician']:
                    st = 'Clinician canceled'
                else:
                    st = 'Show'
                if day <= end:
                    code = '90791' if (not pre_existing and sess == 0) else code_main
                    fee = round(SERVICES[code][0] * fee_scale)
                    minute = rng.choice([0, 0, 0, 30])
                    appts.append({'client': name, 'clinician': cname, 'date': day.isoformat(),
                                  'time': f'{hour}:{minute:02d}' if with_times else None,
                                  'status': st, 'code': code, 'fee': fee, 'insured': insured})
                    status_list.append(st)
                    if st == 'Show':
                        last_show = day
                if st == 'Show':
                    sess += 1
                day += dt.timedelta(days=cadence)
            future = day if (sess + done < total and day > end) else None
            added = arrival if not pre_existing else arrival
            clients[name] = {'client': name, 'clinician': cname, 'insured': insured, 'added': added.isoformat(),
                             'last_show': last_show.isoformat() if last_show else None,
                             'next': future.isoformat() if future and future <= end + dt.timedelta(days=21) else None,
                             'couples': couples, 'specialty': specialty}
    appts.sort(key=lambda a: (a['date'], a['clinician'], a['client']))
    return appts, clients, rng


def build_reports(appts, clients, rng, end, group, card_rate=0.0315, collect_lag_days=12, seasonal=None):
    """From appointments, build the other reports as SimplePractice would show them."""
    seasonal = seasonal or {}
    # Income per month: clients pay at the session (card), insurance pays weeks later.
    income = {}
    balances = {}
    for a in appts:
        if a['status'] not in ('Show', 'No show', 'Late canceled'):
            continue
        d = dt.date.fromisoformat(a['date'])
        if a['status'] == 'Show':
            if a['insured']:
                copay = 30
                ins = ins_amount(a['code'], a['client'])
                pay_client_day, pay_ins_day = d, d + dt.timedelta(days=collect_lag_days + rng.randint(0, 25))
                a['ins_paid'] = ins if pay_ins_day <= end else 0
                a['ins_due'] = ins
            else:
                copay, ins = a['fee'], 0
                pay_client_day, pay_ins_day = d, None
        else:
            copay, ins = 75, 0  # late-cancel / no-show fee
            pay_client_day, pay_ins_day = d, None
        bal = balances.setdefault(a['client'], {'client': a['client'], 'clinician': a['clinician'], 'services': 0.0,
                                                'uninvoiced': 0.0, 'invoiced': 0.0, 'paid': 0.0, 'unpaid_items': []})
        bal['services'] += copay
        # Most clients pay at the session; some carry a balance; the last few days are not yet invoiced.
        if (end - d).days < 6 and rng.random() < 0.7:
            bal['uninvoiced'] += copay
            continue
        bal['invoiced'] += copay
        risk = 0.06 if not a['client'].endswith(('7', '3')) else 0.35
        if (end - d).days > 60:
            risk *= 0.25  # most old balances get paid or written off eventually
        if rng.random() < risk:
            bal['unpaid_items'].append((d, copay))
        else:
            bal['paid'] += copay
            m = pay_client_day.strftime('%Y-%m')
            if pay_client_day <= end:
                income.setdefault(m, {'client': 0.0, 'ins': 0.0})['client'] += copay
        if pay_ins_day and pay_ins_day <= end:
            m = pay_ins_day.strftime('%Y-%m')
            income.setdefault(m, {'client': 0.0, 'ins': 0.0})['ins'] += ins
    inc_rows = []
    for m in sorted(income):
        cp, ip = round(income[m]['client'], 2), round(income[m]['ins'], 2)
        fees = round(cp * card_rate, 2)
        inc_rows.append({'month': m, 'clientPayments': cp, 'insurancePayments': ip, 'gross': round(cp + ip, 2),
                         'cardFees': fees, 'net': round(cp + ip - fees, 2)})
    bal_rows, aging_rows = [], []
    for c, b in sorted(balances.items()):
        unpaid = round(sum(x[1] for x in b['unpaid_items']), 2)
        row = {'client': c, 'clinician': b['clinician'] if group else None, 'services': round(b['services'], 2),
               'uninvoiced': round(b['uninvoiced'], 2), 'invoiced': round(b['invoiced'], 2),
               'clientPaid': round(b['paid'], 2), 'clientBalance': unpaid,
               'insuranceBalance': round(rng.choice([0, 0, 0, 0, 98, 118, 236]) if clients[c]['insured'] else 0, 2)}
        bal_rows.append(row)
        if unpaid > 0:
            cur = p30 = p60 = p61 = 0.0
            for d, amt in b['unpaid_items']:
                due = d + dt.timedelta(days=15)
                late = (end - due).days
                if late <= 0: cur += amt
                elif late <= 30: p30 += amt
                elif late <= 60: p60 += amt
                else: p61 += amt
            aging_rows.append({'client': c, 'clinician': b['clinician'] if group else None, 'current': round(cur, 2),
                               'past30': round(p30, 2), 'past60': round(p60, 2), 'past61': round(p61, 2),
                               'total': round(cur + p30 + p60 + p61, 2)})
    # A few clients with a credit (prepaid), shown as negative balances.
    for row in bal_rows[:: max(1, len(bal_rows) // 4)][:3]:
        if row['clientBalance'] == 0:
            row['clientBalance'] = -75.0
    details = []
    for c, info in sorted(clients.items()):
        last = info['last_show']
        if last and (end - dt.date.fromisoformat(last)).days <= 60:
            status = 'Active'
        elif last:
            status = 'Inactive'
        else:
            status = rng.choice(['Inactive', 'Prospective'])
        details.append({'client': c, 'clientType': 'Couple' if info['couples'] else 'Adult', 'added': info['added'],
                        'clinician': info['clinician'] if group else None, 'last': last,
                        'next': info['next'] if status == 'Active' else None, 'status': status,
                        'payer': payer_of(c, info['insured'])})
    fees = [{'date': a['date'], 'client': a['client'], 'clinician': a['clinician'] if group else None,
             'code': a['code'], 'fee': a['fee'], 'insured': a['insured'],
             'insPaid': a.get('ins_paid', 0), 'insUnpaid': a.get('ins_due', 0) - a.get('ins_paid', 0)} for a in appts if a['status'] == 'Show']
    return {'income': inc_rows, 'balances': bal_rows, 'aging': aging_rows, 'details': details, 'fees': fees}

# ------------------------------------------------------------------ writers

def att_table(appts, group, with_times=False, location=False):
    head = ['Client', 'Clinician Name', 'Date of service'] + (['Time'] if with_times else []) + (['Location'] if location else []) + ['Status']
    rows = []
    for a in appts:
        r = [a['client'], a['clinician'], us_date(dt.date.fromisoformat(a['date']))]
        if with_times:
            h, m = map(int, a['time'].split(':'))
            r.append(dt.time(h, m).strftime('%I:%M %p').lstrip('0'))
        if location:
            r.append('Main office')
        r.append(a['status'])
        rows.append(r)
    return head, rows

def bal_table(bal, group, insurance=True):
    head = ['Client'] + (['Clinician'] if group else []) + ['Services provided', 'Uninvoiced', 'Invoiced', 'Client paid', 'Client balance'] + (['Insurance paid', 'Insurance write off', 'Insurance balance'] if insurance else [])
    rows = []
    for b in bal:
        cb = b['clientBalance']
        r = [b['client']] + ([b['clinician']] if group else []) + [money(b['services']), money(b['uninvoiced']), money(b['invoiced']), money(b['clientPaid']),
             (money(-cb) + ' CR') if cb < 0 else money(cb)]
        if insurance:
            r += [money(0), money(0), money(b['insuranceBalance'])]
        rows.append(r)
    return head, rows

def aging_table(aging, group):
    head = ['Client'] + (['Primary clinician'] if group else []) + ['Current', '1 - 30 days past due', '31 - 60 days past due', '61+ days past due', 'Total balance']
    fm = lambda x: money(x) if x else '--'
    rows = [[a['client']] + ([a['clinician']] if group else []) + [fm(a['current']), fm(a['past30']), fm(a['past60']), fm(a['past61']), money(a['total'])] for a in aging]
    return head, rows

def income_table(inc):
    head = ['Month', 'Client payments', 'Insurance payments', 'Gross income', 'Credit card fees', 'Net income']
    rows = [[dt.date.fromisoformat(r['month'] + '-01').strftime('%B %Y'), money(r['clientPayments']), money(r['insurancePayments']),
             money(r['gross']), money(r['cardFees']), money(r['net'])] for r in inc]
    return head, rows

def details_table(details, group):
    head = ['Client', 'Client type', 'Date added'] + (['Primary clinician'] if group else []) + ['Last appointment', 'Next appointment', 'Address', 'City', 'State', 'ZIP', 'Phone number', 'Email', 'Primary insurance', 'Insurance ID', 'Status']
    rows = []
    for i, d in enumerate(details):
        f = lambda x: us_date(dt.date.fromisoformat(x)) if x else ''
        rows.append([d['client'], d['clientType'], f(d['added'])] + ([d['clinician']] if group else []) +
                    [f(d['last']), f(d['next']), '123 Example St', 'Sampletown', 'NE', '00000', '555-0100', f'test.client{i}@example.com', d.get('payer') or '', 'TEST-0000' if d.get('payer') else '', d['status']])
    return head, rows

def fees_table(fees, group):
    head = ['Date of service', 'Client', 'Clinician', 'Service code', 'Rate per unit', 'Units', 'Total fee', 'Status', 'Charge', 'Uninvoiced', 'Paid', 'Unpaid', 'Status', 'Charge', 'Paid', 'Write Off', 'Unpaid']
    rows = []
    for f in fees:
        ins_amt = f['insPaid'] + f['insUnpaid'] if f['insured'] else 0
        client_amt = 30 if f['insured'] else f['fee']
        ins_status = '--' if not f['insured'] else ('Paid' if f['insUnpaid'] == 0 else 'Unpaid')
        rows.append([us_date(dt.date.fromisoformat(f['date'])), f['client'], f['clinician'] or 'Clinician Ash', f['code'], money(f['fee']), '1', money(f['fee']),
                     'Paid', money(client_amt), money(0), money(client_amt), money(0),
                     ins_status, money(ins_amt), money(f['insPaid']), money(0), money(f['insUnpaid'])])
    return head, rows

def demographics(clients, end):
    """Made-up demographics for every client, as the Client demographics report would list them.
    Uses its own random generator so the other reports don't change."""
    rng = random.Random(len(clients) * 7919)
    out = []
    pick = lambda opts: rng.choices([o for o, _ in opts], [w for _, w in opts])[0]
    for c, info in sorted(clients.items()):
        if info.get('specialty') == 'child':
            age = rng.randint(6, 17)
        elif info.get('couples'):
            age = rng.randint(26, 62)
        else:
            age = int(min(max(rng.gauss(36, 12), 18), 82))
        born = end - dt.timedelta(days=age * 365 + rng.randint(0, 364))
        age_now = end.year - born.year - ((end.month, end.day) < (born.month, born.day))
        sex = pick([('Female', 62), ('Male', 36), ('', 2)])
        gender = pick([('Woman', 58), ('Man', 34), ('Non-binary', 4), ('Prefer not to say', 2), ('', 2)])
        if gender == 'Woman' and sex == 'Male': gender = 'Man'
        if gender == 'Man' and sex == 'Female': gender = 'Woman'
        race = pick([('White', 58), ('Black or African American', 13), ('Asian', 7), ('Hispanic or Latino', 12), ('Two or more races', 4),
                     ('American Indian or Alaska Native', 1), ('Prefer not to say', 2), ('', 3)])
        lang = pick([('English', 88), ('Spanish', 8), ('Vietnamese', 1), ('', 3)])
        city = pick([('Sampletown', 46), ('Riverside Falls', 22), ('Oak Hollow', 14), ('Millbrook', 9), ('Cedar Point', 4), ('Lakeview', 3), ('', 2)])
        missing_age = rng.random() < 0.04
        out.append({'client': c, 'age': None if missing_age else age_now, 'dob': None if missing_age else born.isoformat(),
                    'sex': sex, 'gender': gender, 'race': race, 'language': lang, 'city': city,
                    'relationship': rng.choice(['Single', 'Married', 'Partnered', '']), 'employment': rng.choice(['Employed', 'Student', 'Retired', ''])})
    return out

def demographics_table(demo):
    head = ['Client', 'Contact', 'Age', 'Date of Birth', 'Sex', 'Gender Identity', 'Race', 'Relationship Status', 'Employment Status', 'Preferred Language', 'City', 'ZIP']
    rows = [[d['client'], '', '' if d['age'] is None else str(d['age']), us_date(dt.date.fromisoformat(d['dob'])) if d['dob'] else '', d['sex'], d['gender'], d['race'],
             d['relationship'], d['employment'], d['language'], d['city'], '00000'] for d in demo]
    return head, rows

def write_csv(path, head, rows, pre=None, post=None):
    import csv
    with open(path, 'w', newline='', encoding='utf-8') as fh:
        w = csv.writer(fh)
        for r in pre or []: w.writerow(r)
        w.writerow(head)
        for r in rows: w.writerow(r)
        for r in post or []: w.writerow(r)

def write_xlsx(path, head, rows, numeric_dates=True):
    wb = Workbook(); ws = wb.active; ws.title = 'Report'
    ws.append(head)
    for r in rows:
        out = []
        for h, v in zip(head, r):
            if numeric_dates and isinstance(v, str) and len(v) == 10 and v[2] == '/' and v[5] == '/':
                out.append(dt.datetime.strptime(v, '%m/%d/%Y'))
            elif isinstance(v, str) and v.startswith('$') and not v.endswith('CR'):
                out.append(float(v[1:].replace(',', '')))
            else:
                out.append(v)
        ws.append(out)
    wb.save(path)

def write_truth(folder, appts, rep, settings_note=None):
    t = os.path.join(folder, 'truth'); os.makedirs(t, exist_ok=True)
    def dump(name, obj):
        with open(os.path.join(t, name + '.json'), 'w') as fh: json.dump(obj, fh, indent=0)
    dump('attendance', [{'client': a['client'], 'clinician': a['clinician'], 'date': a['date'], 'time': a['time'], 'status': a['status']} for a in appts])
    if rep:
        dump('income', rep['income']); dump('balances', rep['balances']); dump('aging', rep['aging'])
        dump('details', rep['details']); dump('fees', rep['fees'])
        if 'demographics' in rep: dump('demographics', rep['demographics'])

def write_scenario(name, appts, clients, rng, end, group, with_times=False, formats=('csv', 'xlsx'), reports=True):
    folder = os.path.join(OUT, name); os.makedirs(folder, exist_ok=True)
    rep = build_reports(appts, clients, rng, end, group) if reports else None
    tables = {'attendance': att_table(appts, group, with_times)}
    if rep:
        tables.update({'outstanding-balances': bal_table(rep['balances'], group), 'client-invoice-aging': aging_table(rep['aging'], group),
                       'income': income_table(rep['income']), 'client-details': details_table(rep['details'], group),
                       'appointment-status': fees_table(rep['fees'], group)})
        rep['demographics'] = demographics(clients, end)
        tables['client-demographics'] = demographics_table(rep['demographics'])
    for t, (head, rows) in tables.items():
        if 'csv' in formats: write_csv(os.path.join(folder, t + '.csv'), head, rows)
        if 'xlsx' in formats: write_xlsx(os.path.join(folder, t + '.xlsx'), head, rows)
    write_truth(folder, appts, rep)
    return rep, tables

# ------------------------------------------------------------------ scenarios

def main():
    os.makedirs(OUT, exist_ok=True)
    end = EXPORT_DATE
    year_ago = end - dt.timedelta(days=364)

    # 1. Solo practice, 12 months, about 25 sessions a week
    appts, clients, rng = simulate(11, year_ago, end, [('Clinician Ash', 'general', 26)], weekly_new=1.3,
                                   day_bias={1: 0.05})
    write_scenario('solo-12-months', appts, clients, rng, end, group=False)

    # 2. Group practice, 6 clinicians, Clinician column and appointment times
    clin6 = [('Clinician Ash', 'general', 24), ('Clinician Birch', 'couples', 20), ('Clinician Cedar', 'child', 22),
             ('Clinician Maple', 'general', 18), ('Clinician Oak', 'trauma', 16), ('Clinician Pine', 'general', 25)]
    appts, clients, rng = simulate(22, year_ago, end, clin6, weekly_new=1.0, with_times=True,
                                   clin_bias={'Clinician Cedar': 0.05})
    write_scenario('group-6-clinicians', appts, clients, rng, end, group=True, with_times=True)

    # 3. New practice, 2 months of data
    start = end - dt.timedelta(days=60)
    appts, clients, rng = simulate(33, start, end, [('Clinician Ash', 'general', 8)], weekly_new=1.6, existing=False)
    appts = [a for a in appts if a['date'] >= start.isoformat()]
    write_scenario('new-practice-2-months', appts, clients, rng, end, group=False)

    # 4. Messy export
    appts, clients, rng = simulate(44, end - dt.timedelta(days=180), end, [('Clinician Ash', 'general', 15), ('Clinician Birch', 'couples', 10)], weekly_new=0.9)
    folder = os.path.join(OUT, 'messy-export'); os.makedirs(folder, exist_ok=True)
    rep = build_reports(appts, clients, rng, end, True)
    head = ['Status', 'Client ID', 'Date of Service', 'Client', 'Clinician Name', 'Location', 'Notes']
    fmts = [lambda d: d.strftime('%m/%d/%Y'), lambda d: d.isoformat(), lambda d: d.strftime('%b %-d, %Y'), lambda d: d.strftime('%-m/%-d/%y')]
    status_variants = {'Show': ['Show', 'show', 'SHOW'], 'No show': ['No show', 'No Show', 'No-show'], 'Late canceled': ['Late canceled', 'Late Cancelled', 'late canceled'],
                       'Canceled': ['Canceled', 'Cancelled'], 'Clinician canceled': ['Clinician canceled', 'Clinician Cancelled']}
    rows = []
    for i, a in enumerate(appts):
        d = dt.date.fromisoformat(a['date'])
        rows.append([rng.choice(status_variants[a['status']]), f'ID{i:05d}', fmts[i % 4](d), '  ' + a['client'] + ' ', a['clinician'], 'Main office', ''])
        if i % 97 == 0: rows.append(['', '', '', '', '', '', ''])
    write_csv(os.path.join(folder, 'attendance.csv'), head, rows, pre=[['Attendance report'], ['Date range: ' + appts[0]['date'] + ' to ' + appts[-1]['date']]],
              post=[['', '', '', 'Total', '', '', str(len(appts))]])
    bh, brows = bal_table(rep['balances'], True)
    order = [1, 0, 6, 5, 4, 3, 2, 7, 8, 9]  # reorder columns
    bh2 = [bh[i] for i in order] + ['Extra column']
    brows2 = [[r[i] for i in order] + ['x'] for r in brows]
    brows2.insert(5, [''] * len(bh2))
    totals = ['', 'Total'] + [money(sum(b[k] for b in rep['balances'])) for k in ['clientBalance', 'clientPaid', 'invoiced', 'uninvoiced', 'services']] + ['', '', '', '']
    write_csv(os.path.join(folder, 'outstanding-balances.csv'), bh2, brows2, post=[totals])
    write_truth(folder, appts, rep)

    # 5. Headers that don't match the research
    appts, clients, rng = simulate(55, end - dt.timedelta(days=120), end, [('Clinician Ash', 'general', 20)], weekly_new=1)
    folder = os.path.join(OUT, 'unmatched-headers'); os.makedirs(folder, exist_ok=True)
    head = ['Patient Full Name', 'Seen By', 'Appt Day', 'Attendance Result']
    rows = [[a['client'], a['clinician'], us_date(dt.date.fromisoformat(a['date'])), a['status']] for a in appts]
    write_csv(os.path.join(folder, 'attendance.csv'), head, rows)
    write_truth(folder, appts, None)

    # 6. Files that should be rejected with a clear message
    folder = os.path.join(OUT, 'bad-files'); os.makedirs(folder, exist_ok=True)
    write_csv(os.path.join(folder, 'wrong-report-invoices.csv'), ['Invoice date', 'Invoice number', 'Payment status', 'Total invoiced'],
              [['01/05/2026', 'INV-0001', 'Paid', '$150.00']])
    open(os.path.join(folder, 'empty.csv'), 'w').close()
    write_csv(os.path.join(folder, 'not-simplepractice.csv'), ['Item', 'Quantity', 'Aisle'], [['Apples', '6', 'Produce'], ['Bread', '1', 'Bakery']])
    png = b'\x89PNG\r\n\x1a\n' + struct.pack('>I', 13) + b'IHDR' + struct.pack('>IIBBBBB', 1, 1, 8, 2, 0, 0, 0)
    png += struct.pack('>I', zlib.crc32(png[12:29]) & 0xffffffff) + b'\x00\x00\x00\x00IEND\xaeB`\x82'
    with open(os.path.join(folder, 'picture-renamed.csv'), 'wb') as fh: fh.write(png)
    write_csv(os.path.join(folder, 'headers-only.csv'), ['Client', 'Clinician Name', 'Date of service', 'Status'], [])

    # 7. 50,000 rows for speed
    big = []
    rng = random.Random(77)
    sts = ['Show'] * 84 + ['No show'] * 4 + ['Late canceled'] * 4 + ['Canceled'] * 6 + ['Clinician canceled'] * 2
    for i in range(50000):
        d = end - dt.timedelta(days=rng.randint(0, 729))
        big.append({'client': f'Test Client Z{rng.randint(1, 3000):04d}', 'clinician': f'Clinician {rng.choice(["Ash", "Birch", "Cedar", "Maple", "Oak", "Pine", "Elm", "Fir"])}',
                    'date': d.isoformat(), 'time': None, 'status': rng.choice(sts)})
    big.sort(key=lambda a: a['date'])
    folder = os.path.join(OUT, 'large-50000-rows'); os.makedirs(folder, exist_ok=True)
    h, r = att_table(big, True)
    write_csv(os.path.join(folder, 'attendance.csv'), h, r)
    write_truth(folder, big, None)

    # 8. Demo practices for the public demo page
    demo_js = {}
    appts, clients, rng = simulate(2026, year_ago, end, [('Your practice', 'general', 25)], weekly_new=0.95,
                                   day_bias={1: 0.07, 4: 0.02}, first_drop=0.26, insurance_share=0.35)
    rep, tables = write_scenario('demo-solo', appts, clients, rng, end, group=False, formats=('csv',))
    demo_js['solo'] = tables_to_csv(tables)
    clin4 = [('Clinician Ash', 'general', 25), ('Clinician Birch', 'couples', 20), ('Clinician Cedar', 'child', 22), ('Clinician Oak', 'trauma', 18)]
    appts, clients, rng = simulate(2027, year_ago, end, clin4, weekly_new=1.1, day_bias={1: 0.06},
                                   clin_bias={'Clinician Cedar': 0.06, 'Clinician Oak': -0.02}, first_drop=0.24, insurance_share=0.5)
    rep, tables = write_scenario('demo-group', appts, clients, rng, end, group=True, formats=('csv',))
    demo_js['group'] = tables_to_csv(tables)
    js = ('// Practice Insights demo data. Generated by tools/make_test_data.py. Every name and number is made up.\n'
          '// Stored as CSV text so the demo runs through exactly the same file reading as real exports.\n'
          'export const DEMO = ' + json.dumps(demo_js) + ';\n')
    with open(os.path.join(ROOT, 'practice-insights', 'assets', 'app', 'demo-data.js'), 'w') as fh: fh.write(js)
    print('Wrote test data to', OUT)

def tables_to_csv(tables):
    import csv, io
    out = {}
    for t, (head, rows) in tables.items():
        buf = io.StringIO(); w = csv.writer(buf); w.writerow(head); w.writerows(rows); out[t] = buf.getvalue()
    return out

if __name__ == '__main__':
    main()
