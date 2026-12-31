# Jalankan di folder berisi 4 PDF denah:  pip install pymupdf trimesh shapely numpy pillow mapbox_earcut
#                                        python denah_ke_glb.py
import pymupdf,glob,re,json,numpy as np,trimesh
from shapely.geometry import LineString,Polygon,MultiPolygon,box
from shapely.ops import unary_union
from PIL import Image,ImageDraw
S=350*25.4/72/1000; X0,Y0=145.3,591.7; O='model/'
import os; os.makedirs(O,exist_ok=True)
def m(p): return ((p[0]-X0)*S,(Y0-p[1])*S)          # x ke timur, y ke utara (meter)
def polys(g): return [p for p in getattr(g,'geoms',[g]) if isinstance(p,Polygon) and not p.is_empty]
def pts(it):
    if it[0]=='l': return [[it[1],it[2]]]
    if it[0]=='re': r=it[1]; c=[r.tl,r.tr,r.br,r.bl,r.tl]; return [c[i:i+2] for i in range(4)]
    if it[0]=='qu': q=it[1]; c=[q.ul,q.ur,q.lr,q.ll,q.ul]; return [c[i:i+2] for i in range(4)]
    return []
allhot={}
for k,name,elev,h in ((1,'lantai_1',0.0,3.0),(2,'lantai_2',4.2,3.0),(3,'lantai_3',8.4,3.0),(4,'atap_dak',13.6,1.0)):
    pg=pymupdf.open(glob.glob(f'*SD-WK-RS-ARA-02-0{k}*.pdf')[0])[0]
    Z=4; pix=pg.get_pixmap(matrix=pymupdf.Matrix(Z,Z),colorspace=pymupdf.csGRAY)
    img=np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width)
    def visible(a,b):
        hit=0
        for t in (.2,.5,.8):
            x=int((a.x+(b.x-a.x)*t)*Z); y=int((a.y+(b.y-a.y)*t)*Z)
            if 2<=x<pix.width-3 and 2<=y<pix.height-3 and img[y-2:y+3,x-2:x+3].min()<235: hit+=1
        return hit>=2
    wall=[];col=[]
    for d in pg.get_drawings():
        l=(d.get('layer') or '').upper()
        if 'KOLOM' in l and re.search(r'G-PATT|S-COLS|A-WALL',l): dst=col
        elif re.search(r'(A-WALL(-LINE|-PRTI|-PART)?|A-FIN WALL|DINDING SENDWICH)$',l): dst=wall
        else: continue
        # buang gambar lantai lain yang ikut sebagai xref
        other=re.search(r'DENAH LANTAI (\d)\$',l)
        if dst is wall and other and int(other[1])!=k: continue
        for it in d['items']:
            for a,b in pts(it):
                if a.x<1000 and b.x<1000 and visible(a,b) and abs(a-b)>0.05: dst.append(LineString([m(a),m(b)]))
    W=unary_union([s.buffer(0.08,cap_style=3,join_style=2) for s in wall])
    W=unary_union([Polygon(p.exterior,[r for r in p.interiors if Polygon(r).area>0.3]) for p in polys(W)]).simplify(0.01)
    C=unary_union([s.buffer(0.08,cap_style=3,join_style=2) for s in col])
    C=unary_union([Polygon(p.exterior) for p in polys(C)])
    big=unary_union([g for g in polys(W.buffer(3)) if g.area>150])
    W=unary_union([p for p in polys(W) if p.intersects(big)])
    near=W.buffer(1.0)
    C=unary_union([p for p in polys(C) if p.intersects(near)])
    slab=unary_union([p.buffer(2.5,join_style=2) for p in polys(W)]).buffer(-2.5,join_style=2)
    slab=unary_union([Polygon(p.exterior) for p in polys(slab) if p.area>5])
    if k==4:
        import shapely
        slab=shapely.concave_hull(shapely.MultiPoint([q for p in polys(W) for q in p.exterior.coords]),ratio=0.08)
    sc=trimesh.Scene()
    for nm,g,z,ht,rgb in (('lantai',slab,-0.15,0.15,(205,208,212)),('dinding',W,0,h,(232,230,224)),('kolom',C,0,h,(120,130,145))):
        ms=[]
        for p in polys(g):
            if p.area<0.01: continue
            e=trimesh.creation.extrude_polygon(p,ht); e.apply_translation((0,0,z+elev)); ms.append(e)
        if not ms: continue
        mesh=trimesh.util.concatenate(ms)
        mesh.apply_transform(np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1]]))  # glTF: Y ke atas
        mesh.visual=trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(baseColorFactor=rgb+(255,),metallicFactor=0,roughnessFactor=0.9,name=nm))
        sc.add_geometry(mesh,node_name=f'{name}_{nm}',geom_name=f'{name}_{nm}')
    sc.export(O+name+'.glb')
    # label ruangan untuk hotspot
    hot=[]; area=slab.buffer(0.5)
    from shapely.geometry import Point
    for b in pg.get_text('blocks'):
        x0,y0,x1,y1,t=b[:5]
        t=' '.join(t.split()); c=m(((x0+x1)/2,(y0+y1)/2))
        t=re.sub(r'\s*[+±-]\d+[.,]\d+','',t).strip()
        if x1<1000 and len(t)>1 and re.search('[A-Za-z]{2}',t) and not re.match(r'^(RD|ARA|PARSIAL|Ladder|GUT)',t) and area.contains(Point(c)):
            hot.append({'nama':t,'x':round(c[0],2),'y':elev,'z':round(-c[1],2)})
    # gabungkan label dua baris
    out=[]
    for a in sorted(hot,key=lambda v:v['z']):
        for o in out:
            if abs(o['x']-a['x'])<1.2 and 0<=a['z']-o['_z']<0.65: o['nama']+=' '+a['nama']; o['_z']=a['z']; break
        else: out.append(dict(a,_z=a['z']))
    for o in out: del o['_z']
    hot=out
    allhot[name]=hot
    # pratinjau tampak atas
    im=Image.new('RGB',(1600,1100),'white'); dr=ImageDraw.Draw(im); t=lambda q:(150+q[0]*13,900-q[1]*13)
    for g,f in ((slab,(225,228,232)),(W,(40,40,40)),(C,(200,30,30))):
        for p in polys(g):
            dr.polygon([t(q) for q in p.exterior.coords],fill=f)
            for r in p.interiors: dr.polygon([t(q) for q in r.coords],fill=(225,228,232) if g is W else f)
    im.save(O+f'pratinjau_{k}.png')
    print(name,len(wall),len(col),len(hot),[round(v,1) for v in W.bounds])
json.dump(allhot,open(O+'hotspot.json','w'),ensure_ascii=False,indent=1)
