"""ARJENOIR. Public shop, isolated analytics practice and owner-only order book."""
import asyncio, hashlib, hmac, logging, os, secrets, time
from collections import OrderedDict, deque
from contextlib import asynccontextmanager, contextmanager, suppress
from typing import Literal

import httpx
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict

import education as edu

URL = os.getenv("DATABASE_URL","").strip()
KEY = os.getenv("ADMIN_KEY","").strip()
TG = os.getenv("TELEGRAM_BOT_TOKEN","").strip()
BASE = os.getenv("RENDER_EXTERNAL_URL","").strip().rstrip("/") or os.getenv("PUBLIC_URL","").strip().rstrip("/")
HOOK = hmac.new(TG.encode(), b'arjenoir-study-v1', hashlib.sha256).hexdigest() if TG else ''
bot_user = ''
CODES = ['scorpio','cherry','empire','wood','eclair','pinnace','fakhar','asad','tobacco','selection','outside','custom']
logging.getLogger('httpx').setLevel(logging.WARNING)
log = logging.getLogger('uvicorn.error')

async def register():
    global bot_user
    if not (TG and BASE.startswith('https://')):
        return
    hook=BASE+'/api/telegram'
    for delay in (0,10,60,300):
        await asyncio.sleep(delay)
        try:
            async with httpx.AsyncClient(timeout=9) as client:
                async def call(method, stuff=None):
                    reply=await client.post(f'https://api.telegram.org/bot{TG}/{method}',json=stuff or {})
                    response=reply.json()
                    if not response.get('ok'):
                        raise RuntimeError()
                    return response['result']
                me=await call('getMe')
                old=(await call('getWebhookInfo')).get('url','')
                if old and old!=hook:
                    log.warning('Study bot already belongs to a different webhook. Registration skipped.')
                    return
                await call('setWebhook',dict(url=hook,secret_token=HOOK,allowed_updates=['message'],max_connections=5))
                if (await call('getWebhookInfo'))['url']==hook:
                    bot_user=me['username']
                    log.info('Study webhook verified.')
                    return
        except Exception:
            log.warning('Unable to register study webhook. Check TELEGRAM_BOT_TOKEN and network.')

@asynccontextmanager
async def life(app):
    task=asyncio.create_task(register())
    if URL:
        try:
            await asyncio.to_thread(db_ping)
            log.info('ARJENOIR database ready: schema and permissions verified.')
        except Exception:
            log.warning('Database check failed. Storefront and study remain available.')
    try:
        yield
    finally:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task

app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None,lifespan=life)
hits=OrderedDict()
def blocked(addr,group,lim):
    key=(addr,group)
    now=time.monotonic()
    q=hits.setdefault(key,deque())
    hits.move_to_end(key)
    if len(hits)>3000:
        hits.popitem(last=False)
    while q and q[0]<now-60:
        q.popleft()
    if len(q)>=lim:
        return True
    q.append(now)
    return False

@app.middleware("http")
async def guard(request,call_next):
    path=request.url.path
    if request.method=='POST':
        limit=65536 if path=='/api/telegram' else 12500
        size=request.headers.get('content-length','')
        if not size.isdigit() or len(size)>8 or int(size)>limit:
            return JSONResponse({'detail':'Размер сообщения превышен.'},413)
        if request.headers.get('content-type','').split(';')[0]!='application/json':
            return JSONResponse({'detail':'Ожидается JSON.'},415)
        if path!='/api/telegram':
            if request.headers.get('sec-fetch-site')=='cross-site':
                return JSONResponse({},403)
            who=request.client.host if request.client else 'unknown'
            if blocked(who,path,70 if path!='/api/pick' else 45):
                return JSONResponse({'detail':'Сделай паузу на минуту.'},429)
    response=await call_next(request)
    response.headers.update({'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
        'X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()',
        'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"})
    if path.startswith(('/api/','/owner')):
        response.headers['Cache-Control']='private, no-store'
    elif path.startswith(('/fonts/','/img/')):
        response.headers['Cache-Control']='public, max-age=86400'
    return response

class Model(BaseModel):
    model_config=ConfigDict(extra='forbid')
class Exercise(Model):
    i:int=Field(ge=0,le=9)
    value:str=Field(max_length=2200)
class Chat(Model):
    text:str=Field(min_length=1,max_length=2450)
class Pick(Model):
    code:str=Field(pattern=r'^[A-F0-9]{12}$')
    channel:Literal['quiz','catalog','dupe','list','personal']
    product:str=Field(max_length=32)
    clicked:bool=False
class Order(Model):
    code:str=Field(pattern=r'^[A-F0-9]{12}$')
    stage:Literal['new','chat','confirmed','paid','cancelled']
    total:int=Field(ge=0,le=10000000,strict=True)
    product:str=Field(max_length=32)
    manual:bool=False

@app.get('/healthz')
def health():
    return {'status':'ok','sample':len(edu.SAMPLE),'weeks':len(edu.data('course'))}

@app.get('/api/status')
def status():
    return {'bot':bot_user,'configured':bool(URL)}

@app.post('/api/number')
def check(payload:Exercise):
    ok,message=edu.check_num(payload.i,payload.value[:40])
    return dict(ok=ok,message=message)

@app.post('/api/sql')
def query(payload:Exercise):
    if payload.i>7:
        raise HTTPException(400,'Проверь номер задачи.')
    try:
        return edu.check_sql(payload.i,payload.value)
    except ValueError as e:
        raise HTTPException(400,str(e)) from None

@app.post('/api/coach')
def coach(payload:Chat):
    return dict(text=edu.bot(payload.text,BASE))

@app.post('/api/telegram')
async def telegram(request:Request):
    if not HOOK or not secrets.compare_digest(request.headers.get('x-telegram-bot-api-secret-token','').encode(),HOOK.encode()):
        raise HTTPException(403)
    body=await request.json()
    m=body.get('message') or {}
    group=m.get('chat',{})
    if group.get('type')!='private' or m.get('from',{}).get('is_bot') or not m.get('text'):
        return {'ok':True}
    if blocked(group.get('id'),'telegram',25):
        return {'ok':True}
    reply=await asyncio.to_thread(edu.bot,m['text'][:2450],BASE)
    return {'method':'sendMessage','chat_id':group['id'],'text':reply[:4000],
            'link_preview_options':{'is_disabled':True}}

@contextmanager
def db():
    if not URL:
        raise HTTPException(503,'База заказов пока не подключена.')
    try:
        import psycopg
        from psycopg.rows import dict_row
        with psycopg.connect(URL,connect_timeout=6,prepare_threshold=None,row_factory=dict_row) as conn:
            yield conn
    except HTTPException:
        raise
    except Exception as ex:
        log.warning('Database temporarily unavailable (%s)',type(ex).__name__)
        raise HTTPException(503,'База временно недоступна. Попробуй ещё раз.') from None

def db_ping():
    with db() as c:
        c.execute("SELECT code FROM arjenoir.picks LIMIT 0")
        row=c.execute("SELECT has_table_privilege(current_user,'arjenoir.picks','INSERT') AND has_table_privilege(current_user,'arjenoir.picks','UPDATE') AS ok").fetchone()
        if not row['ok']:
            raise RuntimeError()

@app.post('/api/pick')
def track(p:Pick):
    if p.product not in CODES:
        raise HTTPException(400)
    with db() as c:
        c.execute("""INSERT INTO arjenoir.picks AS a (code,channel,product,clicked)
                 VALUES (%s,%s,%s,%s)
                 ON CONFLICT (code) DO UPDATE SET clicked=a.clicked OR excluded.clicked
                 WHERE a.channel=excluded.channel AND a.product=excluded.product""",
                 (p.code,p.channel,p.product,p.clicked))
    return {'ok':True}

def owner(request:Request):
    got=request.headers.get('authorization','')
    if len(KEY)<24 or not secrets.compare_digest(got.encode(),('Bearer '+KEY).encode()):
        raise HTTPException(401,'Ключ не подошёл. Проверь ADMIN_KEY в Render.')

@app.post('/api/orders',dependencies=[Depends(owner)])
def orders():
    with db() as c:
        rows=c.execute("""SELECT code,opened,channel,product,clicked,stage,total,touched
                         FROM arjenoir.picks ORDER BY opened DESC LIMIT 10001""").fetchall()
    return dict(rows=rows[:10000],limited=len(rows)>10000,
                tg='active' if bot_user else 'pending' if TG else 'missing')

@app.post('/api/order',dependencies=[Depends(owner)])
def order(o:Order):
    if o.product not in CODES or (o.stage=='paid') != (o.total>0):
        raise HTTPException(400,'Укажи положительную сумму только для оплаченной продажи.')
    with db() as c:
        if o.manual:
            result=c.execute("""INSERT INTO arjenoir.picks(code,channel,product,stage,total)
                 VALUES (%s,'manual',%s,%s,%s) ON CONFLICT(code) DO NOTHING RETURNING code""",
                 (o.code,o.product,o.stage,o.total))
        else:
            result=c.execute("""UPDATE arjenoir.picks SET stage=%s,total=%s,product=%s,touched=now()
                 WHERE code=%s RETURNING code""",(o.stage,o.total,o.product,o.code))
        if not result.fetchone():
            raise HTTPException(409,'Код уже занят или запись отсутствует. Обнови список.')
    return {'ok':True}

def section():
    return FileResponse(edu.PUBLIC/'lab.html')
for area in ('learn','portfolio','owner','bot'):
    app.add_api_route('/'+area,section,methods=['GET','HEAD'])
app.mount('/',StaticFiles(directory=str(edu.PUBLIC),html=True))

