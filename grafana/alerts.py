"""Write Grafana's alerting provisioning for the naito Wallet into grafana/alerting/naito.json"""
import json, os

os.chdir(os.path.dirname(os.path.abspath(__file__)))

TEAM = 'support@naito.one'

# Coolify names each container of an app after the app's id, followed by the time of its deploy
CONTAINERS = {'dev': '190vbhcb6qmyxrefbelm0twv', 'prod': 'x99qbsck9k5s1ndbxoql8ucf'}

# a failure outside a request has a sentence as its source, such as `Failed to charge a renewal`. An endpoint has a dotted name, such as `wallets.find`
FAILURES = """SELECT source, status::text AS status, sum(count)::int AS failures FROM stats_failures
WHERE day = (now() AT TIME ZONE 'utc')::date AND (status >= 500 OR source LIKE '% %') GROUP BY 1, 2"""


def query(datasource, model):
    return {'refId': 'A', 'relativeTimeRange': {'from': 600, 'to': 0}, 'datasourceUid': datasource, 'model': {**model, 'refId': 'A'}}


def expression(ref, model):
    return {'refId': ref, 'datasourceUid': '__expr__', 'model': {**model, 'refId': ref, 'datasource': {'type': '__expr__', 'uid': '__expr__'}}}


def rule(uid, title, target, evaluator, summary, environment, no_data, error, wait):
    return {
        'uid': uid, 'title': title, 'condition': 'C', 'for': wait,
        'data': [
            target,
            expression('B', {'type': 'reduce', 'expression': 'A', 'reducer': 'last'}),
            expression('C', {'type': 'threshold', 'expression': 'B', 'conditions': [{'evaluator': evaluator}]}),
        ],
        'noDataState': no_data, 'execErrState': error,
        'labels': {'environment': environment},
        'annotations': {'summary': summary},
    }


def failures(environment, datasource):
    target = query(datasource, {'editorMode': 'code', 'format': 'table', 'rawQuery': True, 'rawSql': FAILURES})
    return rule(
        f'wallet-{environment}-failures', f'Wallet {environment} failed', target, {'type': 'gt', 'params': [0]},
        '{{ $labels.source }} failed {{ $values.B }} times today, with status {{ $labels.status }}. '
        'The count is per UTC day, so this resolves at midnight UTC, and alerts again the next day only if it fails again. '
        # a deploy removes the previous containers, and their logs with them
        'Its errors are in the log of the containers still on the server. As root: '
        f"docker ps -aqf name={CONTAINERS[environment]} | xargs -n1 docker logs --since 24h 2>&1 | grep -F '{{{{ $labels.source }}}}'",
        # a failing query means Postgres or the grafana role is broken. Grafana sends that as a DatasourceError alert
        environment, no_data='OK', error='Error', wait='0s',
    )


def health(environment, datasource):
    target = query(datasource, {
        'type': 'json', 'source': 'url', 'format': 'table', 'parser': 'backend',
        'url': '/api/health', 'url_options': {'method': 'GET'},
        'columns': [{'selector': 'version', 'text': 'version', 'type': 'string'}], 'summarizeExpression': 'count(version)',
    })
    # an unreachable server or an HTML error page makes the query fail, so we treat an error as the server being down
    return rule(
        f'wallet-{environment}-health', f'Wallet {environment} unreachable', target, {'type': 'lt', 'params': [1]},
        '/api/health has not answered for 3 minutes', environment, no_data='Alerting', error='Alerting', wait='3m',
    )


rules = [rule for env in ('dev', 'prod') for rule in (failures(env, f'wallet-{env}'), health(env, f'wallet-{env}-activity'))]

provisioning = {
    'apiVersion': 1,
    'contactPoints': [{'orgId': 1, 'name': 'Naito team', 'receivers': [
        {'uid': 'naito-team-email', 'type': 'email', 'settings': {'addresses': TEAM, 'singleEmail': True}},
    ]}],
    'policies': [{'orgId': 1, 'receiver': 'Naito team', 'group_by': ['alertname', 'environment'], 'repeat_interval': '1d'}],
    'groups': [{'orgId': 1, 'name': 'naito Wallet', 'folder': 'naito Wallet', 'interval': '1m', 'rules': rules}],
}

os.makedirs('alerting', exist_ok=True)
with open('alerting/naito.json', 'w') as f:
    json.dump(provisioning, f, indent=2)
