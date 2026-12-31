# OpenStreetMap 자료(osm.json, ODbL)로 public/js/townmap.js를 만든다. 필요: pip install shapely
import json,math,random
from shapely.geometry import Polygon,LineString,Point,MultiPolygon,box
from shapely.ops import unary_union,triangulate,linemerge
from shapely import affinity,STRtree,constrained_delaunay_triangles
from tf import *
random.seed(4); K=1/S
d=json.load(open('osm.json'))
import fashion as FA, sports as SP, gas as GA, civic as CV, blocks as BL
for k in ('ZONE','FRONT','BUILD','HOUSE','ASPH','PAVE','PLOT','WOOD','HEDGE','CARS','LINE','WALL','DROP','ROAD'): setattr(FA,k,getattr(FA,k)+(getattr(BL,k) if k in('ASPH','CARS','LINE') else [])+getattr(CV,k)+getattr(GA,k)+getattr(SP,k))   # 주유소와 체육시설도 같은 방법으로 놓는다
FA.NODE.update(SP.NODE); FA.NODE.update(GA.NODE); FA.NODE.update(CV.NODE)
WALK=Polygon([(-150,350),(-60,352),(0,318),(180,288),(440,232),(600,160),(842,40),*CV.WALK_E,*SP.WALK[2:],(-372,-497),(-370,-300),(-350,-160),(-295,20),(-235,110),*GA.WALK])
VIEW=WALK.buffer(95); SITEm=[[-69,50],[-69,3],[-58,0],[-58,-54],[-32,-80],[56,-80],[56,88],[-39,53]]; SITE=Polygon([inv(p) for p in SITEm])
def mbox(x0,z0,x1,z1): return Polygon([inv(p) for p in [(x0,z0),(x1,z0),(x1,z1),(x0,z1)]])
# ── 도로 고치기: 학교 모형과 맞물리는 길만 손으로 맞춘다 (모형 좌표)
import front as FR, fashion as FA
_px=lambda p:(round((p[0]-FR._E)*FR._K+1002),round(496.5-(p[1]-FR._N)*FR._K))
# 정문 앞 네 블록을 두른 길은 위성사진의 길 가운데로 옮긴다 (OSM 점의 화소 → 실제 화소)
SNAP={(1199,262):(1205,266),(1500,253):(1510,268),(1499,457):(1510,457),(1501,650):(1511,650),(1503,848):(1512,848),(1501,35):(1508,35),(1505,1045):(1510,1045),(1023,454):(1045,456),(1028,629):(1044,629),(1028,645):(1044,646),(1030,848):(1043,848),(1034,1045):(1040,1045),(1153,646):(1161,647),(1156,846):(1161,848)}
def near(k,name,p,q): return k.get('name')==name and math.dist(p[0],inv(q))<9
roads=[]
for k,p in d['roads']:
    if not k.get('highway'): continue
    p=[tuple(a) for a in p]
    if any((round(p[0][0]),round(p[0][1]))==a and (round(p[-1][0]),round(p[-1][1]))==b for a,b in FA.DROP): continue
    r=[(round(x),round(z)) for x,z in map(tf,p)]; m=[tf(FR.css(*SNAP[_px(a)])) if _px(a) in SNAP else tf(FA.NODE.get((round(a[0]),round(a[1])),a) if k['highway']=='residential' else a) for a in p]
    if (54,-102) in r and (64,94) in r:
        i=r.index((54,-107)); j=r.index((64,94)); m=m[:i]+[(58.5,-107),(60.4,-92),(60.4,-30),(60.4,96)]+[(65,116)]+m[j+1:]
    elif r[:1]==[(104,-175)] and r[-1]==(54,-107): m[-1]=(58.5,-107)
    elif r[0]==(57,-42) and (106,-6) in r: m[0]=(60.4,-38.5)
    elif r[0]==(64,94) and (-38,71) in r: m=[(60.4,96),(-40,62)]+m[2:]; m=[(-50,-74) if (round(a),round(b))==(-43,-67) else (-34,-89) if (round(a),round(b))==(-25,-85) else (-67,-56) if (round(a),round(b))==(-66,-52) else (a,b) for a,b in m]
    elif r[0]==(55,-81) and r[1]==(-25,-85): m[0]=(60.4,-89); m[1]=(-34,-89)
    roads.append((k,LineString([inv(q) for q in m])))
roads.append(({'highway':'service'},LineString([FR.css(1340,266),FR.css(1340,457)]))); roads.append(({'highway':'service'},LineString([FR.css(*p) for p in [(1168,303),(1206,350),(1235,363),(1300,362)]])))
roads+=[({'highway':'track'},LineString(l)) for l in SP.TRACK]+[({'highway':'service'},LineString(l)) for l in FA.ROAD]   # 패션타운 매장 사이 안길
MAIN={'포도원로':10.5,'수인로3409번길':10,'신천천서로':8.5,'신천천동로':8,'신천로':10,'복지로':11}
SIDE={'포도원로','수인로3409번길','신천로','복지로'}
def width(k):
    h=k['highway']; n=k.get('name')
    if n in MAIN: return MAIN[n]
    return {'primary':12.6,'secondary':9.2,'tertiary':10,'primary_link':5.5,'secondary_link':5.5,'tertiary_link':5,'residential':6.2 if k.get('oneway')=='yes' else 6.8,'service':4.6,'pedestrian':7.5,'track':3.5}.get(h,0)
R=[]
for k,l in roads:
    w=width(k)*K
    if not w or not l.intersects(VIEW): continue
    if k.get('bridge') and k['highway']=='secondary': continue
    R.append((k,l,w))
surf=lambda f,c=1: unary_union([l.buffer(w/2,cap_style=c,join_style=1,quad_segs=3) for k,l,w in R if f(k)])
big=lambda k:k['highway'] in('primary','secondary','tertiary') or k.get('name') in SIDE
ped=lambda k:k['highway']=='pedestrian'
med=unary_union([l.buffer(w/2+1.3*K,cap_style=2) for k,l,w in R if k['highway'] in('primary','secondary')])
road=surf(lambda k:not ped(k)); pedp=surf(ped).difference(road)
bigline=unary_union([l.buffer(w/2+3.8*K,cap_style=2,quad_segs=3) for k,l,w in R if big(k)])
street=mbox(57.6,-88,63.3,92); custom=mbox(57,-90,82,92)
# 물길
stream=[LineString(p) for k,p in d['roads'] if k.get('waterway')=='stream' and k.get('name')=='신천'][0]
cut=box(-2000,-2000,596,-150).union(box(-2000,-2000,560,-120)); water=stream.buffer(8.5*K,cap_style=2).intersection(cut).intersection(WALK.buffer(130))
if water.geom_type!='Polygon': water=max(water.geoms,key=lambda g:g.area)
BR=unary_union([l.buffer(w/2+1.2,cap_style=2) for k,l,w in R if l.intersects(stream) and not(k.get('name') or '').startswith('신천천')]).intersection(water.buffer(1.5))
bridges=[g for g in (BR.geoms if hasattr(BR,'geoms') else [BR]) if g.area>25]
# 땅
areas=[(k,Polygon(p).buffer(0)) for k,p in d['areas'] if len(p)>3 and p[0]==p[-1]]
park=[(k.get('name'),g) for k,g in areas if k.get('leisure')=='park' and g.intersects(VIEW)]
green=[g for k,g in areas if (k.get('landuse') in('meadow','grass','village_green') or k.get('natural') in('heath','wood','scrub')) and g.intersects(VIEW)]
farm=[g for k,g in areas if k.get('landuse')=='farmland' and g.intersects(VIEW)]
school=[(k.get('name'),g) for k,g in areas if k.get('amenity')=='school' and g.intersects(VIEW)]
xz=unary_union([Polygon(z).buffer(0) for z in FA.ZONE])   # 이 안은 사진대로 따로 그린다
pitch=[g for k,g in areas if k.get('leisure')=='pitch' and g.intersects(VIEW) and not xz.contains(g.centroid)]
parking=[g for k,g in areas if k.get('amenity')=='parking' and g.intersects(VIEW) and not xz.contains(g.centroid)]
allroad=unary_union([road,pedp,bigline])
# ── 건물
B=[]; market=Polygon([(425,85),(480,150),(655,60),(640,-20),(545,-70),(500,-45),(440,20)])
hard=unary_union([road.buffer(.5),pedp.buffer(.3),water.buffer(2),SITE.buffer(1),custom])
mainl=unary_union([l.buffer(w/2+13) for k,l,w in R if big(k) or k.get('name') in('신천천서로','신천천동로')])
def largest(g): 
    if g.is_empty: return None
    return max(g.geoms,key=lambda a:a.area) if hasattr(g,'geoms') else g
def add(g,t,fl,**o):
    g=g.simplify(.45)
    if g.geom_type!='Polygon' or g.area<14: return
    g=Polygon(g.exterior); B.append((g,t,fl,o))
for k,p in d['b']:
    if len(p)<4: continue
    g=Polygon(p).buffer(0); g=largest(g) if g.geom_type!='Polygon' else g
    if g is None or g.is_empty: continue
    c=g.centroid; lv=int(k.get('building:levels',0) or 0)
    tower=lv>=20 and WALK.distance(c)<420
    if not(VIEW.contains(c) or tower) or SITE.contains(c): continue
    if not tower: g=largest(g.difference(hard))
    if g is None or g.area<14: continue
    A=g.area
    if lv>=20: t,fl='apt',lv
    elif k['building'] in('apartments',): t,fl='apt',lv or 15
    elif any(s.contains(c) for _,s in school): t,fl='school',4
    elif market.contains(c): t,fl=('market',2 if A>150 else random.choice([1,2,2])) if A<900 else ('com',4)
    elif g.intersects(mainl) and A>70: t,fl='com',lv or random.choice([3,4,4,5,5,6])
    elif A<55: t,fl='villa',random.choice([1,2])
    else: t,fl='villa',lv or random.choice([2,3,3,4,4])
    add(g,t,fl)
nosm=len(B)
for b in B: b[3]['osm']=1
tree=unary_union([b[0].buffer(.8) for b in B])
occupied=[tree]
# 빈 구역 채우기
parks=unary_union([g for _,g in park]+[g for _,g in school]+pitch+green+farm+[g for g in parking])
blocks=VIEW.difference(unary_union([allroad.buffer(.6),water.buffer(5),parks.buffer(1),SITE.buffer(2),custom,mbox(-90,-125,70,-80)]))
blocks=[b for b in blocks.geoms if b.area>120]
APT=[box(70,-243,186,-146),box(70,-341,186,-290),box(200,-241,300,-196)]
def dens(p):
    x,y=p.x,p.y
    if x<-95 and y>-480: return .30
    if x<40 and y<-395: return .5
    if y>45 and x<175 and y<260: return .22
    if y<-480 or x>560: return .8
    return .97
placed=[]
def free(r): return not any(r.intersects(q) for q in placed)
def ang(a,b): return math.atan2(b[1]-a[1],b[0]-a[0])
nblk=0
for b in blocks:
    if tree.intersection(b).area>.1*b.area: continue
    nblk+=1; placed=[]; apt=any(a.contains(b.representative_point()) for a in APT)
    in_=b.buffer(-1.0)
    if apt:
        x0,y0,x1,y1=b.bounds; y=y0+3
        while y+10<y1-1:
            r=box(x0+4,y,x1-4,y+10)
            r=largest(r.intersection(in_)); 
            if r is not None and r.area>220: r=box(*r.bounds); 
            if r is not None and r.area>220 and in_.buffer(1).contains(r): add(r,'slab',5); placed.append(r)
            y+=22
        continue
    for ring in range(3):
        src=b.buffer(-1.2-ring*15.5)
        for poly in (src.geoms if hasattr(src,'geoms') else [src]):
            if poly.is_empty: continue
            ex=list(poly.simplify(.8).exterior.coords)
            if not Polygon(ex).exterior.is_ccw: ex=ex[::-1]
            for a,c in zip(ex,ex[1:]):
                L=math.dist(a,c); 
                if L<7: continue
                th=ang(a,c); s=.4
                while s<L-6:
                    w=min(random.uniform(9.5,15),L-s-.3); dp=random.uniform(9,12.5)
                    if w<6.5: break
                    r=affinity.rotate(box(0,0,w,dp),th,origin=(0,0),use_radians=True); r=affinity.translate(r,a[0]+math.cos(th)*s,a[1]+math.sin(th)*s)
                    s+=w+random.uniform(1.0,2.4)
                    if not in_.buffer(.4).contains(r) or not free(r): continue
                    D=dens(r.centroid)
                    if random.random()>D: continue
                    placed.append(r.buffer(.7,join_style=2)); m=r.intersects(mainl)
                    if D<.4: add(r,random.choice(['shed','shed','villa']),random.choice([1,1,2]))
                    elif m: add(r,'com',random.choice([2,3,3,4,4,5]))
                    else: add(r,'villa',random.choice([2,3,4,4,4,5]))
print('osm b',nosm,'all b',len(B),'blocks',nblk)
import farm as F
zone=Polygon(F.ZONE).buffer(0)
B=B[:nosm]+[b for b in B[nosm:] if not b[0].intersects(zone)]
BARNS=[(c,Polygon(p)) for c,p in F.BARN]; BARNS=[(c,g) for c,g in BARNS if not g.intersects(road.buffer(.3)) or g.difference(road.buffer(.5)).area>.7*g.area]
HOUSES=[p for p in F.HOUSE]
# 고가차도 서쪽과 서해안로 둘레 농지
import west as WE
wzone=unary_union([Polygon(z).buffer(0) for z in WE.ZONE]).difference(SITE.buffer(4))
B=B[:nosm]+[b for b in B[nosm:] if not b[0].intersects(wzone)]
def fit(p,lo=.45):
    g=Polygon(p).buffer(0); h=largest(g.difference(unary_union([road.buffer(.4),SITE.buffer(1)])))
    return None if h is None or h.area<lo*g.area or h.area<8 else Polygon(h.exterior).simplify(.3)
new=[]
for c,p in WE.BARN:
    g=fit(p)
    if g is None: print('west: skip',c,[round(v) for v in p[0]]); continue
    new.append((c,g))
wb=[]
for ty,fl,c,n,p in WE.BUILD:
    g=fit(p)
    if g is not None: wb.append((g,ty,fl,{'rc':c,'n':n}))
allnew=unary_union([g for _,g in new]+[b[0] for b in wb])
BARNS=[(c,g) for c,g in BARNS if g.intersection(allnew).area<.15*g.area]+new
osm_hit=[b for b in B[:nosm] if b[0].intersection(allnew).area>.3*b[0].area]; print('west: osm overlap',len(osm_hit))
HOUSES+=[p for p in WE.HOUSE if Polygon(p).intersection(road.buffer(.3)).area<.12*Polygon(p).area]
print('west: barns',len(new),'houses',len(HOUSES),'left',len(B))
print('farm: left',len(B),'barns',len(BARNS))
B+=wb
# 아파트 단지: 지어낸 것을 빼고 위성사진대로 세운다
import apt as AP
azone=unary_union([Polygon(z) for z in AP.ZONES])
B=[b for b in B if not azone.contains(b[0].representative_point())]
keep=road.buffer(.3)
for pts,t,fl,rc,n in AP.BUILD:
    g=largest(Polygon(pts).buffer(0).difference(keep))
    if g is None or g.area<10: print('apt: skip',pts[0]); continue
    B.append((Polygon(g.exterior).simplify(.3),t,fl,{'rc':rc,'n':n}))
print('apt: all',len(B))
# 고가차도: 밑과 진입로 사이를 비우고, 지어낸 건물 대신 마당과 숲을 둔다
import over as OV
fall=unary_union([Polygon(p[3]).buffer(1.2) for p in FA.FRONT]+[Polygon(p[4]).buffer(1.2) for p in FA.BUILD])   # 패션타운 건물 자리
flyl=[LineString(p) for k,p in d['roads'] if k.get('name')==OV.NAME]
under=unary_union([l.buffer(OV.HALF,cap_style=2) for l in flyl]+[Polygon(list(flyl[0].coords)+list(flyl[1].coords)).buffer(0)])
yard=Polygon(OV.YARD).buffer(0).difference(allroad.buffer(.5)); woods=[Polygon(w).buffer(0).difference(unary_union([allroad.buffer(1),allnew.buffer(1.5),SITE,fall])) for w in OV.WOOD[1:]+WE.WOOD+FA.WOOD]
gone=unary_union([yard]+woods)
n0=len(B); B=[b for b in B if not b[0].intersects(under) and not (b[0].intersects(gone) and 'osm' not in b[3])]
print('over: removed',n0-len(B))
# 정문 앞 네 블록: 실제 지붕 자리대로
import front as FR
field=Polygon(FR.FIELD).buffer(0); fzone=Polygon(FR.ZONE).buffer(0).union(field); HOUSES+=FR.HOUSE; BARNS+=[(c,Polygon(p)) for c,p in FR.BARN]; B=[b for b in B if not fzone.contains(b[0].representative_point())]; take=[]
for n,fl,fh,p in FR.FRONT:
    g=Polygon(p).buffer(0); h=largest(g.difference(road.buffer(.3)))
    if h.area<.97*g.area: print('front: 길과 겹침',n,round(g.area-h.area,1))
    take.append(g); B.append((Polygon(p),'hand',fl,{'front':(n,fl,fh)}))
for t,fl,c,n,p in FR.BUILD:
    g=largest(Polygon(p).buffer(0).difference(unary_union([road.buffer(.3)]+[a.buffer(.05) for a in take])))
    if g is None or g.area<.6*Polygon(p).area: print('front: skip',t,c,[round(v) for v in p[0]]); continue
    take.append(g); B.append((Polygon(g.exterior).simplify(.2),t,fl,{'rc':c,'n':n,'flat':1}))
ftake=unary_union(take); B=[b for b in B if b[0].centroid.distance(ftake)>40 or 'front' in b[3] or 'flat' in b[3] or b[0].intersection(ftake).area<.5]
print('front: all',len(B))
# 패션타운: 매장은 하나씩, 뒤쪽은 다른 동네처럼
xzone=unary_union([Polygon(z).buffer(0) for z in FA.ZONE]); inx=lambda g:xzone.contains(g.representative_point())
B=[b for b in B if not inx(b[0])]; BARNS=[(c,g) for c,g in BARNS if not inx(g)]; HOUSES=[p for p in HOUSES if not inx(Polygon(p))]+FA.HOUSE; take=[]
for n,fl,fh,p in FA.FRONT:
    g=Polygon(p).buffer(0); c=g.difference(road.buffer(.3)).area/g.area
    if c<.985: print('fashion: 길과 겹침',n,round((1-c)*g.area,1))
    take.append(g); B.append((Polygon(p),'hand',fl,{'front':(n,fl,fh),'fash':1}))
for t,fl,c,n,p in FA.BUILD:
    g=largest(Polygon(p).buffer(0).difference(unary_union([road.buffer(.3)]+[a.buffer(.05) for a in take])))
    if g is None or g.area<.6*Polygon(p).area: print('fashion: skip',t,c,[round(v) for v in p[0]]); continue
    take.append(g); B.append((Polygon(g.exterior).simplify(.2),t,fl,{'rc':c,'n':n or 0,'flat':1,'fash':1}))
ftake=unary_union(take); B=[b for b in B if 'fash' in b[3] or b[0].centroid.distance(ftake)>40 or b[0].intersection(ftake).area<.5]
print('fashion: all',len(B))
# 골목 안쪽: 짐작으로 놓은 집을 항공사진에서 따라 그린 건물로 바꾼다
new=[]; hold=unary_union([road.buffer(.3)]+[b[0].buffer(.05) for b in B if 'front' in b[3] or 'fash' in b[3]]); bopen=unary_union([Polygon(p).buffer(0) for p in BL.OPEN]); sk=0
for t,fl,c,n,p,k in BL.BUILD:
    q=Polygon(p).buffer(0); g=q.difference(hold); g=largest(g) if not g.is_empty else None
    if g is None or g.area<.55*q.area: sk+=1; print('blocks: skip',k,t,[round(v) for v in p[0]]); continue
    hold=hold.union(g.buffer(.05)); new.append([g,t,fl,{'rc':c,'n':n,'flat':1,'blk':1}])
ntree=STRtree([b[0] for b in new]); keep=[]; n0=len(B)
for b in B:
    if 'front' in b[3] or 'fash' in b[3]: keep.append(b); continue
    ov=[(new[i][0].intersection(b[0]).area,new[i][0].area) for i in ntree.query(b[0])]
    if sum(a for a,_ in ov)>.12*b[0].area or any(a>.3*A for a,A in ov) or b[0].intersection(bopen).area>.35*b[0].area: continue
    keep.append(b)
ku=unary_union([b[0].buffer(.05) for b in keep]); add=[]
for g,t,fl,o in new:
    g=largest(g.difference(ku))
    if g is not None and g.area>18: add.append((Polygon(g.exterior).simplify(.2),t,fl,o))
print('blocks: 짐작',n0-len(keep),'동을 빼고 사진대로',len(add),'동, 건너뜀',sk); B=keep+add
# 벽마다 길에 닿았는지
near_r=allroad.buffer(5.5); pr=near_r
def edges(g,t):
    ex=list(g.exterior.coords)[:-1]; 
    if not Polygon(ex).exterior.is_ccw: ex=ex[::-1]
    m=0
    from shapely.prepared import prep
    for i,(a,c) in enumerate(zip(ex,ex[1:]+ex[:1])):
        L=math.dist(a,c)
        if L<3 or i>29: continue
        nx,ny=(c[1]-a[1])/L,-(c[0]-a[0])/L; q=Point((a[0]+c[0])/2+nx*1.2,(a[1]+c[1])/2+ny*1.2)
        if P_near.contains(q): m|=1<<i
    return ex,m
from shapely.prepared import prep
P_near=prep(near_r)
r1=lambda p:[round(p[0]*10),round(p[1]*10)]
TY=['villa','com','market','apt','slab','school','shed','hand']
outB=[]
for g,t,fl,o in B:
    ex,m=edges(g,t); q=[r1(tf(p)) for p in ex]; flat=[q[0][0],q[0][1]]
    for a,b in zip(q,q[1:]): flat+= [b[0]-a[0],b[1]-a[1]]
    outB.append([TY.index(t),fl,m]+flat)
# ── 바닥 면: 삼각형으로
slope=mbox(-75,-96,106,104)
def tris(g,cell=5):
    out=[]; g=g.buffer(0)
    def cd(q):
        for a in (q.geoms if hasattr(q,'geoms') else [q]):
            if a.geom_type!='Polygon' or a.area<.05: continue
            for t in constrained_delaunay_triangles(a).geoms: 
                c=list(t.exterior.coords)[:3]
                if t.area>.02: out.append(c)
    cd(g.difference(slope).simplify(.15)); inn=g.intersection(slope)
    if not inn.is_empty:
        mx=[tf(p) for p in slope.exterior.coords]
        for x in range(-75,106,6):
            for z in range(-96,104,6): cd(inn.intersection(mbox(x,z,x+6,z+6)))
    return out
def pack(T):
    V={};vs=[];ix=[]
    for t in T:
        t=[r1(tf(p)) for p in t]
        if (t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1])>0: t=[t[0],t[2],t[1]]   # 위에서 보이게
        for p in t:
            p=tuple(p)
            if p not in V: V[p]=len(vs)//2; vs+=p
            ix.append(V[p])
    return [vs,ix]
clip=VIEW.buffer(60)
side=bigline.difference(unary_union([road,med,street])).intersection(clip)
roadS=road.difference(street.union(SITE.buffer(.6))).intersection(clip)
medS=med.difference(road).intersection(clip); medS=medS.difference(unary_union([l.buffer(w/2) for k,l,w in R if not k['highway'] in('primary','secondary')]))
surfs={'road':pack(tris(roadS)),'side':pack(tris(side.difference(medS))),'ped':pack(tris(pedp.intersection(clip))),'med':pack(tris(medS)),'deck':pack(tris(unary_union(bridges).difference(road)))}
print({k:(len(v[0])//2,len(v[1])//3) for k,v in surfs.items()})
# ── 길 표시
MK=[];DIM=[]
def quad(c,l,x,y,th):
    d=[round(l*S*100),round(x*S*100),'wyr'.index(y)]
    if d not in DIM: DIM.append(d)
    a=tf(c); b=tf((c[0]+math.cos(th),c[1]+math.sin(th))); MK.extend([round(a[0]*100),round(a[1]*100),round(math.degrees(math.atan2(b[0]-a[0],b[1]-a[1]))*10)%1800,DIM.index(d)])
def at(l,s): 
    p=l.interpolate(s); q=l.interpolate(min(l.length,s+.5)); o=l.interpolate(max(0,s-.5)); return (p.x,p.y),math.atan2(q.y-o.y,q.x-o.x)
others=[(k,l.buffer(w/2+.8),k.get('name')) for k,l,w in R]; otree=STRtree([o[1] for o in others])
def junction(pt,k):
    P=Point(pt)
    for i in otree.query(P):
        kk,g,n=others[i]
        if n!=k.get('name') and kk['highway'] not in('service','pedestrian','track') and g.contains(P): return True
    return False
for k,l,w in R:
    if not l.intersects(WALK.buffer(60)): continue
    h=k['highway']; off=[]
    if h=='primary': off=[('w',-w/6,3,5),('w',w/6,3,5),('y',w/2-.45,4,0),('w',-w/2+.45,4,0)]
    elif h=='secondary': off=[('w',0,3,5),('y',w/2-.4,4,0),('w',-w/2+.4,4,0)]
    elif h=='tertiary' or k.get('name') in MAIN: off=[('y',-.14,4,0),('y',.14,4,0),('w',-w/2+.4,4,0),('w',w/2-.4,4,0)]
    elif h=='residential' and k.get('name') and l.length>40: off=[('y',-w/2+.45,4,0)]
    for c,o,on,gap in off:
        s=2
        while s<l.length-2:
            p,th=at(l,s); q=(p[0]-math.sin(th)*o,p[1]+math.cos(th)*o)
            if not junction(q,k) and VIEW.contains(Point(q)) and not custom.contains(Point(q)): quad(q,on+(.15 if gap==0 else 0),.13,c,th)
            s+=on+gap
# 횡단보도
cx=[p for k,p in d['pts'] if k.get('highway')=='crossing']
ends=[]
for k,l,w in R:
    if big(k) or k.get('name') in MAIN: continue
    if k['highway']!='residential': continue
    for e in(0,1):
        s=0 if e==0 else l.length
        P=l.interpolate(s)
        for kk,ll,ww in R:
            if big(kk) and ll.distance(P)<ww/2+.5 and kk['highway']!='primary' : ends.append((l,w,(ww/2+3.2) if e==0 else l.length-ww/2-3.2)); break
nz=0; seen=[]
def zebra(l,w,s,yel=False):
    global nz
    if s<0 or s>l.length: return
    p,th=at(l,s)
    if any(math.dist(p,q)<7 for q in seen) or not WALK.buffer(20).contains(Point(p)) or custom.contains(Point(p)): return
    seen.append(p); nz+=1; x=-w/2+.35
    i=0
    while x<w/2-.2: quad((p[0]-math.sin(th)*x,p[1]+math.cos(th)*x),3.4,.5,'w',th); x+=1.0; i+=1
for P in cx:
    P=Point(P)
    for k,l,w in R:
        if k['highway'] in('primary','secondary','tertiary') or k.get('name') in MAIN or k['highway']=='residential':
            if l.distance(P)<4: zebra(l,w,l.project(P))
for l,w,s in ends: zebra(l,w,s)
for k,l,w in R:
    if k.get('name')=='포도원로':
        for s in range(0,int(l.length),6):
            p,th=at(l,s+3)
            if 25<p[0]<215: quad(p,4.2 if s%12 else 6.1,w-.9,'r',th)
print('zebra',nz,len(MK)//4,DIM)
# ── 나무, 가로등, 전봇대, 자동차
nob=unary_union([under]+[b[0].buffer(.6) for b in B]+[custom,SITE.buffer(1.5)]+[g.buffer(.6) for c,g in BARNS]+[Polygon(p).buffer(.6) for p in HOUSES]); nobP=prep(nob); roadP=prep(road.buffer(.2)); wat=prep(water.buffer(.3)); viewP=prep(VIEW); jn=lambda q,k:junction(q,k)
T=[];LAMP=[];CAR=[];POLE=[]
def tr(p,s,k=0):
    P=Point(p)
    if viewP.contains(P) and not nobP.contains(P) and not roadP.contains(P) and not wat.contains(P): T.append(r1(tf(p))+[round(s*10),k])
def side_pts(l,o,step,s0=4):
    s=s0
    while s<l.length-3:
        p,th=at(l,s); yield (p[0]-math.sin(th)*o,p[1]+math.cos(th)*o),th; s+=step
for k,l,w in R:
    h=k['highway']; n=k.get('name')
    if h=='primary':
        for q,th in side_pts(l,-(w/2+1.6),8.5): tr(q,random.uniform(1.2,1.6))
        for q,th in side_pts(l,-(w/2+.8),34,9): LAMP.append(r1(tf(q))+[round(math.degrees(th))]) if viewP.contains(Point(q)) else 0
    elif h=='secondary':
        for q,th in side_pts(l,-(w/2+2.4),13): tr(q,random.uniform(1,1.5),random.choice([0,0,3]))
        for q,th in side_pts(l,-(w/2+.8),38,9): LAMP.append(r1(tf(q))+[round(math.degrees(th))]) if viewP.contains(Point(q)) else 0
    elif n in SIDE:
        for o in(1,-1):
            for q,th in side_pts(l,o*(w/2+1.2),14): 
                if not jn(q,k): tr(q,random.uniform(.8,1.1))
        for q,th in side_pts(l,-(w/2+.7),36,12): LAMP.append(r1(tf(q))+[round(math.degrees(th))]) if viewP.contains(Point(q)) and not jn(q,k) else 0
    if h=='residential' and not custom.intersects(l) and l.length>25 and l.intersects(VIEW):
        ch=[]
        for q,th in side_pts(l,(w/2+.35),32,6):
            if viewP.contains(Point(q)) and not nobP.contains(Point(q)) and not wat.contains(Point(q)): ch.append(r1(tf(q)))
        if len(ch)>1 and n not in SIDE: POLE.append(sum(ch,[]))
        for o in ([-1] if k.get('oneway')=='yes' else [-1,1]):
            for q,th in side_pts(l,o*(w/2-1.05),6.3,7):
                D=.5 if q[0]>40 else .22
                if random.random()<D and viewP.contains(Point(q)) and not jn(q,k) and not any(math.dist(q,z)<5 for z in seen):
                    a=tf(q); b=tf((q[0]+math.cos(th),q[1]+math.sin(th))); CAR.append(r1(a)+[round(math.degrees(math.atan2(b[0]-a[0],b[1]-a[1])))+(180 if random.random()<.3 else 0),random.randrange(9)])
for g in parking:
    if g.area<120: continue
    mr=g.minimum_rotated_rectangle; c=list(mr.exterior.coords); a,b,e=c[0],c[1],c[2]
    if math.dist(a,b)<math.dist(b,e): a,b,e=c[1],c[2],c[3]
    L,W=math.dist(a,b),math.dist(b,e); ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; vx,vy=(e[0]-b[0])/W,(e[1]-b[1])/W
    v=2.6
    while v<W-2:
        u=1.8
        while u<L-1.5:
            q=(a[0]+ux*u+vx*v,a[1]+uy*u+vy*v)
            if random.random()<.6 and g.buffer(-.8).contains(Point(q)) and not nobP.contains(Point(q)) and not wat.contains(Point(q)):
                p=tf(q); p2=tf((q[0]+vx,q[1]+vy)); CAR.append(r1(p)+[round(math.degrees(math.atan2(p2[0]-p[0],p2[1]-p[1]))),random.randrange(9)])
            u+=2.6
        v+=10.5
for s in(1,-1):
    for q,th in side_pts(stream.intersection(cut) if stream.intersection(cut).geom_type=='LineString' else max(stream.intersection(cut).geoms,key=lambda g:g.length),s*(8.5*K+1.6),7.5): tr(q,random.uniform(.9,1.4),random.choice([0,0,0,1]))
def scatter(g,area,s,ks):
    x0,y0,x1,y1=g.bounds; n=int(g.area/area)
    for _ in range(n*3):
        p=(random.uniform(x0,x1),random.uniform(y0,y1))
        if n<=0: break
        if g.contains(Point(p)): tr(p,random.uniform(*s),random.choice(ks)); n-=1
for n,g in park:
    e=g.buffer(-1.5)
    if e.is_empty: continue
    if g.area<4000:
        for q in range(0,int(e.exterior.length),7): p=e.exterior.interpolate(q); tr((p.x,p.y),random.uniform(.8,1.2),random.choice([0,0,1,2]))
    else: scatter(g,85,(1,1.7),[0,0,1,3])
for g in green: scatter(g,190,(.8,1.4),[0,0,3])
for g in farm: scatter(g,900,(.8,1.2),[0])
scatter(Polygon([(-420,-480),(-345,-480),(-300,40),(-240,130),(-330,130)]).difference(allroad),75,(1.1,1.9),[0,0,3,1])
for b in blocks:
    c=b.representative_point()
    if dens(c)<.4: scatter(b,260,(.8,1.4),[0,0,3])
for line in F.HEDGE:
    l=LineString(line)
    for s in range(0,int(l.length),4): p=l.interpolate(s); tr((p.x+random.uniform(-2,2),p.y+random.uniform(-2,2)),random.uniform(.9,1.4),random.choice([0,0,3]))
for p,dr in AP.CARS+WE.CARS:
    if nobP.contains(Point(p)) or roadP.contains(Point(p)): continue
    a=tf(p); b=tf((p[0]+(dr=='h'),p[1]+(dr=='v'))); CAR.append(r1(a)+[round(math.degrees(math.atan2(b[0]-a[0],b[1]-a[1])))+random.choice([0,180]),random.randrange(9)])
for i,p in enumerate(OV.TRUCKS):
    a=tf(p); b=tf((p[0]+(1 if i<3 else 0),p[1]+1)); CAR.append(r1(a)+[round(math.degrees(math.atan2(b[0]-a[0],b[1]-a[1]))),0])
xpave=unary_union([Polygon(p).buffer(0) for p in FA.ASPH]+[Polygon(p[2]).buffer(0) for p in FA.PLOT]+[Polygon(p).buffer(0) for p in SP.CLEAR+GA.CLEAR+CV.CLEAR]); T=[t for t in T if not xpave.contains(Point(inv((t[0]/10,t[1]/10))))]   # 마당과 밭에 아무렇게나 난 나무는 뺀다
xpine=Polygon(FA.PINE).buffer(3); T=[[t[0],t[1],round(t[2]*.62),1] if xpine.contains(Point(inv((t[0]/10,t[1]/10)))) else t for t in T]
CAR=[c for c in CAR if not xzone.contains(Point(inv((c[0]/10,c[1]/10))))]
for p,an in FA.CARS:
    if nobP.contains(Point(p)): continue
    an=math.radians(an); a=tf(p); b=tf((p[0]+math.cos(an),p[1]-math.sin(an))); CAR.append(r1(a)+[round(math.degrees(math.atan2(b[0]-a[0],b[1]-a[1])))+random.choice([0,180]),random.randrange(9)])
for i,h in enumerate(FA.HEDGE):
    l=LineString(h); sp=i>=len(FA.HEDGE)-len(SP.HEDGE)
    for q in range(0,int(l.length*10),24): p=l.interpolate(q/10); tr((p.x+random.uniform(-.6,.6),p.y+random.uniform(-.6,.6)),random.uniform(.4,.62) if sp else random.uniform(.55,.95),0 if sp else random.choice([0,3]))
scatter(Polygon(FA.SHRUB).buffer(-.8),22,(.5,.8),[0,3])
for i,w in enumerate(woods):
    for g in (w.geoms if hasattr(w,'geoms') else [w]): scatter(g,42,(1.1,1.8),[0,0,0,1] if i>=len(woods)-len(SP.WOOD) else [0,1,1,3])
for p in AP.TREES: tr(p,random.uniform(.9,1.3),random.choice([0,0,0,3]))
# ── 달리는 차 길
def chain(name,hw):
    ls=[l for k,l,w in R if k.get('name')==name and k['highway']==hw]; m=linemerge(ls); m=list(m.geoms) if hasattr(m,'geoms') else [m]; return [l for l in m if l.length>120]
lanes=[]
for name,hw,w in(('수인로','primary',12.6*K),('서해안로','secondary',9.2*K)):
    ow=[l for k,l,_ in R if k.get('name')==name and k['highway']==hw and k.get('oneway')=='yes']
    # 방향을 지키며 잇기
    segs=[list(l.coords) for l in ow]; ch=[]
    while segs:
        c=segs.pop(0); go=1
        while go:
            go=0
            for i,s in enumerate(segs):
                if math.dist(c[-1],s[0])<1: c=c+s[1:]; segs.pop(i); go=1; break
                if math.dist(s[-1],c[0])<1: c=s+c[1:]; segs.pop(i); go=1; break
        ch.append(c)
    for c in ch:
        l=LineString(c)
        if l.length<250: continue
        s0=[s for s in range(0,int(l.length),10) if VIEW.buffer(120).contains(l.interpolate(s))]
        if len(s0)<20: continue
        for o in((-w/3,0,w/3) if hw=='primary' else (-w/4,w/4)):
            pts=[]
            for s in range(s0[0],s0[-1],12): p,th=at(l,s); pts.append(r1(tf((p[0]-math.sin(th)*o,p[1]+math.cos(th)*o))))
            lanes.append(sum(pts,[]))
print('lanes',[len(l)//2 for l in lanes])
ring=lambda g,s=.5:sum([r1(tf(p)) for p in list(g.simplify(s).exterior.coords)[:-1]],[])
urban=unary_union([b[0].buffer(9) for b in B if not b[0].intersects(zone) and not b[0].intersects(wzone)]+[custom]).difference(field).union(allroad.buffer(2)).buffer(-1).intersection(VIEW.buffer(40)).simplify(2)
polys=lambda g:[g] if g.geom_type=='Polygon' else [a for a in g.geoms if a.geom_type=='Polygon']
pois=[]
for k,p in d['pts']:
    P=Point(p)
    if k.get('railway')=='subway_entrance': pois.append(['exit',k['ref']]+r1(tf(p)))
    if k.get('highway')=='bus_stop' and WALK.buffer(10).contains(P):
        kk,l,w=min([(kk,l,w) for kk,l,w in R if kk['highway'] not in('service','pedestrian')],key=lambda a:a[1].distance(P)); s=l.project(P); q,th=at(l,s); sgn=1 if (-(math.sin(th))*(p[0]-q[0])+math.cos(th)*(p[1]-q[1]))>0 else -1; o=sgn*(w/2+2.1); e=(q[0]-math.sin(th)*o,q[1]+math.cos(th)*o); a=tf(e); b=tf(q)
        if not nobP.contains(Point(e)) and not roadP.contains(Point(e)): pois.append(['bus',k.get('name','')]+r1(a)+[round(math.degrees(math.atan2(b[0]-a[0],b[1]-a[1])))])
    if k.get('amenity') in('townhall','police','library'): pois.append([k['amenity'],k.get('name','')]+r1(tf(p)))
NAMES=[[k['name']]+sum([r1(tf(q)) for q in l.simplify(1.5).coords],[]) for k,l in roads if k.get('name') and l.intersects(WALK) and k['highway'] not in('footway','steps','path')]
fly=[[*sum([r1(tf(q)) for q in p],[])] for k,p in d['roads'] if k.get('name')=='신천고가차도']
foot=[sum([r1(tf(q)) for q in p],[]) for k,p in d['roads'] if k.get('highway')=='footway' and k.get('bridge')]
arc=[sum([r1(tf(q)) for q in l.coords],[]) for k,l,w in R if k['highway']=='pedestrian' and market.buffer(12).contains(l.interpolate(.5,True)) and l.length>20 and l.coords[0]!=l.coords[-1]]+[sum([r1(tf(q)) for q in l.intersection(market).coords],[]) for k,l,w in R if (k.get('name') or '').startswith('삼미시장') and k['highway']=='residential' and l.intersection(market).geom_type=='LineString' and l.intersection(market).length>30][:0]
out=dict(b=outB,s=surfs,mk=MK,dim=DIM,names=NAMES,t=sum(T,[]),lamp=sum(LAMP,[]),pole=POLE,car=sum(CAR,[]),lanes=lanes,walk=ring(WALK,.1),water=ring(water,.6),bridge=[ring(b) for b in bridges],
 barn=[[c]+sum([r1(tf(p)) for p in list(g.exterior.coords)[:-1]],[]) for c,g in BARNS],
 gh=[sum([r1(tf(p)) for p in h],[]) for h in HOUSES],
 plot=[['#9a9468','',sum([r1(tf(p)) for p in list(zone.difference(SITE).exterior.coords)[:-1]],[])]]+[['#8f8f62','',sum([r1(tf(p)) for p in list(g.exterior.coords)[:-1]],[])] for g in polys(wzone.simplify(1))]+[[a,b,sum([r1(tf(p)) for p in h],[])] for a,b,h in F.PLOT+WE.PLOT+[('#8f8f62','',list(field.exterior.coords)[:-1])]+FR.PLOT+SP.BASE+FA.PLOT+[('#7f8f52','',FA.SHRUB)]]+[['#c9ab78','',sum([r1(tf(p)) for p in h],[])] for h in AP.SAND],
 park=[[n or '',ring(g)] for n,g in park],green=[ring(g) for g in green+[a for w in woods for a in polys(w)]],farm=[ring(g) for g in farm],school=[[n,ring(g)] for n,g in school if n!='도원초등학교'],pitch=[ring(g) for g in pitch],lot=[ring(g) for g in parking]+[ring(g) for g in polys(yard)+polys(under)]+[ring(Polygon(p).buffer(0).difference(road),.2) for p in AP.LOT+WE.LOT if Polygon(p).buffer(0).difference(road).geom_type=='Polygon'],
 sport={k:([[round(c*100) for q in p for c in tf(q)] for p in v] if isinstance(v[0],list) else [round(c*100) for q in v for c in tf(q)]) for k,v in {**SP.DATA,**GA.DATA,**CV.DATA}.items()},spot=[[n,[round(c*10) for q in p for c in tf(q)]] for n,p in SP.PLACE+GA.PLACE+CV.PLACE],
 fash=dict(asph=[ring(Polygon(p).buffer(0),.05) for p in FA.ASPH[:-len(GA.ASPH+SP.ASPH)]+SP.ASPH]+[ring(largest(Polygon(p).buffer(0).difference(unary_union([bigline,road]))),.05) for p in GA.ASPH],pave=[ring(Polygon(p).buffer(0),.05) for p in FA.PAVE]+[ring(LineString(p).buffer(1.4,cap_style=2),.1) for p in SP.TRAIL]+[ring(largest(Polygon(p).buffer(0).difference(unary_union([bigline,road]))),.05) for p in GA.FRONTAGE],line=[sum([[round(v*100) for v in tf(q)] for q in l],[]) for l in FA.LINE],wall=[[t,h]+sum([r1(tf(q)) for q in l],[]) for t,h,l in FA.WALL]),
 front=[[i,*o['front']]+[r1(tf(q)) for q in list(g.exterior.coords)[:-1]] for i,(g,t,fl,o) in enumerate(B) if 'front' in o],
 roof=[[i,o['rc'],o['n']]+([1] if 'flat' in o else []) for i,(g,t,fl,o) in enumerate(B) if 'rc' in o],urban=[ring(g,2) for g in polys(urban)],poi=pois,fly=fly,foot=foot,arc=arc)
js=json.dumps(out,ensure_ascii=False,separators=(',',':'))
open('../../public/js/townmap.js','w').write('/* 신천동 일대 지도 자료. © OpenStreetMap 기여자 (ODbL) https://www.openstreetmap.org/copyright\n   OSM에 없는 건물은 구역에 맞춰 어림으로 채웠다. 만드는 법: tools/town에서 python3 gen.py. */\nconst TOWNMAP='+js+';\n')
print(len(js),{k:len(json.dumps(v)) for k,v in out.items()}); print(pois); print('trees',len(T),'cars',len(CAR),'lamps',len(LAMP),'poles',sum(len(p)//2 for p in POLE),'arc',len(arc))
