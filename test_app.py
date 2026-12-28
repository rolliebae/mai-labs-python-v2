"""Run with python -m unittest. All requests and data are local."""
import os, unittest, secrets
from unittest.mock import patch, AsyncMock
from fastapi.testclient import TestClient
import main
import education as edu

class Test(unittest.TestCase):
    def setUp(self):
        self.c=TestClient(main.app)
    def test_routes(self):
        for url in ('/', '/learn','/bot','/portfolio','/owner','/course.json','/practice.xlsx','/healthz','/img/atelier.webp'):
            res=self.c.get(url)
            self.assertEqual(res.status_code,200,url)
        self.assertEqual(self.c.get('/schema.sql').status_code,404)
        self.assertEqual(self.c.get('/healthz').json(),{'status':'ok','sample':60,'weeks':12})
    def test_checkers(self):
        for i,v in enumerate([60,24,12,6,12,'10%','0,5',24,'20',28]):
            self.assertTrue(self.c.post('/api/number',json={'i':i,'value':str(v)}).json()['ok'])
        for i,(q,s) in enumerate(edu.EX['sql']):
            self.assertTrue(self.c.post('/api/sql',json={'i':i,'value':s}).json()['ok'],q)
        self.assertFalse(edu.check_sql(0,'SELECT 60,60')['ok'])
        self.assertFalse(edu.check_sql(5,'SELECT id FROM ar_orders WHERE 0; SELECT id FROM ar_orders WHERE 0')['ok'])
        self.assertFalse(edu.check_num(2,'79')[0])
        self.assertEqual([sum(r[i] for r in edu.SAMPLE) for i in range(4,7)],[24,12,6])
    def test_isolation(self):
        for cmd in ('UPDATE ar_orders SET id=1','SELECT * FROM arjenoir.picks','PRAGMA database_list','SELECT * FROM sqlite_master','SELECT * FROM ar_picks; DELETE FROM ar_picks'):
            self.assertEqual(self.c.post('/api/sql',json=dict(i=0,value=cmd)).status_code,400,cmd)
        self.assertEqual(self.c.post('/api/orders',json={}).status_code,401)
        self.assertEqual(self.c.post('/api/telegram',json={}).status_code,403)
        self.assertEqual(self.c.post('/api/pick',json=dict(code='012345ABCDEF',channel='quiz',product='custom',total=1)).status_code,422)
        with patch.object(main,'KEY',secrets.token_hex(24)):
            self.assertEqual(self.c.post('/api/order',headers={'authorization':'Bearer '+main.KEY},json=dict(code='012345ABCDEF',stage='paid',product='cherry',total=0)).status_code,400)
    def test_chat(self):
        for w in range(1,13):
            self.assertIn('Неделя '+str(w),edu.bot('/week '+str(w),''))
        self.assertIn('Верно',self.c.post('/api/coach',json={'text':'/check 1 60'}).json()['text'])
        self.assertIn('Верно',edu.bot('/sql 1 '+edu.EX['sql'][0][1],''))
        with patch.object(main,'HOOK',secrets.token_hex(24)):
            item={'message':{'text':'/task 3','chat':{'id':41,'type':'private'}}}
            ans=self.c.post('/api/telegram',headers={'x-telegram-bot-api-secret-token':main.HOOK},json=item).json()
            self.assertEqual(ans['method'],'sendMessage')
            self.assertEqual(ans['chat_id'],41)
            self.assertIn('диалогу',ans['text'])
if __name__=='__main__':
    unittest.main()
