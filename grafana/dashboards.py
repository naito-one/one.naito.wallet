"""Write the Grafana dashboards for the naito Wallet statistics into grafana/dashboards/"""
import json, os

os.chdir(os.path.dirname(os.path.abspath(__file__)))

PG = 'grafana-postgresql-datasource'
INFINITY = 'yesoreyeram-infinity-datasource'
os.makedirs('dashboards', exist_ok=True)


def db_variable(kind, regex):
    return {
        'name': 'db', 'label': 'Environment', 'type': 'datasource', 'query': kind,
        'regex': regex, 'current': {}, 'hide': 0, 'refresh': 1,
    }


def sql(raw, fmt='time_series'):
    return {'refId': 'A', 'datasource': {'type': PG, 'uid': '${db}'}, 'editorMode': 'code', 'format': fmt, 'rawQuery': True, 'rawSql': raw}


def panel(title, kind, target, x, y, w, h, description='', **options):
    p = {
        'title': title, 'type': kind, 'description': description,
        'datasource': {'type': PG, 'uid': '${db}'},
        'gridPos': {'x': x, 'y': y, 'w': w, 'h': h},
        'targets': [target],
        'fieldConfig': {'defaults': options.pop('defaults', {}), 'overrides': options.pop('overrides', [])},
        'options': options,
    }
    return p


def dashboard(uid, title, panels, variable, time='now-7d', refresh=''):
    for i, p in enumerate(panels):
        p['id'] = i + 1
    return {
        'uid': uid, 'title': title, 'tags': ['naito-wallet'], 'timezone': 'browser',
        'schemaVersion': 39, 'editable': True, 'refresh': refresh,
        'time': {'from': time, 'to': 'now'},
        'templating': {'list': [variable]},
        'panels': panels,
    }


def write(d):
    with open(f"dashboards/{d['uid']}.json", 'w') as f:
        json.dump(d, f, indent=2)


STATUS_CLASS = """CASE WHEN status < 200 THEN 'sync streams' WHEN status < 300 THEN '2xx' WHEN status < 400 THEN '3xx' WHEN status < 500 THEN '4xx' ELSE '5xx' END"""
CLASS_COLOURS = [
    {'matcher': {'id': 'byName', 'options': name}, 'properties': [{'id': 'color', 'value': {'mode': 'fixed', 'fixedColor': colour}}]}
    for name, colour in [('sync streams', 'blue'), ('2xx', 'green'), ('3xx', 'purple'), ('4xx', 'orange'), ('5xx', 'red')]
]
STARTS_LINES = [
    {'matcher': {'id': 'byName', 'options': name}, 'properties': [
        {'id': 'color', 'value': {'mode': 'fixed', 'fixedColor': colour}},
        {'id': 'custom.drawStyle', 'value': 'line'}, {'id': 'custom.lineWidth', 'value': 2}, {'id': 'custom.fillOpacity', 'value': 0},
        {'id': 'custom.stacking', 'value': {'mode': 'none'}},
    ]}
    for name, colour in [('browser starts', 'yellow'), ('native starts', '#ff6ec7')]
]
# an hour with requests but no start counts 0, so the lines have no gap there
STARTS = """SELECT hour AS time, source || ' starts' AS metric, sum(count) AS value FROM (
  SELECT hour, source, count FROM stats_starts
  UNION ALL SELECT hour, source, 0 FROM stats_requests, (VALUES ('browser'), ('native')) AS sources (source)
) AS starts WHERE $__timeFilter(hour) GROUP BY 1, 2"""
BARS = {'custom': {'drawStyle': 'bars', 'fillOpacity': 80, 'stacking': {'mode': 'normal'}, 'lineWidth': 0}}
PG_VAR = db_variable(PG, '/Wallet/')

BETA_SEATS = 15  # OPEN_BETA_SEATS on the server, which Grafana can't read
# whether the account `u` paid until later than now, through the website or an app store
PAID_WEB = 'u.paid_until > now()'
PAID_APP = '(EXISTS (SELECT FROM store_subscriptions s WHERE s.user_id = u.id AND s.expires_at > now()))'
DAYS = 'greatest(1, ($__unixEpochTo() - $__unixEpochFrom()) / 86400.0)'
write(dashboard('wallet-overview', 'naito Wallet · Overview', [
    panel('Requests', 'stat', sql('SELECT sum(count) AS "requests" FROM stats_requests WHERE $__timeFilter(hour)', 'table'), 0, 0, 6, 4,
          defaults={'color': {'mode': 'fixed', 'fixedColor': 'green'}}),
    panel('Failed', 'stat', sql('SELECT 100.0 * coalesce(sum(count) FILTER (WHERE status >= 400), 0) / nullif(sum(count), 0) AS "failed" FROM stats_requests WHERE $__timeFilter(hour)', 'table'), 6, 0, 6, 4,
          'Share of the requests answered 400 or more', defaults={'unit': 'percent', 'decimals': 1, 'thresholds': {'mode': 'absolute', 'steps': [{'color': 'green', 'value': None}, {'color': 'orange', 'value': 2}]}}),
    panel('Most accounts in an hour', 'stat', sql('SELECT max(accounts) AS "accounts" FROM stats_active WHERE $__timeFilter(hour)', 'table'), 12, 0, 6, 4),
    panel('Most sessions in an hour', 'stat', sql('SELECT max(sessions) AS "sessions" FROM stats_active WHERE $__timeFilter(hour)', 'table'), 18, 0, 6, 4),
    panel('Requests per hour, by answer', 'timeseries', sql(f'SELECT hour AS time, {STATUS_CLASS} AS metric, sum(count) AS value FROM stats_requests WHERE $__timeFilter(hour) GROUP BY 1, 2 UNION ALL {STARTS} ORDER BY 1'), 0, 4, 24, 9,
          'A sync stream counts once, when it closes. The lines count the starts of the app in a browser and as a native app, with or without an account, which the bars leave out', defaults=BARS, overrides=CLASS_COLOURS + STARTS_LINES, legend={'displayMode': 'list', 'placement': 'bottom'}, tooltip={'mode': 'multi'}),
    panel('Failed requests per hour', 'timeseries', sql('SELECT hour AS time, 100.0 * coalesce(sum(count) FILTER (WHERE status >= 400), 0) / sum(count) AS "failed" FROM stats_requests WHERE $__timeFilter(hour) GROUP BY 1 ORDER BY 1'), 0, 13, 12, 8,
          'Share of the requests answered 400 or more', defaults={'unit': 'percent', 'min': 0, 'color': {'mode': 'fixed', 'fixedColor': 'orange'}}),
    panel('Active per hour', 'timeseries', sql('SELECT hour AS time, sessions, accounts FROM stats_active WHERE $__timeFilter(hour) ORDER BY 1'), 12, 13, 12, 8,
          'Sessions and accounts that made a request. During the hour of a deploy, a lower bound', defaults={'min': 0}, tooltip={'mode': 'multi'}),
    panel('Requests per day, by hour of the day', 'barchart', sql(f'SELECT lpad(extract(hour FROM hour)::int::text, 2, \'0\') AS "hour (UTC)", round(sum(count) / {DAYS}) AS requests FROM stats_requests WHERE $__timeFilter(hour) GROUP BY 1 ORDER BY 1', 'table'), 0, 21, 12, 9,
          'Average over the range', xField='hour (UTC)'),
    panel('Requests per day, by day of the week', 'barchart', sql(f'SELECT extract(isodow FROM hour)::int || \' \' || to_char(hour, \'Dy\') AS day, round(sum(count) / ({DAYS} / 7)) AS requests FROM stats_requests WHERE $__timeFilter(hour) GROUP BY 1 ORDER BY 1', 'table'), 12, 21, 12, 9,
          'Average over the range, in UTC', xField='day'),
    {'type': 'row', 'title': 'Beta', 'collapsed': False, 'gridPos': {'x': 0, 'y': 30, 'w': 24, 'h': 1}, 'panels': []},
    panel('Accounts', 'stat', sql('SELECT count(*) AS "accounts" FROM users', 'table'), 0, 31, 6, 4,
          'Registered right now, whatever the range'),
    panel('Beta seats taken', 'gauge', sql('SELECT coalesce((SELECT seats_taken FROM open_beta WHERE id = 1), 0) AS "seats taken"', 'table'), 6, 31, 6, 4,
          f'Out of OPEN_BETA_SEATS, written here as {BETA_SEATS}', defaults={'min': 0, 'max': BETA_SEATS}),
    panel('Paying accounts', 'stat', sql(f'SELECT count(*) AS "accounts" FROM users u WHERE {PAID_WEB} OR {PAID_APP}', 'table'), 12, 31, 4, 4,
          'Paid through the website or an app store until later than now, whatever the range'),
    panel('Paying on the web', 'stat', sql(f'SELECT count(*) AS "accounts" FROM users u WHERE {PAID_WEB} AND NOT {PAID_APP}', 'table'), 16, 31, 4, 4,
          'Paid through the website until later than now, and no running app store subscription'),
    panel('Paying in an app', 'stat', sql(f'SELECT count(*) AS "accounts" FROM users u WHERE {PAID_APP}', 'table'), 20, 31, 4, 4,
          'An app store subscription running until later than now, whatever the website time'),
    {'type': 'row', 'title': 'Data', 'collapsed': False, 'gridPos': {'x': 0, 'y': 35, 'w': 24, 'h': 1}, 'panels': []},
    panel('Rows per table', 'barchart', sql('SELECT table_name AS "table", row_count AS "rows" FROM grafana_row_counts() ORDER BY 2 DESC', 'table'), 0, 36, 24, 20,
          'Right now, whatever the range', xField='table', orientation='horizontal', showValue='always'),
], PG_VAR))

FAILURE_RANGE = 'day BETWEEN $__timeFrom()::date AND $__timeTo()::date'
write(dashboard('wallet-failures', 'naito Wallet · Failures', [
    panel('Failures per day, by source', 'timeseries', sql(f'SELECT day::timestamptz AS time, source AS metric, sum(count) AS value FROM stats_failures WHERE {FAILURE_RANGE} GROUP BY 1, 2 ORDER BY 1'), 0, 0, 24, 10,
          'An endpoint answered 400 or more, or something failed outside a request', defaults=BARS, legend={'displayMode': 'table', 'placement': 'right', 'calcs': ['sum'], 'sortBy': 'Total', 'sortDesc': True}, tooltip={'mode': 'multi', 'sort': 'desc'}),
    panel('Totals over the range', 'table', sql(f'SELECT source, status, sum(count) AS failures, max(day) AS "last day" FROM stats_failures WHERE {FAILURE_RANGE} GROUP BY 1, 2 ORDER BY 3 DESC', 'table'), 0, 10, 12, 12,
          'Status 0 means no HTTP answer, such as a provider that could not be reached'),
    panel('Every day', 'table', sql(f'SELECT day, source, status, count FROM stats_failures WHERE {FAILURE_RANGE} ORDER BY day DESC, count DESC', 'table'), 12, 10, 12, 12),
], PG_VAR, time='now-30d'))

activity = {
    'refId': 'A', 'datasource': {'type': INFINITY, 'uid': '${db}'}, 'type': 'json', 'source': 'url', 'format': 'table', 'parser': 'backend',
    'url': '/api/stats/activity', 'url_options': {'method': 'GET'}, 'root_selector': 'accounts',
    'columns': [
        {'selector': 'username', 'text': 'Username', 'type': 'string'},
        {'selector': 'requests', 'text': 'Requests', 'type': 'number'},
        {'selector': 'failures', 'text': 'Failures', 'type': 'number'},
        {'selector': 'userId', 'text': 'Account id', 'type': 'string'},
    ],
}
abuse = panel('Busiest accounts over the last 15 minutes', 'table', activity, 0, 0, 24, 18,
              'Held in the server\'s memory only. A sync stream counts once, when it closes', defaults={'custom': {'cellOptions': {'type': 'auto'}}},
              overrides=[{'matcher': {'id': 'byName', 'options': 'Failures'}, 'properties': [{'id': 'custom.cellOptions', 'value': {'type': 'color-text'}}, {'id': 'thresholds', 'value': {'mode': 'absolute', 'steps': [{'color': 'text', 'value': None}, {'color': 'red', 'value': 20}]}}]}])
abuse['datasource'] = {'type': INFINITY, 'uid': '${db}'}
write(dashboard('wallet-abuse', 'naito Wallet · Abuse', [abuse], db_variable(INFINITY, '/Wallet/'), time='now-15m', refresh='30s'))
