"""Build forward routine replacements from an inspected PostgreSQL baseline.

The generated migration retains RPC parameter/output names and JSON literals.
This helper is local-only and never connects to an application database.
"""
import json
import re
import hashlib
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RENAMES = json.loads((ROOT / 'supabase/column-renames.json').read_text())
TOKEN = re.compile(r"--[^\n]*|/\*.*?\*/|'(?:''|[^'])*'|\"(?:\"\"|[^\"])*\"|[a-zA-Z_][a-zA-Z_0-9]*|:=|::|\S", re.S)
RESERVED = set('where set values returning on for join left right inner outer cross full order group limit offset union intersect except using from into as select update insert delete conflict do and or not null then loop end else elsif when case if begin perform by asc desc of skip locked'.split())


def translate(definition, trigger_tables):
    match = re.search(r'AS (\$[\w]*\$)(.*?)\1', definition, re.S | re.I)
    if not match:
        return definition
    body = match[2]
    raw = list(TOKEN.finditer(body))
    toks = [m for m in raw if not m[0].startswith(('--', '/*'))]
    words = [m[0].lower() for m in toks]
    identifiers = lambda i: 0 <= i < len(toks) and bool(re.fullmatch(r'[a-zA-Z_][a-zA-Z_0-9]*', toks[i][0]))
    aliases = {n: {n} for n in RENAMES}
    variables = set()
    rowvars = {}
    for m in re.finditer(r'\b(\w+)\s+public\.(\w+)\s*%rowtype', body, re.I):
        rowvars[m[1].lower()] = m[2].lower()
    decl = re.search(r'\bdeclare\b(.*?)\bbegin\b', body, re.S | re.I)
    if decl:
        for part in decl[1].split(';'):
            m = re.match(r'\s*(\w+)\s+', part)
            if m:
                variables.add(m[1].lower())
    for var, table in rowvars.items():
        aliases.setdefault(var, set()).add(table)
    if len(trigger_tables) == 1:
        for var in ['new', 'old']:
            aliases[var] = set(trigger_tables)
    sources = []
    targets = []
    relation_tokens = set()
    for i in range(len(toks) - 3):
        if words[i] not in {'from', 'join', 'update', 'into', ','} or words[i+1] != 'public' or words[i+2] != '.':
            continue
        table = words[i+3]
        if words[i]==',' and table not in RENAMES:
            continue
        relation_tokens.update(range(i+1, i+4))
        j = i+4
        if j < len(words) and words[j] == 'as':
            j += 1
        alias = None
        if identifiers(j) and words[j] not in RESERVED:
            alias = words[j]
            aliases.setdefault(alias, set()).add(table)
            relation_tokens.add(j)
        sources.append((i, table, alias))
        if words[i] == 'update' or words[i] == 'into' and i > 0 and words[i-1] == 'insert':
            targets.append((i, table))
    all_tables = {s[1] for s in sources}
    all_tables.update(rowvars.values())
    insert_targets = {table for at,table in targets if words[at]=='into'}
    if insert_targets:
        aliases['excluded'] = insert_targets
    for m in re.finditer(r'\((?:public\.)?(\w+)\)', definition[:match.start()], re.I):
        if m[1] in RENAMES:
            aliases['1'] = {m[1]}
            all_tables.add(m[1])
    # SELECT * INTO record and FOR record IN SELECT ... supply table-shaped records.
    for m in re.finditer(r'\bselect\s+(\*|\w+\.\*)\s+into\s+(?:strict\s+)?(\w+)\s+from\s+public\.(\w+)', body, re.I):
        aliases.setdefault(m[2].lower(), set()).add(m[3].lower())
    for m in re.finditer(r'\bfor\s+(\w+)\s+in\s+select\b(.*?)\bloop\b', body, re.I | re.S):
        t = re.findall(r'\bfrom\s+public\.(\w+)', m[2], re.I)
        if t and t[0].lower() in RENAMES:
            aliases.setdefault(m[1].lower(), set()).add(t[0].lower())
    projected_records=[]
    for m in re.finditer(r'\bfor\s+(\w+)\s+in\s+select\b(.*?)\bfrom\b',body,re.I|re.S):
        if re.fullmatch(r'\s*(?:distinct\s+)?\w+\.\w+(?:\s*,\s*\w+\.\w+)*\s*',m[2],re.I):
            aliases[m[1].lower()]=set()
            projected_records.append(m.span(2))
    # Resolve a bare field against the innermost SQL statement, including table
    # references appearing after the SELECT expression. Parentheses delimit nested queries.
    scopes = []
    stack = []
    for i,w in enumerate(words):
        if w == '(':
            stack.append(i)
        elif w == ')' and stack:
            a=stack.pop(); scopes.append((a,i))
    def scope_tables(i):
        containers=sorted([(a,z) for a,z in scopes if a<i<z],key=lambda p:p[1]-p[0])
        a=max([j for j in range(i) if words[j]==';'],default=-1)
        z=next((j for j in range(i+1,len(words)) if words[j] in {';','loop'}),len(words))
        # A SELECT feeding an INSERT reads its own source, not the insert
        # destination. Keep unrelated/unrenamed relations in the scope too.
        selects=[j for j in range(a+1,i+1) if words[j]=='select']
        if selects:
            a=selects[-1]
        for lo,hi in containers+[(a,z)]:
            ts={t for at,t,_ in sources if lo<at<hi}
            if ts:return ts
        return set()
    def new_name(old, tables):
        names={RENAMES[t][old] for t in tables if t in RENAMES and old in RENAMES[t]}
        return next(iter(names)) if len(names)==1 else None
    replacements={}
    for i,m in enumerate(toks):
        w=words[i]
        if not identifiers(i) or i in relation_tokens:
            continue
        if i>1 and words[i-1]=='.':
            qualifier=words[i-2]
            lo=max([j for j in range(i) if words[j]==';'],default=-1)
            hi=next((j for j in range(i+1,len(words)) if words[j]==';'),len(words))
            local_aliases={table for at,table,alias in sources if lo<at<hi and alias==qualifier}
            tables=local_aliases or ({rowvars[qualifier]} if qualifier in rowvars else aliases.get(qualifier,set()))
            if tables:
                # Local alias resolution avoids alias reuse across independent queries.
                scoped=tables & scope_tables(i)
                value=new_name(w,scoped or tables)
                if value:
                    if any(a<=m.start()<z for a,z in projected_records) and i+1<len(words) and words[i+1] in {',','from'}:
                        value+=' as '+m[0]
                    replacements[m.start()]=(m.end(),value)
            continue
        if i+1<len(words) and words[i+1] in {'.','('}:
            continue
        if i>0 and words[i-1] in {'as','::'}:
            continue
        # The first column list after INSERT INTO belongs exclusively to its target.
        forced=None
        for at,table in targets:
            if words[at]=='into':
                op=at+4
                if op<len(words) and words[op]=='(':
                    close=next((end for start,end in scopes if start==op),None)
                    if close and op<i<close:forced=table
        if i+1<len(words) and words[i+1]=='=' and i>0 and words[i-1] in {'set',','}:
            boundary=max([j for j in range(i) if words[j]==';'],default=-1)
            preceding=[(at,table) for at,table in targets if boundary<at<i]
            if preceding:forced=max(preceding)[1]
        if forced:
            value=RENAMES.get(forced,{}).get(w)
        elif w in variables:
            value=None
        else:
            value=new_name(w,scope_tables(i))
        if value:replacements[m.start()]=(m.end(),value)
    for start,(end,value) in sorted(replacements.items(),reverse=True):
        body=body[:start]+value+body[end:]
    name=re.search(r'FUNCTION public\.(\w+)',definition,re.I)[1]
    # CTE output aliases are public/local contracts, not table columns.
    if name in {'claim_citizen_push_batch','claim_citizen_weather_push_batch','claim_app_notification_push_batch'}:
        for column in ['push_delivery_id','weather_delivery_id','notification_delivery_id']:
            body=re.sub(r'(?i)(select\s+q\.'+column+r')(?=\s+from)',r'\1 as id',body)
    if name=='volunteer_case_map':
        body=body.replace('select r.sos_id, r.received_at, r.sos_status,','select r.sos_id as reference, r.received_at, r.sos_status as status,')
    # Conflict columns belong to the INSERT destination, regardless of the
    # SELECT source tables. Resolve this independently of expression scope.
    def conflict_columns(match):
        prefix=body[:match.start()]
        inserts=list(re.finditer(r'insert\s+into\s+public\.(\w+)',prefix,re.I))
        if not inserts:return match[0]
        mapping=RENAMES.get(inserts[-1][1],{})
        return 'on conflict('+','.join(mapping.get(c.strip(),c.strip()) for c in match[1].split(','))+')'
    body=re.sub(r'on\s+conflict\s*\(([^)]+)\)',conflict_columns,body,flags=re.I)
    return definition[:match.start(2)]+body+definition[match.end(2):]


def build():
    baseline=json.loads((ROOT/'supabase/tests/column-renames-baseline.json').read_text(encoding='utf-8'))
    baselines=[baseline]
    hosted=os.environ.get('RESCUFLOW_RENAME_HOSTED_BASELINE')
    if not hosted:
        raise RuntimeError('Set RESCUFLOW_RENAME_HOSTED_BASELINE to the inspected read-only hosted catalog; do not discard deployed routine variants.')
    baselines.append(json.loads(Path(hosted).read_text(encoding='utf-8')))
    blocks=['begin;','-- Rename only. Existing values, keys, types and JSON member names are preserved.']
    for table,mapping in RENAMES.items():
        for old,new in mapping.items():
            blocks.append(f"do $rename$ begin if to_regclass('public.{table}') is not null then alter table public.{table} rename column {old} to {new}; end if; end $rename$;")
    variants={}
    for snapshot in baselines:
        for function in snapshot['functions']:
            tables={t['table_name'] for t in snapshot['triggers'] if t.get('proname',t.get('function_name'))==function['proname']}
            transformed=translate(function['definition'],tables)
            if transformed==function['definition']:continue
            # Canonical output line endings; source hashes below still use the
            # exact inspected pre-migration routine body.
            transformed=transformed.replace('\r','')
            body=re.search(r'AS (\$[\w]*\$)(.*?)\1',function['definition'],re.S|re.I)[2]
            digest=hashlib.md5(body.encode('utf-8')).hexdigest()
            variants.setdefault(function['signature'],{})[digest]=transformed
    for signature,definitions in variants.items():
        signature=signature.replace("'","''")
        guards=[]
        for i,(digest,definition) in enumerate(definitions.items()):
            guards.append(('if' if i==0 else 'elsif')+f" source_hash='{digest}' then execute $definition${definition}$definition$;")
        guards.append("else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if;")
        blocks.append(f"do $routine$ declare routine_id regprocedure := to_regprocedure('public.{signature}'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; "+' '.join(guards)+" end if; end $routine$;")
    blocks.extend(["notify pgrst, 'reload schema';",'commit;'])
    out=ROOT/'supabase/migrations/202612180001_descriptive_column_names.sql'
    out.write_text('\n\n'.join(blocks)+'\n',encoding='utf-8',newline='\n')
    print(out)


if __name__=='__main__':build()
