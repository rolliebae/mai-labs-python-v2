"""Small, disposable classroom databases. No path to the shop connection."""
import json
import re
import sqlite3
from pathlib import Path

PUBLIC = Path(__file__).resolve().parent / 'public'
def data(name):
    return json.loads((PUBLIC / (name + '.json')).read_text(encoding='utf-8'))

SAMPLE = data('sample')
EX = data('exercises')
NOTES = ['Одна строка на один подбор. Повторные нажатия не добавляют строк.',
         'Сложи единицы в поле «Клик».', 'Сколько единиц в столбце «Диалог»?',
         'Используй сумму столбца «Заказ».', 'Ищи сочетание Клик = 1 и Диалог = 0.',
         'Раздели все заказы на число подборов и умножь на 100.',
         'Раздели все заказы на число диалогов и умножь на 100.',
         'Отфильтруй направление «Сладкие».',
         'Сначала оставь только свежие. Раздели их заказы на число этих подборов.',
         'Посчитай строки, где результат равен «Уточнить».']

def answers():
    n = len(SAMPLE)
    clicks, chats, sales = [sum(t[i] for t in SAMPLE) for i in [4,5,6]]
    fresh = [t for t in SAMPLE if t[2]=='Свежие']
    return [n,clicks,chats,sales,clicks-chats,100*sales/n,100*sales/chats,
            sum(t[2]=='Сладкие' for t in SAMPLE),100*sum(t[6] for t in fresh)/len(fresh),
            sum(t[3]=='Уточнить' for t in SAMPLE)]
ANSWERS = answers()

def check_num(i, s):
    s = s.strip().replace(',', '.').replace(' ', '')
    pct = i in [5,6,8]
    if len(s)>40 or not re.fullmatch(r'[0-9]+(\.[0-9]+)?%?',s) or ('%' in s and not pct):
        return False,'Введи число.' + (' Для доли укажи процент, например 25%.' if pct else '')
    v = float(s.rstrip('%'))
    if pct and '%' not in s and 0<v<1:
        v *= 100
    ok = abs(ANSWERS[i]-v)<0.00001
    return ok, ('Верно. ' if ok else 'Попробуй ещё раз. ') + NOTES[i]

# Each learner sees only two tiny read-only tables in a fresh SQLite connection.
ALLOWED_FUNCS = {'avg','count','sum','total','round','min','max','nullif','coalesce',
                 'length','lower','upper','abs','ifnull','iif','like','substr','trim'}
def authorize(op, obj, field, db, trigger):
    allow = (op==sqlite3.SQLITE_SELECT or
             op==sqlite3.SQLITE_READ and obj in ('ar_picks','ar_orders') or
             op==sqlite3.SQLITE_FUNCTION and str(field).lower() in ALLOWED_FUNCS)
    return sqlite3.SQLITE_OK if allow else sqlite3.SQLITE_DENY

def execute(sql, variant=False):
    parts = [x.strip() for x in sql.split(';') if x.strip()]
    if not 1<=len(parts)<=2 or len(sql)>2200 or not all(re.match(r'(?i)^select\b',x) for x in parts):
        raise ValueError('Введи один SELECT или два через точку с запятой. Лимит 2200 символов.')
    rows = SAMPLE if not variant else SAMPLE[:36]+[['P061','2026-12-20','Свежие','Витрина',1,1,1]]
    db = sqlite3.connect(':memory:',cached_statements=0)
    try:
        db.executescript('CREATE TABLE ar_picks(id TEXT, family TEXT, variant TEXT, click_tg INT, msg INT); CREATE TABLE ar_orders(id TEXT); PRAGMA temp_store=MEMORY;')
        db.executemany('INSERT INTO ar_picks VALUES(?,?,?,?,?)',[(r[0],*r[2:6]) for r in rows])
        db.executemany('INSERT INTO ar_orders VALUES(?)',[(r[0],) for r in rows if r[6]])
        if variant:
            db.executemany('INSERT INTO ar_orders VALUES(?)',[('P014',),('P001',),('P999',)])
        db.execute('PRAGMA query_only=ON')
        for name,lim in [('LENGTH',4096),('SQL_LENGTH',5000),('COLUMN',15),('EXPR_DEPTH',25),
                         ('COMPOUND_SELECT',3),('VARIABLE_NUMBER',0),('ATTACHED',0),('VDBE_OP',1800)]:
            db.setlimit(getattr(sqlite3,'SQLITE_LIMIT_'+name),lim)
        db.set_authorizer(authorize)
        db.set_progress_handler(lambda:1,40000)
        out=[]
        for part in parts:
            cur = db.execute(part)
            columns=[d[0][:70] for d in cur.description]
            found=cur.fetchmany(81)
            if len(found)>80 or any(isinstance(v,bytes) or isinstance(v,str) and len(v)>150
                                    or isinstance(v,float) and abs(v)>1e40 for row in found for v in row):
                raise ValueError('Сократи выборку до 80 строк с короткими значениями.')
            out.append(dict(columns=columns,rows=found))
        return out
    except (sqlite3.Error,MemoryError,OverflowError) as e:
        message=str(e)
        if 'no such column' in message:
            raise ValueError('Проверь имя столбца по схеме над редактором.') from None
        if 'ambiguous column' in message:
            raise ValueError('Укажи таблицу перед именем колонки, например p.id.') from None
        if 'interrupted' in message:
            raise ValueError('Запрос слишком тяжёлый. Проверь условие соединения таблиц.') from None
        raise ValueError('Запрос не выполнен. Проверь синтаксис SELECT, имена таблиц и разрешённые функции.') from None
    finally:
        db.close()

def signature(sets):
    return [(len(s['columns']),sorted(tuple(str(round(float(v),3)) if type(v) in (float,int) else str(v)
               for v in row) for row in s['rows'])) for s in sets]

def check_sql(i,sql):
    out=execute(sql)
    correct=EX['sql'][i][1]
    ok = signature(out)==signature(execute(correct))
    if ok:
        ok = signature(execute(sql,True))==signature(execute(correct,True))
    return {'results':out,'ok':ok,'message':'Верно. Проверено на двух наборах данных.' if ok else
            'Запрос выполнился. Сверь порядок столбцов, округление и условия. Проверка учитывает и другой набор данных.'}

def bot(text,base):
    """Stateless, the same answers and tasks as the web app. No chat logs."""
    words=text.strip().split(None,2)
    cmd=(words[0] if words else '').split('@')[0].lower()
    i=int(words[1])-1 if len(words)>1 and re.fullmatch(r'[0-9]{1,2}',words[1]) else -1
    val=words[2] if len(words)>2 else ''
    if cmd=='/week' and 0<=i<12:
        lesson=data('course')[i]
        return f"Неделя {i+1} · {lesson['title']}\n{lesson['lesson']}\n\n" + '\n'.join('• '+t for t in lesson['tasks']) + f'\n{base}/learn#w{i+1}'
    if cmd in ['/task','/check'] and 0<=i<10:
        if val:
            ok,comment=check_num(i,val)
            nxt=f'\n/task {i+2}' if i<9 else '\n/sql 1'
            return comment + (nxt if ok else f'\n/check {i+1} ответ')
        return EX['xls'][i]+f'\nПришли /check {i+1} и свой ответ.\n{base}/learn#data'
    if cmd=='/sql' and 0<=i<8:
        if not val:
            return EX['sql'][i][0]+'\n'+data('course')[2]['rules'][i]+f'\nТаблицы ar_picks(id, family, variant, click_tg, msg) и ar_orders(id).\n/sql {i+1} SELECT ...'
        try:
            obj=check_sql(i,val)
            return obj['message']+'\n'+'\n'.join(str(len(r['rows']))+' стр.  '+str(r['rows'][:2])[:400] for r in obj['results'])
        except ValueError as e:
            return str(e)
    if cmd=='/hint' and 0<=i<10:
        return NOTES[i]
    return ('ARJENOIR · Тренер аналитика\nЗа 12 недель ты пройдёшь путь от таблицы до своего отчёта.\n\n'
            '/week 1 — план недели (1–12)\n/task 1 — получить задачу (1–10)\n/check 1 35 — пример проверки ответа\n'
            '/hint 1 — подсказка\n/sql 1 — задача по SQL (1–8)\n/sql 1 SELECT ... — проверить запрос\n\n'
            'Работай с учебными данными. Для сохранения прогресса в браузере решай задания на сайте.\n'+base+'/learn')

