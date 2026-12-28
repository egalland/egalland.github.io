"""Contours originaux de l’enseigne de Green Room. Python 3 + Shapely 2."""
import json, math, sys
from pathlib import Path
from shapely.geometry import Polygon
from shapely.ops import unary_union

# Dessin en hautes capitales, de gauche à droite et de haut en bas.
# Les angles ouverts accueillent le chanfrein et les contreformes du R et du O.
letters = {
    'G': [
        [(109,39),(72,39),(72,33),(40,33),(37,36),(37,85),(40,88),(73,88),
         (73,75),(56,75),(56,52),(109,52),(109,100),(88,120),(20,120),(0,100),
         (0,23),(24,0),(92,0),(109,18)]
    ],
    'R': [
        [(0,120),(0,0),(88,0),(109,22),(109,61),(89,78),(116,120),(72,120),
         (52,84),(38,84),(38,120)],
        [(38,30),(38,55),(69,55),(73,51),(73,34),(69,30)]
    ],
    'E': [
        [(0,120),(0,0),(98,0),(92,31),(38,31),(38,46),(90,46),(90,73),(38,73),
         (38,89),(98,89),(98,120)]
    ],
    'N': [
        [(0,120),(0,0),(36,0),(78,59),(78,0),(114,0),(114,120),(77,120),
         (36,62),(36,120)]
    ],
    'O': [
        [(0,26),(26,0),(88,0),(114,26),(114,94),(88,120),(26,120),(0,94)],
        [(39,40),(39,80),(46,87),(68,87),(75,80),(75,40),(68,33),(46,33)]
    ],
    'M': [
        [(0,120),(0,0),(43,0),(68,46),(94,0),(137,0),(137,120),(99,120),
         (99,59),(76,100),(59,100),(37,59),(37,120)]
    ],
}

def curve(points, radius):
    out=[]
    for i,point in enumerate(points):
        def approach(neighbor):
            length=math.dist(point,neighbor)
            k=min(.5,radius/length)
            return tuple(a+k*(b-a) for a,b in zip(point,neighbor))
        prev=approach(points[i-1])
        nex=approach(points[(i+1)%len(points)])
        for k in range(7):
            t=k/6
            out.append(tuple((1-t)**2*a+2*t*(1-t)*b+t*t*c for a,b,c in zip(prev,point,nex)))
    return out

shapes=[]
def words(text,scaleX,scaleY,top,center,gap):
    widths=[max(x for x,y in letters[ch][0]) for ch in text]
    cur=center-(sum(widths)*scaleX+(len(text)-1)*gap)/2
    for ch,w in zip(text,widths):
        def layout(x,y):
            z=top-y*scaleY
            p=cur+x*scaleX+.142*z
            return (p,z+.063*p+7*(1-(p/294)**2))
        def loop(idx,pts):
            return [layout(x,y) for x,y in curve(pts,6 if idx else (21 if ch=='O' else 8))]
        shell,*holes=[loop(i,pts) for i,pts in enumerate(letters[ch])]
        glyph=Polygon(shell,holes)
        assert glyph.is_valid
        shapes.append(glyph)
        cur+=w*scaleX+gap

words('GREEN',1,1,132,-7,8)
words('ROOM',1.09,1.10,1,3,9)
def outline(poly):
    p=poly.simplify(.23,preserve_topology=True)
    return [[(round(x,3),round(z,3)) for x,z in list(l.coords)[:-1]] for l in [p.exterior,*p.interiors]]

# Un même dos de métal relie les lettres. Aucun rectangle autour du mot.
back=unary_union([Polygon(p.exterior).buffer(31) for p in shapes]).buffer(-18)
assert back.geom_type=='Polygon'
model={'back':[outline(back.buffer(d)) for d in (4,1,-1.5,-4.5)],
       'glyphs':[[outline(shape.buffer(d)) for d in (2,0,-1.55,-4)] for shape in shapes]}
dest=Path(sys.argv[1])
dest.parent.mkdir(exist_ok=True,parents=True)
dest.write_text(json.dumps(model,separators=(',',':')),encoding='utf-8')
