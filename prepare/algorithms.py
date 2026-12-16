"""Учебные варианты задач группы 216. Условия преподавателя не подтверждены.
Python 3, без сторонних библиотек. Запуск: python algorithms.py
"""
import random, math, time, csv
N=100

def grid(seed=42):
    rng=random.Random(seed)
    return [[rng.randint(1,9) for _ in range(N)] for _ in range(N)]

def cost(g,p):
    i=j=0; s=g[i][j]
    for d in p:
        i+=d; j+=1-d; s+=g[i][j]
    return s

def greedy(g):
    i=j=0; p=[]
    while i<N-1 or j<N-1:
        d=int(j==N-1 or (i<N-1 and g[i+1][j]<g[i][j+1]))
        p.append(d); i+=d; j+=1-d
    return p

def exact(g):
    dp=[[0]*N for _ in range(N)]; dp[0][0]=g[0][0]
    for i in range(N):
        for j in range(N):
            if i or j: dp[i][j]=g[i][j]+min(dp[i-1][j] if i else math.inf,dp[i][j-1] if j else math.inf)
    return dp[-1][-1]

def improve(g,p):
    p=p[:]; i=j=0
    for k in range(len(p)-1):
        a,b=p[k:k+2]
        if a!=b and g[i+b][j+1-b]<g[i+a][j+1-a]: p[k],p[k+1]=b,a
        i+=p[k]; j+=1-p[k]
    return p

def genetic(g,hybrid=False,seed=12,popsize=40,generations=80):
    rng=random.Random(seed); base=[0]*(N-1)+[1]*(N-1)
    pop=[rng.sample(base,len(base)) for _ in range(popsize)]
    if hybrid: pop[0]=greedy(g)
    history=[]
    for gen in range(generations+1):
        ranked=sorted(pop,key=lambda p:cost(g,p)); history.append(cost(g,ranked[0]))
        if gen==generations: return ranked[0],history
        new=ranked[:2]; pool=ranked[:max(2,popsize//4)]
        while len(new)<popsize:
            a,b=rng.choice(pool),rng.choice(pool); k=rng.randrange(1,len(a)); child=a[:k]; remaining=[N-1-child.count(0),N-1-child.count(1)]
            for d in b:
                if remaining[d]: child.append(d); remaining[d]-=1
            if rng.random()<.8:
                u,v=rng.sample(range(len(child)),2); child[u],child[v]=child[v],child[u]
            new.append(improve(g,child) if hybrid else child)
        pop=new

def rhs(x,y,p,model):
    if model=='LV':
        alpha,beta,delta,gamma=p
        return alpha*x-beta*x*y,delta*x*y-gamma*y
    r,a,K,h,e,m=p; q=a*x*y/(1+a*h*x)
    return r*x*(1-x/K)-q,e*q-m*y

def simulate(p,model='LV',x=40.,y=9.,dt=.05,steps=400):
    out=[(0.,x,y)]
    for n in range(steps):
        a,b=rhs(x,y,p,model); c,d=rhs(x+dt*a/2,y+dt*b/2,p,model); e,f=rhs(x+dt*c/2,y+dt*d/2,p,model); g,h=rhs(x+dt*e,y+dt*f,p,model)
        x+=dt*(a+2*c+2*e+g)/6; y+=dt*(b+2*d+2*f+h)/6
        if not (math.isfinite(x) and math.isfinite(y) and min(x,y)>=0): raise ValueError('Уменьшите шаг интегрирования')
        out.append(((n+1)*dt,x,y))
    return out

TRUE=(.8,.035,100.,.12,.4,.35)
BOUNDS=((.2,1.4),(.01,.08))
def observations(): return simulate(TRUE,'RM')[::20]
def loss(v,obs):
    try: pred=simulate((v[0],v[1],*TRUE[2:]),'RM')[::20]
    except (ValueError,OverflowError,ZeroDivisionError): return math.inf
    return sum(((x-u)/40)**2+((y-w)/9)**2 for (_,x,y),(_,u,w) in zip(pred,obs))/len(obs)

def local(v,obs):
    v=list(v); best=loss(v,obs)
    for i,step in enumerate((.025,.0015)):
        for sign in (-1,1):
            q=v[:]; lo,hi=BOUNDS[i]; q[i]=max(lo,min(hi,q[i]+sign*step)); f=loss(q,obs)
            if f<best: v,best=q,f
    return v

def fit(hybrid=False,seed=12,generations=24,size=24):
    rng=random.Random(seed); obs=observations(); pop=[[rng.uniform(lo,hi) for lo,hi in BOUNDS] for _ in range(size)]; hist=[]
    for n in range(generations+1):
        pop.sort(key=lambda v:loss(v,obs)); hist.append(loss(pop[0],obs))
        if n==generations: return pop[0],hist
        nxt=pop[:2]; pool=pop[:6]
        while len(nxt)<size:
            a,b=rng.choice(pool),rng.choice(pool); w=rng.random(); q=[]
            for i,(lo,hi) in enumerate(BOUNDS): q.append(max(lo,min(hi,w*a[i]+(1-w)*b[i]+rng.gauss(0,(hi-lo)*.04))))
            nxt.append(local(q,obs) if hybrid else q)
        pop=nxt

def gradient(x=8.,y=-6.,eta=.1,steps=30):
    out=[]
    for k in range(steps+1):
        out.append((k,x,y,(x-2)**2+2*(y+1)**2)); x-=eta*2*(x-2); y-=eta*4*(y+1)
    return out

def anneal(g, steps=5000, temperature=8., cooling=.998, seed=12):
    rng=random.Random(seed); p=greedy(g); v=cost(g,p); best=p[:]; b=v
    history=[(0,v,b)]
    for i in range(1,steps+1):
        q=p[:]; a,c=rng.sample(range(len(p)),2); q[a],q[c]=q[c],q[a]
        u=cost(g,q); d=u-v
        if d<=0 or rng.random()<math.exp(-d/max(temperature,1e-12)):
            p,v=q,u
        if v<b: best,b=p[:],v
        temperature*=cooling; history.append((i,v,b))
    return best,history

def main():
    g=grid(); opt=exact(g); print('Динамическое программирование (точный минимум):',opt)
    for name,run in [('ЖА',lambda:(greedy(g),[])),('ГА',lambda:genetic(g)),('ГА+ЖА',lambda:genetic(g,True))]:
        t=time.perf_counter(); p,h=run(); assert len(p)==198 and sum(p)==99 and cost(g,p)>=opt; print(name,cost(g,p),'отклонение %',round(100*(cost(g,p)/opt-1),2),'сек',round(time.perf_counter()-t,3))
    p,h=anneal(g); assert len(p)==198 and sum(p)==99 and cost(g,p)>=opt; print('Отжиг',cost(g,p))
    for model,p in [('LV',(.6,.06,.025,.5)),('RM',TRUE)]:
        data=simulate(p,model)
        with open(model+'.csv','w',newline='') as f: w=csv.writer(f); w.writerow(['t','x','y']); w.writerows(data)
    for h in (False,True):
        v,history=fit(h); assert history[-1]<=history[0]; print('RM', 'ГА+ЖА' if h else 'ГА',v,'ошибка',history[-1])
    print('Градиент:',gradient()[-1])
if __name__=='__main__': main()
