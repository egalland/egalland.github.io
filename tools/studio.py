"""Green Room • figurines et pupitres. Blender 4.5 en mode arrière-plan.
blender -b --factory-startup --python tools/studio.py -- --output public/cast
"""
import bpy, bmesh
import sys, math, argparse
from math import sin, cos, pi, sqrt, radians
from mathutils import Vector
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=Path('public/cast'))
parser.add_argument('--size', type=int, default=960)
parser.add_argument('--samples', type=int, default=32)
parser.add_argument('--reactions',type=str,default='',help='Réactions du direct, all ou une liste de noms')
parser.add_argument('--watch',type=str,default='',help='Réactions entre candidats, all ou e,se,s,sw,w,nw,n,ne')
parser.add_argument('--motion', action='store_true', help='Rendre les boucles en séquences PNG')
parser.add_argument('--buzzer', action='store_true', help='Rendre uniquement les bras du jeu pour tools/buzzer.mjs')
parser.add_argument('--poses', type=str, default='', help='Images à vérifier, par exemple 1,16,32')
parser.add_argument('--blend', type=Path, help='Dossier des scènes animées éditables')
parser.add_argument('--save-only', action='store_true', help='Créer les scènes sans lancer de rendu')
parser.add_argument('--only', type=str, default='')
parser.add_argument('--png', action='store_true')
parser.add_argument('--cpu', action='store_true')
parser.add_argument('--angle', type=float, default=0)
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine='CYCLES'
if not args.cpu:
    addon=bpy.context.preferences.addons['cycles'].preferences
    for kind in ['OPTIX','CUDA','METAL','HIP']:
        try:
            addon.compute_device_type=kind
            addon.refresh_devices()
            if any(d.type==kind for d in addon.devices):
                for d in addon.devices: d.use=(d.type==kind)
                sc.cycles.device='GPU'
                if kind=='OPTIX':sc.cycles.denoiser='OPTIX'
                break
        except (TypeError,RuntimeError):
            continue
sc.render.use_persistent_data=True
sc.render.image_settings.compression=8
sc.cycles.samples=args.samples
sc.render.fps=20
sc.frame_start=1
sc.frame_end=64
sc.render.use_file_extension=True
sc.cycles.use_denoising=True
sc.cycles.max_bounces=5
sc.cycles.diffuse_bounces=2
sc.cycles.glossy_bounces=3
sc.cycles.transparent_max_bounces=4
sc.render.film_transparent=True
sc.render.image_settings.file_format='PNG' if args.png else 'WEBP'
sc.render.image_settings.quality=93
sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_percentage=100
sc.render.resolution_x=args.size
sc.view_settings.view_transform='Khronos PBR Neutral'
sc.view_settings.exposure=-.28
sc.render.image_settings.color_depth='8'
sc.render.threads_mode='FIXED'
sc.render.threads=6
sc.world=bpy.data.worlds.new('Studio')
sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.46,.43,.70,1)
sc.world.node_tree.nodes['Background'].inputs[1].default_value=.40
cam=bpy.data.objects.new('Caméra',bpy.data.cameras.new('Portrait'))
sc.collection.objects.link(cam)
cam.data.type='ORTHO'
cam.data.ortho_scale=6.4
sc.camera=cam

def lighting(name,pos,energy,size,tint):
    obj=bpy.data.objects.new(name,bpy.data.lights.new(name,'AREA'))
    sc.collection.objects.link(obj)
    obj.location=pos
    obj.data.energy=energy
    obj.data.shape='DISK'
    obj.data.size=size
    obj.data.color=tint
    return obj

spots=[
    (lighting('Boîte à lumière',(-4.3,-5.7,8),806,4.6,(1,.905,.78)),(-4.3,-5.7,6)),
    (lighting('Réflecteur',(4,-4,4),305,4.2,(.73,.85,1)),(4.5,-4,1.8)),
    (lighting('Liseré rose',(3.6,2.4,6),1150,2.4,(1,.34,.64)),(3.6,2.4,3.8)),
    (lighting('Liseré glacier',(-4,1.4,4),888,2.35,(.32,.81,1)),(-4.2,1.6,2)),
    (lighting('Rampe',(0,-4,1),101,3.8,(1,.70,.65)),(0,-4.5,-2.5))]

def frame(z=3.12,h=6.4):
    sc.render.resolution_y=round(args.size*h/6.4)
    center=Vector((0,0,z))
    cam.location=center+Vector((0,-20,1.94))
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
    for spot,pos in spots:
        spot.location=center+Vector(pos)
        spot.rotation_euler=(center-spot.location).to_track_quat('-Z','Y').to_euler()

def srgb(code):
    v=[int(code[j:j+2],16)/255 for j in (0,2,4)]
    return [((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in v]+[1]

mats={}
def material(code,rough=.37,metal=0,coat=.11,glow=0):
    key=(code,rough,metal,coat,glow)
    if key not in mats:
        m=bpy.data.materials.new(str(code))
        m.use_fake_user=True
        m.use_nodes=True
        sh=m.node_tree.nodes['Principled BSDF']
        col=srgb(code)
        sh.inputs['Base Color'].default_value=col
        sh.inputs['Roughness'].default_value=rough
        sh.inputs['Metallic'].default_value=metal
        sh.inputs['Coat Weight'].default_value=coat
        sh.inputs['Coat Roughness'].default_value=.22
        sh.inputs['Emission Color'].default_value=col
        sh.inputs['Emission Strength'].default_value=glow
        m.diffuse_color=col
        mats[key]=m
    return mats[key]

def velvet(code):
    # Suédine des vestes. Les revers et le passepoil prennent la lumière autrement.
    m=material(code,.67,0,.014)
    shader=m.node_tree.nodes['Principled BSDF']
    shader.inputs['Sheen Weight'].default_value=.21
    shader.inputs['Sheen Tint'].default_value=srgb(code)
    return m

def satin(code):
    return material(code,.43,.05,.18)

def apply(o,col,parent=None,p=(0,0,0),r=(0,0,0)):
    if col is not None: o.data.materials.append(material(col) if isinstance(col,str) else col)
    o.parent=parent
    o.location=p
    o.rotation_euler=tuple(radians(a) for a in r)
    return o

def group(parent=None,p=(0,0,0),r=(0,0,0),name='Assemblage'):
    o=bpy.data.objects.new(name,None);sc.collection.objects.link(o)
    o.empty_display_type='PLAIN_AXES'
    o.empty_display_size=.18
    return apply(o,None,parent,p,r)

def surface(points,faces,col,parent,p=(0,0,0),r=(0,0,0)):
    me=bpy.data.meshes.new('Forme')
    me.from_pydata(points,[],faces);me.update()
    o=bpy.data.objects.new('Volume',me);sc.collection.objects.link(o)
    for poly in me.polygons:poly.use_smooth=True
    return apply(o,col,parent,p,r)

def round_edges(o,w):
    if w:
        mod=o.modifiers.new('Bords arrondis','BEVEL')
        mod.width=w;mod.segments=14 if w>.34 else 5;mod.harden_normals=True
        n=o.modifiers.new('Reflets','WEIGHTED_NORMAL');n.keep_sharp=True
    return o

def sphere_object(detail):
    # Un seul gabarit par résolution. Les maillages restent éditables séparément.
    if detail not in spheres:
        mesh=bpy.data.meshes.new('Sphère')
        bm=bmesh.new()
        bmesh.ops.create_uvsphere(bm,u_segments=detail,v_segments=detail*2//3,radius=1)
        bm.to_mesh(mesh)
        bm.free()
        for f in mesh.polygons:f.use_smooth=True
        spheres[detail]=mesh
    obj=bpy.data.objects.new('Volume',spheres[detail].copy())
    sc.collection.objects.link(obj)
    return obj

spheres={}
def ball(parent,p,s,c,r=(0,0,0)):
    size=(s,s,s) if isinstance(s,(float,int)) else s
    o=sphere_object(48 if max(size)>.19 else 24)
    o.scale=size
    return apply(o,c,parent,p,r)

def box(parent,p,s,c,b=.06,r=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=bpy.context.object
    for v in o.data.vertices:
        v.co.x*=s[0];v.co.y*=s[1];v.co.z*=s[2]
    return round_edges(apply(o,c,parent,p,r),b)

def cyl(parent,p,radius,h,c,b=.035,r=(0,0,0),top=None):
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=radius, radius2=top if top is not None else radius, depth=h)
    o=bpy.context.object
    for f in o.data.polygons: f.use_smooth=True
    return round_edges(apply(o,c,parent,p,r),b)

def ring(parent,p,radius,width,col,r=(0,0,0),s=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius,minor_radius=width,major_segments=64,minor_segments=16)
    o=bpy.context.object;o.scale=s
    for f in o.data.polygons:f.use_smooth=True
    return apply(o,col,parent,p,r)

def tube(parent,ps,w,c,tips=False):
    data=bpy.data.curves.new('Courbe','CURVE');data.dimensions='3D';data.resolution_u=12
    data.bevel_depth=w;data.bevel_resolution=5;data.use_fill_caps=True
    line=data.splines.new('BEZIER');line.bezier_points.add(len(ps)-1)
    for q,coords in zip(line.bezier_points,ps):
        q.co=coords[:3];q.radius=coords[3] if len(coords)>3 else 1
        q.handle_left_type='AUTO';q.handle_right_type='AUTO'
    obj=bpy.data.objects.new('Courbe',data);sc.collection.objects.link(obj)
    if tips:
        for i in [0,-1]:ball(parent,ps[i][:3],w*(ps[i][3] if len(ps[i])>3 else 1),c)
    return apply(obj,c,parent)

def star(parent,p,size,c,r=(0,0,0),n=5):
    verts=[]
    for i in range(2*n):
        a=i*pi/n
        rr=size*(.54 if i%2 else 1)
        verts.append((sin(a)*rr,0,cos(a)*rr))
    o=surface(verts,[tuple(range(2*n))],c,parent,p,r)
    o.modifiers.new('Épaisseur','SOLIDIFY').thickness=size*.22
    return round_edges(o,size*.075)

def lathe(parent,p,profile,c,r=(0,0,0),ratio=1):
    verts=[];faces=[];N=72
    for rad,z in profile:
        for j in range(N):
            t=2*pi*j/N
            verts.append((rad*cos(t),rad*sin(t)*ratio,z))
    for k in range(len(profile)-1):
        for j in range(N):
            a=k*N+j;b=k*N+(j+1)%N
            faces.append((a,b,b+N,a+N))
    faces.extend([tuple(reversed(range(N))),tuple(range(len(verts)-N,len(verts)))])
    o=surface(verts,faces,c,parent,p,r)
    o.modifiers.new('Lissage','SUBSURF').levels=2
    return o

ink=material('211639',.32,0,.03)
gold=material('ffbd3c',.235,.57,.32)
shine=material('fffdf4',.16,0,.24,.92)
porcelain=material('fff5de',.32)
navy='30254c'
rose='ff678e'
red='ff4355'
cream='fff4d2'

# Tours, regards et clignements sont calculés dans des repères locaux distincts.
def pivot(parent,point,name):
    joint=group(parent,point,name=name)
    local=group(joint,tuple(-v for v in point))
    return joint,local

def iris_color(code):
    # Émail bicolore, foncé sous la paupière et translucide en bas.
    m=material(code,.22,.19,.33)
    nt=m.node_tree
    if 'Rayon' not in nt.nodes:
        pos=nt.nodes.new('ShaderNodeTexCoord');pos.location=(-900,250)
        split=nt.nodes.new('ShaderNodeSeparateXYZ');split.location=(-695,250)
        ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.name='Rayon';ramp.location=(-490,250)
        rgb=srgb(code)[:3]
        ramp.color_ramp.elements[0].color=tuple(min(1,v*2.7+.072) for v in rgb)+(1,)
        ramp.color_ramp.elements[1].color=tuple(v*.12 for v in rgb)+(1,)
        ramp.color_ramp.elements.new(.42).color=tuple(v*1.04 for v in rgb)+(1,)
        nt.links.new(pos.outputs['Generated'],split.inputs[0])
        nt.links.new(split.outputs['Z'],ramp.inputs[0])
        nt.links.new(ramp.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
    return m

def droplet(parent,p,size):
    # Goutte en verre bombé. La pointe et le reflet suivent la trajectoire.
    tear=group(parent,p,name='Larme' if reaction=='sad' else 'Surprise')
    water=material('43cdff',.19,.114,.48,.18)
    lathe(tear,(0,0,0),[(.012,-.74),(.43,-.69),(.78,-.34),(.72,.18),(.39,.768),(.02,1.58)],water,ratio=.64)
    ball(tear,(-.23,-.431,.067),(.149,.067,.228),shine,(0,18,0))
    joints['drops'].append((tear,p,size))

def eye(parent,x,y,z,size,color='19b0b4',look=0,brows=False,lash=False):
    axis=group(parent,(x,y,z),(-4,0,look),'Œil')
    axis.scale=(size,)*3
    sign=1 if x>=0 else -1
    g=group(axis,name='Ouverture')
    # Contour supérieur biseauté et cils plus effilés.
    ball(g,(0,.012,.028),(.981,.662,1.058),ink)
    ball(g,(0,-.044,0),(.971,.718,1.045),porcelain)
    if lash:
        for a in ([48,70,95] if x else [43,67,92,117,138]):
            dx,dz=cos(radians(a))*sign,sin(radians(a))
            tube(g,[(dx*.74,-.34,dz*.81),(dx*1.02,-.35,dz*1.102),
                    (dx*1.33+sign*.042,-.30,dz*1.261,.31)],.077,ink,True)
    socket=group(g,(0,-.078,0),name='Regard')
    iris=group(socket,(.008,-.525,-.033),(-1,0,1.2-sign*1.6))
    if reaction=='watch':
        joints['pupils'].append(iris)
        # La goutte jaillit au coin de l'œil, dans le sens du rire.
        droplet(axis,(.734*sign,-.742,-.046),.355)
    ball(iris,(0,0,0),(.72,.299,.817),ink)
    ball(iris,(0,-.047,0),(.659,.281,.75),iris_color(color))
    if reaction=='wow':
        spark=group(iris,(0,-.343,0),name='Étoile dans les yeux')
        star(spark,(0,0,0),.7,material('ffb00c',.19,.38,.14,.38))
        star(spark,(0,-.14,0),.513,material('fff390',.18,.2,.4,.72))
        ball(spark,(-.322,-.166,.434),.105,shine)
        joints['golden'].append(spark)
    if reaction=='wrong':
        iris.scale=(.59,.78,.62)
    if reaction in ('sad','think'):
        a=1 if reaction=='sad' else .5*sign
        tube(axis,[(-.665*sign,-.617,.965+.13*a,.74),(.01,-.645,1.066),(.643*sign,-.439,1.039-.318*a,.42)],.102,ink,True)
    if reaction=='sad' and (x>0 or not x):
        droplet(axis,(.47,-.684,-.831),.389)
    ball(iris,(0,-.126,.049),(.511,.25,.578),material('100d28',.16,.06,.36))
    # Reflets des boîtes à lumière et éclat coloré dans l’iris.
    ball(iris,(-.233,-.346,.353),(.178,.057,.195),shine,(-14,0,-12))
    ball(iris,(.279,-.347,-.119),(.073,.035,.075),shine)
    ball(iris,(-.355,-.255,-.397),(.097,.024,.044),material('fff3c6',.21,.12,.17,.22),(0,39,0))
    lid=group(axis,(0,-.65,.025),name='Paupière')
    if reaction=='watch' and abs(x)<1.9:
        # À trois quarts le coin extérieur doit rester sur la peau, même
        # lorsque le blanc de l'œil disparaît au moment de rire.
        height=1.575*sqrt(max(.025,1-(x/headwidth)**2-((z-3.52)/headheight)**2))
        lid.location.y=-max(.272,(height+y+.025)/size)
        lid.rotation_euler.z=math.atan(1.575**2*x/(height*headwidth**2))-radians(look)
    arc=[(v,-.089*(1-v*v),.227-.367*v*v,.94-.36*v*v)
         for v in [-.84,-.63,-.42,-.21,0,.21,.42,.63,.84]]
    tube(lid,arc,.103,ink,True)
    joints['eyes'].append((g,socket,lid,x))
    if brows and reaction not in ('sad','think'):
        tube(axis,[(-.39*sign,-.05,1.13,.6),(0,-.08,1.31),(.46*sign,.1,1.26,.45)],.091,ink,True)

def expression(head,z,w,h,cyborg=False,cat=False):
    dark=material('441238',.47,0,.03) if not cyborg else material('50fff6',.22,.13,.38,.55)
    depth=-1.582 if cat else -1.575
    def forward(x,f):
        if cyborg:return -1.722
        return depth*sqrt(max(.025,1-(x/headwidth)**2-((f-3.52)/headheight)**2))-(.157 if cat else .049)
    # Trois mimiques modelées sur la surface du visage.
    f=z-.033 if not cat else 2.71
    if not cyborg and z<2.6:f-=.084
    width=max(.255,min(.506,w*.726))
    if reaction=='wrong':
        size=max(.147,min(.294,h*.44+.061))
        if cyborg:
            ring(head,(0,-1.729,f),size,.077,dark,(90,0,0))
        else:
            ball(head,(0,forward(0,f)-.047,f),(size,.133,size*1.14),dark,(29,0,0))
            ball(head,(0,forward(0,f)-.151,f-.52*size),(.61*size,.064,.26*size),rose,(22,0,0))
    else:
        def curve(x):
            if reaction=='sad':return f+.01-(.14+.16*width)*x*x
            return f-.062*sin(x*pi*1.45)+.03*x
        line=[(v*width,forward(v*width,curve(v)),curve(v),1-.07*v*v) for v in [j/12 for j in range(-12,13)]]
        tube(head,line,.069 if not cyborg else .081,dark,True)

def smile(head,z,w,h,kind=0):
    if reaction=='watch':
        response_mouth(head,z,w,h,kind)
        return
    lips(head,z,w,h,kind)

def lips(head,z,w,h,kind=0):
    if reaction in ('sad','wrong','think'):
        expression(head,z,w,h)
        return
    if reaction in ('win','yes','wow'):
        if kind==1:kind=0
        h=min(.712,h*1.09+.062)
        w*=1.067
    dark=material('451531',.58,0,.01)
    def line(x):return z+.129*x*x+.024*x
    def border(x):return line(x)-h*(1-x*x)**.72
    def y(x,f):return -1.575*sqrt(max(.025,1-(x*w/headwidth)**2-((f-3.52)/headheight)**2))
    if kind==1:
        ps=[(x*w,y(x,line(x))-.04,line(x),1) for x in [i/9 for i in range(-9,10)]]
        tube(head,ps,.052,dark,True)
        return
    def patch(x1,x2,upper,lower,c,offset):
        verts=[];faces=[]
        for i in range(45):
            x=x1+(x2-x1)*i/44
            for j in range(9):
                f=upper(x)+(lower(x)-upper(x))*j/8
                verts.append((x*w,y(x,f)-offset,f))
                k=i*9+j
                if i and j:faces.append((k-10,k-9,k,k-1))
        obj=surface(verts,faces,c,head)
        obj.modifiers.new('Volume','SOLIDIFY').thickness=.016
    # Bord arrondi pour que le sourire accroche la lumière à trois quarts.
    for edge in (line,border):
        tube(head,[(x*w,y(x,edge(x))-.021,edge(x)) for x in [i/16 for i in range(-16,17)]],.026,dark)
    patch(-1,1,line,border,dark,.026)
    patch(-.70,.70,lambda x:border(x)+h*.45*max(0,1-(x/.70)**2)**.78,border,material('ff5276',.44,0,0),.044)
    if kind==0:
        patch(-.81,.81,line,lambda x:line(x)-.295*h*max(0,1-(x/.81)**2)**.4,porcelain,.052)
    if kind==2:
        for sign in [-1,1]:
            x=sign*.38
            box(head,(x*w,y(x,line(x))-.043,line(x)-.064),(.19,.084,.162),porcelain,.042,(11,sign*-12,sign*9))
    for x in [-1,1]:
        ball(head,(x*w,y(x,line(x))-.023,line(x)),.047,dark)

def cap(head,hue,trim,band):
    c=group(head,(-.29,-.04,4.659),(0,-12,-13))
    hue=velvet(hue)
    lathe(c,(0,0,0),[(.15,-.09),(.99,-.08),(1.2,-.04),(1.21,.1),(1.16,.54),(.98,.85),(.53,1.11),(.16,1.16),(.01,1.16)],hue,ratio=.96)
    ring(c,(0,0,.01),1.16,.052,band,s=(1,.97,1))
    ball(c,(0,-.93,.038),(1.38,1.03,.115),band)
    ball(c,(0,-.94,.09),(1.36,1.01,.094),hue)
    cyl(c,(0,0,1.181),.15,.095,trim,.04)
    for s in [-1,1]:
        tube(c,[(0,0,1.18),(s*.38,-.565,.97),(s*.615,-.89,.61),(s*.697,-.93,.16)],.016,band)
    # Visière surpiquée.
    for j in range(23):
        a=(j-11)*.097
        x=1.227*sin(a);y=-.94-.915*cos(a)
        ball(c,(x,y,.128),(.038,.013,.012),'ffb268',(0,0,math.degrees(a)*.77))
    crest=group(c,(0,-1.037,.6),(-25,0,0))
    cyl(crest,(0,0,0),.384,.104,trim,.04,(90,0,0))
    ring(crest,(0,-.045,0),.361,.027,gold,(90,0,0))
    star(crest,(0,-.067,0),.287,band)
    for s in (-1,1):
        for j in range(2):
            ring(c,(s*(.864+.118*j),-.594+.15*j,.592),.045,.014,band,(68,0,s*(52+11*j)))

def antenna(head,s,skin,end,z=5.28,x=2.00):
    stem,anchor=pivot(head,(s*1.3,0,4.32),'Antenne')
    joints['springs'].append((stem,s))
    tube(anchor,[(s*.99,.03,4.10,1.4),(s*1.67,.02,4.56),(s*x,-.05,z,.76)],.115,skin)
    ball(anchor,(s*x,-.05,z),.232,material(end,.22,0,.45,.07))
    ring(anchor,(s*(x-.05),-.035,z-.211),.113,.029,gold,(0,s*21,0))
    return anchor

def ear(head,s,skin,pink):
    g=group(head,(s*1.97,-.03,3.32),(0,s*60,0))
    ball(g,(0,0,0),(.417,.306,.649),skin)
    ball(g,(0,-.238,.09),(.244,.081,.41),pink)
    tube(g,[(-.158,-.282,.174,.37),(-.066,-.326,.024),(.057,-.326,-.111,.58)],.041,skin,True)

def bow(parent,p,col):
    g=group(parent,p,(0,-6,0))
    for s in [-1,1]:
        wing=group(g,(s*.286,.04,0),(0,0,-s*14))
        wing.scale=(s,1,1)
        shape=[(-.237,-.115),(.134,-.287),(.306,-.288),(.354,-.19),(.366,.185),(.303,.278),(.14,.274),(-.237,.113)]
        part=surface([(x,y,z) for y in (-.141,.135) for x,z in shape],
                     [tuple(range(8)),tuple(range(15,7,-1))]+[(j,j+8,(j+1)%8+8,(j+1)%8) for j in range(8)],
                     satin(col),wing)
        round_edges(part,.078)
        for k in (-1,1):
            tube(wing,[(-.211,-.151,0),(-.03,-.155,k*.052),(.202,-.144,k*.08,.17)],.025,col)
    box(g,(0,-.094,0),(.329,.313,.39),satin(col),.117)
    ring(g,(0,-.092,0),.167,.017,gold,(0,90,0),s=(1.08,.93,1))

def lapel(root,s,trim):
    # Revers cranté, incliné le long du buste.
    outline=[(.15,.16),(.93,.978),(.807,1.087),(1.016,1.172),(.825,1.57),(.535,1.611)]
    pts=[(x*s,-1.084+.115*x*x,z) for x,z in outline]
    mesh=surface(pts,[tuple(range(len(pts))) if s>0 else tuple(reversed(range(len(pts))))],satin(trim),root)
    mesh.modifiers.new('Doublure','SOLIDIFY').thickness=.118
    round_edges(mesh,.037)
    tube(root,[(s*x,-1.089+.115*x*x,z) for x,z in [(.219,.249),(.526,.589),(.851,.947)]],.013,cream,True)

def shirt(root,cloth,trim,tie,style):
    ball(root,(0,.02,.558),(1.47,.96,1.63),velvet(cloth))
    ball(root,(0,-.809,.84),(.632,.197,1.114),velvet(cream))
    for s in (-1,1):
        ball(root,(s*.955,-.51,.714),(.562,.362,1.035),velvet(cloth),(0,-s*12,0))
        if style in (0,1):
            lapel(root,s,trim)
            box(root,(s*.336,-1.01,1.406),(.521,.154,.487),cream,.056,(0,s*38,0))
        if style==2:
            ball(root,(s*.60,-.877,.97),(.222,.119,.841),trim,(0,s*22,s*19))
    if style in (0,1):
        cyl(root,(.878,-1.007,1.078),.185,.063,gold,.021,(90,0,10))
        cyl(root,(.878,-1.043,1.078),.153,.033,cloth,.013,(90,0,10))
        star(root,(.878,-1.077,1.078),.134,gold,(0,13,16))
        tube(root,[(.88,-.895,.75),(1.059,-.9,.792),(1.25,-.84,.85)],.034,trim,True)
        for j in range(2):
            box(root,(1.007+.114*j,-.861,.887),(.164,.052,.131),tie,.02,(0,43,j*12))
    if style==0:
        bow(root,(0,-1.224,1.244),tie)
        for j in range(2):ball(root,(0,-1.014,.762-.242*j),.063,gold)
    if style==1:
        box(root,(0,-1.147,1.29),(.34,.21,.342),satin(tie),.065,(0,45,0))
        ball(root,(0,-1.098,.617),(.217,.138,.604),satin(tie))
        for j in range(2):
            tube(root,[(-.17,-1.184,.54+j*.131),(0,-1.242,.618+j*.131),(.17,-1.184,.71+j*.131)],.032 if j else .021,gold)
    if style==2:
        ball(root,(0,-.894,1.381),(1.05,.34,.335),satin(tie))
        ball(root,(.61,-1.03,.928),(.272,.168,.67),satin(tie),(0,-17,0))
        star(root,(-.92,-.94,.885),.194,gold,(0,6,-14))
    if style==3:
        box(root,(0,-.921,.69),(1.756,.32,1.146),velvet(trim),.153)
        ring(root,(0,-.1,1.57),.88,.18,cream)
        for s in [-1,1]:
            box(root,(s*.64,-.982,1.245),(.262,.195,1.193),trim,.066,(0,s*8,0))
            cyl(root,(s*.611,-1.102,1.126),.108,.061,gold,.018,(90,0,0))
            ring(root,(s*.611,-1.139,1.126),.066,.009,cloth,(90,0,0))
        tube(root,[(-.385,-1.101,.963),(0,-1.101,.937),(.385,-1.101,.963)],.019,cream,True)
        star(root,(0,-1.126,.641),.21,tie)

def fuse(hand,skin):
    """Un seul épiderme continu, y compris au creux du pouce et entre les doigts."""
    layer=bpy.context.view_layer
    layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    inv=hand.matrix_world.inverted()
    shapes=list(hand.children)
    mesh=bpy.data.meshes.new('Main sculptée')
    bm=bmesh.new()
    for form in shapes:
        proxy=form.evaluated_get(deps)
        tmp=proxy.to_mesh()
        tmp.transform(inv@proxy.matrix_world)
        bm.from_mesh(tmp)
        proxy.to_mesh_clear()
    bm.to_mesh(mesh)
    bm.free()
    bpy.data.batch_remove(shapes)
    obj=bpy.data.objects.new('Paume et phalanges',mesh)
    sc.collection.objects.link(obj)
    obj.parent=hand
    mesh.remesh_voxel_size=.019
    mesh.use_remesh_preserve_volume=True
    bpy.ops.object.select_all(action='DESELECT')
    layer.objects.active=obj
    obj.select_set(True)
    bpy.ops.object.voxel_remesh()
    obj.data.materials.append(material(skin,.422,0,.115))
    for p in obj.data.polygons:p.use_smooth=True
    smooth=obj.modifiers.new('Plis adoucis','SMOOTH')
    smooth.factor=.69
    smooth.iterations=7
    return obj

def tint(skin,tone,mix):
    return ''.join(f'{round(int(skin[j:j+2],16)*(1-mix)+int(tone[j:j+2],16)*mix):02x}' for j in (0,2,4))

def glove(g,skin,i,tie):
    # Main droite, l'avant de la paume est tourné vers la caméra.
    # Trois doigts, pouce opposable, commissures et coussinets en relief.
    tone=cast[i][2][1]
    pad=material(tint(skin,tone,.49),.42,0,.15)
    flesh=group(g,name='Main droite')
    ball(flesh,(0,.009,.038),(.444,.26,.434),skin)
    ball(flesh,(.025,.022,-.213),(.319,.246,.343),skin)
    tips=[]
    if i in (0,11,1,4):
        spread=[(-.255,.694,-.211),(.009,.896,.002),(.251,.75,.149)] if i in (0,11) else (
          [(-.127,.955,-.246),(.124,1.022,.259)] if i==1 else [(-.26,.842,-.196),(.197,1.016,.134)])
        for n,(x,h,a) in enumerate(spread):
            r=.141 if i in (0,11) else .16
            tip=(x+a,-.043,h)
            tube(flesh,[(x*.8,-.012,.077,1.22),(x+a*.35,-.054,h*.595,1.01),
                  (x+a*.777,-.045,h*.887,.86),(*tip,1.016)],r,skin,True)
            tips.append((tip,r))
        if i in (0,11):
            ball(flesh,(.203,-.121,-.053),(.21,.166,.276),skin,(0,29,0))
            tube(flesh,[(.219,-.064,-.127,1.187),(.373,-.157,.034),(.541,-.178,.246,.904)],.168,skin,True)
            tips.append(((.541,-.178,.246),.15))
        else:
            x=-.254 if i==1 else -.046
            tube(flesh,[(x,.031,.078),(x-.012,-.155,.296),(x+.025,-.292,.136,.91)],.155,skin,True)
            if i==1:
                tube(flesh,[(.207,-.064,-.188,1.24),(.321,-.254,.001),(.128,-.387,.131,.919)],.168,skin,True)
            else:
                tube(flesh,[(.19,-.105,-.161,1.14),(.376,-.159,.006),(.562,-.16,.071,.84)],.155,skin,True)
    else:
        # La phalange distale se rabat sur le manche du pinceau ou du crayon.
        hold=i not in (2,5)
        flip=1 if hold else -1
        for n in range(3):
            z=.294-n*.247
            x=.286-.025*n
            tube(flesh,[(-.191*flip,.045,z-.072,1.13),(-x*flip,-.167,z+.006),
                (-.142*flip,-.325,z+.038),(.077*flip,-.36,z+.015),
                ((.182-.025*n)*flip,-.298,z-.042,.89)],.138-.005*n,skin,True)
        if hold:
            tube(flesh,[(.23,0,-.158,1.31),(.35,-.19,.034),(.324,-.392,.228),(.166,-.548,.327,.87)],.167,skin,True)
        else:
            tube(flesh,[(-.136,-.06,-.035,1.18),(-.303,-.171,.332),
                 (-.269,-.171,.601,.841),(-.153,-.174,.827,.901)],.197,skin,True)
            tips.append(((-.153,-.174,.827),.174))
    fuse(flesh,skin)
    for (x,y,z),r in tips:
        ball(g,(x,y-.831*r,z),(.645*r,.237*r,.721*r),pad,(-12,0,0))
    if i in (0,11):
        ball(g,(-.05,-.228,.058),(.214,.046,.169),pad,(0,-11,0))
        for x in (-1,0,1):
            ball(g,(x*.198,-.185 if x else -.208,.284-.044*abs(x)),(.062,.04,.055),pad)
    if i in (3,6,7,9):
        ball(g,(.171,-.669,.332),(.095,.036,.082),pad,(3,-23,0))
    if i==11:
        for j in range(10):
            a=2*pi*j/10
            ball(g,(.301*cos(a),.258*sin(a),-.32),.112,gold if j%2 else tie)

def prop(hand,i,tie):
    # Les accessoires suivent le poignet et se déplacent réellement devant le corps.
    item=group(hand,(.15,-.063,.127),(0,-13 if i==6 else -9,0),'Accessoire')
    if i==6:
        cyl(item,(0,0,.326),.071,1.59,navy)
        for z in (-.39,.797,1.04):cyl(item,(0,0,z),.091,.102,gold,.018)
        orb=group(item,(0,0,1.237),name='Étoile')
        star(orb,(0,0,0),.414,gold)
        star(orb,(0,-.094,0),.262,tie)
        star(orb,(0,-.173,0),.144,shine,n=4)
        joints['wand']=orb
    elif i==7:
        cyl(item,(0,0,.227),.077,1.543,'924333',top=.116)
        cyl(item,(0,0,.92),.137,.342,gold)
        for z in (.775,.851):ring(item,(0,0,z),.138,.014,navy)
        lathe(item,(0,0,1.019),[(.11,0),(.195,.157),(.152,.377),(.08,.465),(.008,.585)],cream)
        lathe(item,(0,0,1.318),[(.181,0),(.153,.144),(.07,.24),(.01,.321)],tie)
        ball(item,(-.089,-.118,-.055+1.332),(.053,.056,.124),tie)
    elif i==9:
        cyl(item,(0,0,.45),.109,1.738,'ffb231',.016)
        cyl(item,(0,0,1.405),.108,.272,'ffe1a3',.01,top=.035)
        cyl(item,(0,0,1.594),.041,.149,ink,.009,top=.009)
        cyl(item,(0,0,-.355),.122,.166,gold)
        cyl(item,(0,0,-.471),.112,.161,rose)

def arms(root,skin,cloth,trim,tie,i):
    # Épaule, coude, poignet et manchette sont des articulations distinctes.
    suit=velvet(cloth)
    tube(root,[(1.01,.02,1.29),(1.52,-.13,1.08),(1.76,-.665,.73),(1.64,-.91,.083)],.415,suit,True)
    tube(root,[(-.98,.02,1.25),(-1.575,-.105,.857),(-1.97,-.35,.777)],.4,suit,True)
    elbow,lower=pivot(root,(-1.97,-.35,.777),'Coude')
    joints['elbow']=elbow
    tube(lower,[(-1.97,-.35,.777),(-2.191,-.524,1.119),(-2.263,-.671,1.447)],.386,suit,True)
    cuff=group(lower,(-2.271,-.684,1.5),(16,-11,0))
    cyl(cuff,(0,0,-.014),.414,.284,satin(trim),.073)
    cyl(cuff,(0,0,.137),.367,.149,cream,.041)
    ring(cuff,(0,0,-.097),.397,.026,gold)
    ball(cuff,(.086,-.388,.015),(.081,.031,.081),gold)
    tube(lower,[(-2.29,-.69,1.53),(-2.345,-.8,1.98)],.259,skin,True)
    wrist=group(lower,(-2.334,-.783,1.793),name='Poignet')
    joints['wrist']=wrist
    tilt=[-6,-7,-7,4,-2,-6,5,4,-5,3,-6,-5][i]
    g=group(wrist,(0,-.033,.283),(4,tilt,0),'Main')
    if i==8:
        ball(g,(0,0,.034),(.474,.322,.496),skin)
        for k in range(3):
            ball(g,(-.216+.186*k,-.295,.115-.063*k),.072-.009*k,'ffb54d')
        for s in [-1,1]:
            jaw=group(g,(s*.19,0,.303),name='Pince')
            joints['claw'].append((jaw,s))
            tube(jaw,[(0,0,-.084,1.03),(s*.116,0,.273,.95),(s*.057,-.02,.568,.591)],.223,skin)
            tube(jaw,[(s*.086,-.015,.529,1.017),(s*.033,-.027,.61,.855),
                (-s*.049,-.048,.758,.315)],.143,'ffd28d',True)
            for k in range(2):
                ball(jaw,(-s*.074,-.044,.283+.172*k),(.117,.109,.083),cream,(0,-s*28,0))
        return
    if i==10:
        box(g,(0,0,.055),(.861,.545,.812),skin,.207)
        box(g,(0,-.227,.061),(.675,.146,.623),trim,.072)
        star(g,(0,-.316,.108),.198,shine,n=4)
        for s in [-1,1]:
            digit=group(g,(s*.154,0,.351),(0,20*s,0))
            for j in range(2):
                box(digit,(0,0,.181+j*.351),(.29,.309,.327),skin,.098)
                cyl(digit,(0,0,.351*j),.118,.271,navy,.022,(0,90,0))
                box(digit,(0,-.146,.182+j*.351),(.162,.04,.091),shine,.019)
                for d in (-1,1):cyl(digit,(d*.143,0,.351*j),.067,.036,gold,.013,(0,90,0))
        box(g,(.344,-.265,.042),(.307,.229,.372),skin,.103,(0,-29,0))
        box(g,(.31,-.364,.086),(.193,.067,.166),trim,.032,(0,-29,0))
        return
    glove(g,skin,i,tie)
    if i==3:
        heart=group(g,(0,0,.606),(0,-13,-6),'Cœur')
        joints['heart']=heart
        for s in (-1,1):ball(heart,(s*.147,0,.059),(.237,.215,.384),material('ff3866',.21,.2,.34),(0,38*s,0))
        ball(heart,(-.208,-.201,.19),(.069,.034,.037),shine,(0,-21,0))
    elif i in (6,7,9):prop(g,i,tie)

def base(root,i,palette):
    global headwidth,headheight
    skin,tone,cheek,cloth,trim,tie,iris=palette
    headwidth=[1.93,1.97,1.76,1.98,1.86,1.822,1.792,1.92,1.932,1.905,1.914,1.964][i]
    headheight=[1.603,1.59,1.674,1.54,1.61,1.57,1.61,1.593,1.469,1.635,1.622,1.54][i]
    joint,head=pivot(root,(0,0,3.124),'Tête')
    joints['head']=joint
    joint.rotation_euler.z=radians(4)
    if i!=10:
        ball(head,(0,0,3.52),(headwidth,1.575,headheight),material(skin,.414,0,.16))
        for s in [-1,1]:
            for x,z,d in [(1.449,3.083,.112),(1.569,3.301,.072),(1.274,2.985,.069)]:
                y=-1.574*sqrt(1-(x/headwidth)**2-((z-3.52)/headheight)**2)
                ball(head,(s*x,y,z),(d,d*.51,d),cheek,(0,0,s*43))
    cyl(root,(0,0,1.941),.514,.98,skin,.156)
    shirt(root,cloth,trim,tie,[1,0,2,3,1,2,0,3,2,0,3,0][i])
    arms(root,skin,cloth,trim,tie,i)
    return head

def ziggy(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    head=base(root,i,pal)
    for s in (-1,1):
        ear(head,s,skin,tone)
        antenna(head,s,skin,skin,x=1.84)
        eye(head,s*.768,-1.245,3.658,.749,iris)
    smile(head,2.814,.701,.467,0)
    cap(head,'ff5631',cream,'c82846')

def nova(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    head=base(root,i,pal)
    for s in (-1,1):
        antenna(head,s,skin,tie,5.17,1.98)
        eye(head,s*1.092,-1.082,3.54,.547,iris,8*s,lash=True)
    eye(head,0,-1.429,3.787,.656,iris,lash=True)
    smile(head,2.822,.561,.356,2)
    g=group(head,(-.36,.1,4.823),(0,-13,-10))
    ball(g,(0,0,.014),(1.426,1.30,.126),tie)
    lathe(g,(0,0,0),[(.98,0),(.988,.144),(.89,.64),(.76,.733),(.39,.73),(.026,.612)],tie)
    cyl(g,(0,0,.23),1.01,.231,'fb4675',.045,top=.978)
    flower(g,(.55,-.857,.367),.358,cream,gold)
    for s in (-1,1):
        ball(head,(s*1.762,-.14,2.984),(.242,.325,.302),skin)
        ring(head,(s*1.789,-.306,2.684),.20,.049,gold,(90,0,s*21))
        star(head,(s*1.789,-.347,2.47),.196,gold,(0,s*12,s*21))

def flower(parent,p,size,col,center):
    g=group(parent,p,(-15,0,20))
    for j in range(6):
        a=j*pi/3
        ball(g,(size*.62*sin(a),0,size*.62*cos(a)),(.301*size,.196*size,.46*size),col,(0,math.degrees(a),0))
    ball(g,(0,-.076,0),(.433*size,.3*size,.433*size),center)

def headphones(head,soft,casing,earcup,detail=gold):
    arc=[(2.07*cos(i*pi/16),.09,3.519+1.952*sin(i*pi/16)) for i in range(17)]
    tube(head,arc,.183,casing)
    tube(head,[(x*.949,y,z-.063) for (x,y,z) in arc],.135,soft)
    for s in [-1,1]:
        g=group(head,(s*1.972,-.045,3.416),(4,90*s,-12*s))
        cyl(g,(0,0,-.139),.706,.397,soft,.153)
        cyl(g,(0,0,.118),.737,.36,casing,.121)
        cyl(g,(0,0,.307),.531,.142,earcup,.059)
        ring(g,(0,0,.301),.585,.04,detail)
        cyl(g,(0,0,.39),.265,.032,detail,.011)
        ring(g,(0,0,.412),.191,.019,earcup)

def orbit(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    h=base(root,i,pal)
    helmet=group(h,(0,.02,3.61))
    ball(helmet,(0,.51,.038),(2.095,1.43,1.93),'ebf2ff')
    ring(helmet,(0,-.837,-.055),1.724,.125,'504570',(90,0,0),s=(1,.986,1))
    ring(helmet,(0,-.844,-.055),1.791,.115,porcelain,(90,0,0),s=(1,1,1))
    for s in (-1,1):
        g=group(h,(s*1.99,0,3.475),(0,s*90,-6*s))
        cyl(g,(0,0,.01),.61,.39,navy,.077)
        cyl(g,(0,0,.214),.526,.271,trim,.07)
        cyl(g,(0,0,.381),.384,.161,porcelain,.058)
        cyl(g,(0,0,.476),.248,.053,material('67e4ff',.21,.2,.4,.32),.018)
    tube(h,[(1.969,.1,3.83),(2.236,.193,4.676),(2.276,.12,5.336)],.051,gold)
    ball(h,(2.276,.12,5.336),.189,'ff6c38')
    for s in (-1,1):
        box(h,(s*.208,-1.029,5.068),(.26,.177,.604),trim,.047,(-42,0,0))
    eye(h,0,-1.352,3.625,1.008,iris)
    smile(h,2.473,.385,.222,3)
    box(root,(-.044,-1.04,.792),(.877,.241,.414),navy,.093)
    for j in range(3):box(root,(-.286+j*.235,-1.179,.801),(.143,.056,.182),[material('49ffff',.16,.1,.13,.8),trim,cream][j],.023)
    for s in (-1,1):
        for j in range(3):
            a=s*(1.09+j*.139)
            ball(helmet,(1.857*sin(a),-.921,1.857*cos(a)-.064),(.039,.039,.079),navy,(0,math.degrees(a),0))

def mochi(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    h=base(root,i,pal)
    for s in (-1,1):
        # Branchies en corolle d'un axolotl.
        for j in range(3):
            p=group(h,(s*(1.546+.11*(j==1)),.096,3.29+.156*j),(0,s*(111-34*j),0))
            ball(p,(0,0,.467),(.279,.3,.843),tone)
            ball(p,(0,-.183,.523),(.161,.143,.574),cheek)
            for k in range(3):
                ball(p,(.132,-.02,.52+k*.22),(.218,.192,.197),tone)
        antenna(h,s,skin,tie,5.21,1.69)
        eye(h,s*.858,-1.289,3.588,.563,iris,8*s,lash=True)
    smile(h,2.942,.51,.28,3)
    g=group(h,(-.565,-.38,4.913),(0,-18,-12))
    for s in (-1,1):
        ball(g,(s*.425,.06,0),(.544,.225,.47),tie,(0,s*8,-s*16))
        ball(g,(s*.475,-.15,-.037),(.258,.055,.115),'ff8f2f',(0,s*7,0))
        for x,z in [(.69,.168),(.57,-.231),(.334,.222)]:ball(g,(s*x,-.17,z),(.066,.035,.066),cream)
    ball(g,(0,-.162,0),(.265,.178,.255),tie)
    flower(g,(0,-.34,.04),.183,cream,gold)

def disco(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    h=base(root,i,pal)
    headphones(h,'38245a','e2388a',gold,'ffe17b')
    for s in (-1,1):
        for j in range(3):
            ball(h,(s*(.299+j*.54),.018,5.163-.202*j),(.363,.445,.515),tone,(0,s*(12+j*20),0))
        eye(h,s*.747,-1.245,3.586,.704,iris)
        g=group(h,(s*.814,-1.769,3.582),(-3,0,s*4))
        ring(g,(0,0,0),.794,.069,gold,(90,0,0))
        ring(g,(0,-.044,-.002),.736,.032,navy,(90,0,0))
        tube(g,[(s*.726,-.03,.319),(s*.976,.346,.34),(s*1.109,1.251,.14)],.075,gold,True)
        star(g,(s*.673,-.109,.387),.205,cream,(0,s*12,0))
    tube(h,[(-.22,-1.786,3.843),(0,-1.861,3.89),(.22,-1.786,3.843)],.081,gold)
    smile(h,2.68,.632,.325,0)
    tube(h,[(1.928,-.37,3.156),(1.916,-1.08,2.81),(1.048,-1.446,2.508)],.055,navy)
    ball(h,(1.004,-1.464,2.516),(.337,.162,.179),ink,(0,-10,0))
    ring(h,(1.003,-1.463,2.508),.157,.027,gold,(0,80,0))

def bulle(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    h=base(root,i,pal)
    for s in (-1,1):
        for j in range(3):
            fin=group(h,(s*1.563,.056,3.282+j*.221),(0,s*(104-j*32),0))
            ball(fin,(0,0,.432),(.312,.264,.609+j*.08),skin)
            ball(fin,(0,-.197,.473),(.203,.09,.496+j*.063),tone)
        eye(h,s*.758,-1.207,3.507,.677,iris,7*s)
    smile(h,2.794,.515,.374,2)
    for j in range(3):
        q=group(h,(0,.19+j*.25,4.78))
        ball(q,(0,0,.539-.073*j),(.285,.496,.651-j*.098),tone,(-38,0,0))
    g=group(h,(0,-.09,4.638),(-23,0,0))
    ring(g,(0,.27,-.128),1.37,.153,'753331',s=(1,.849,1))
    for s in [-1,1]:
        k=group(g,(s*.627,-.909,.12),(0,0,s*19))
        cyl(k,(0,0,0),.586,.247,'692e2d',.077,(90,0,0))
        cyl(k,(0,-.146,0),.537,.174,gold,.04,(90,0,0))
        ball(k,(0,-.248,0),(.428,.137,.428),material('177faf',.126,.434,.33))
        ring(k,(0,-.237,0),.427,.046,navy,(90,0,0))
        ball(k,(-.144,-.387,.162),(.115,.021,.046),shine,(0,-27,0))
    box(g,(0,-.935,.07),(.416,.17,.186),gold,.042)

def cosmo(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    h=base(root,i,pal)
    for s in [-1,1]:
        branch=antenna(h,s,skin,tone,5.008,1.782)
        star(branch,(s*1.808,-.303,5.016),.37,gold,(0,s*15,0))
        ear(h,s,skin,tone)
    eye(h,0,-1.388,3.576,.997,iris,lash=True)
    smile(h,2.565,.494,.299,3)
    hat=group(h,(-.236,-.083,4.767),(0,-12,-12))
    cyl(hat,(0,0,0),1.39,.159,'251549',.067)
    ring(hat,(0,0,-.013),1.342,.054,gold)
    cyl(hat,(0,0,.583),.816,1.185,'241439',.1,top=1.008)
    cyl(hat,(0,0,.324),.886,.345,'b72065',.041,top=.922)
    ring(hat,(0,0,.519),.923,.028,gold)
    star(hat,(0,-.947,.351),.224,gold)
    for s in [-1,1]:
        for x,z,size in [(.816,4.368,.142),(1.371,3.45,.161),(1.114,4.028,.07)]:
            y=-1.582*sqrt(1-(x/headwidth)**2-((z-3.52)/headheight)**2)
            star(h,(s*x,y-.029,z),size,'fff390',(-17,0,s*23),4)

def pip(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    h=base(root,i,pal)
    for s in [-1,1]:
        g=group(h,(s*1.483,0,4.542),(0,s*29,0))
        cyl(g,(0,0,.03),.664,1.29,skin,.18,top=.096)
        cyl(g,(0,-.17,.09),.443,.891,tone,.14,top=.069)
        ball(g,(0,0,.725),.126,tone)
        eye(h,s*.779,-1.233,3.575,.616,iris,8*s)
        ball(h,(.261*s,-1.341,2.944),(.401,.182,.276),'fff1bf',(0,0,9*s))
        for j in range(2):
            z=2.949+j*.166
            tube(h,[(s*1.174,-1.135,z),(s*1.696,-1.124,z+j*.111-.094),(s*2.045,-1,z+j*.161-.13,.5)],.044,navy,True)
        if reaction not in ('sad','wrong','think','watch'):
            tube(h,[(0,-1.553,2.964),(.272*s,-1.531,2.817),(.513*s,-1.481,2.974)],.048,ink,True)
    if reaction in ('sad','wrong','think'):expression(h,2.771,.48,.23,cat=True)
    if reaction=='watch':response_mouth(h,2.806,.478,.283,0,cat=True)
    ball(h,(0,-1.567,3.022),(.185,.103,.119),tone)
    g=group(h,(-.295,-.211,4.985),(0,-13,-6))
    cyl(g,(0,0,0),1.043,.252,navy,.088)
    ball(g,(0,0,.225),(1.392,1.091,.414),tie)
    tube(g,[(0,0,.566),(-.085,0,.799)],.083,tie,True)
    for j in range(3):ball(root,(-.463+j*.431,-1.096,.775+.092*sin(j*4)),(.067,.041,.085),[tone,tie,'fff038'][j])
    for s in (-1,1):
        for j in range(2):
            tube(root,[(s*.916,-.86,1.202-j*.263),(s*1.18,-.846,1.205-j*.263),(s*1.404,-.712,1.166-j*.263)],.049,trim,True)

def paprika(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    h=base(root,i,pal)
    for s in [-1,1]:
        # Yeux au bout de pédoncules.
        tube(h,[(s*1.135,-.15,3.405,1.4),(s*1.668,-.21,4.051),(s*1.966,-.28,4.704)],.226,skin,True)
        ball(h,(s*1.971,-.30,4.685),(.651,.576,.658),skin)
        eye(h,s*1.974,-.649,4.681,.523,iris,-s*16)
        for j in range(3):
            ball(h,(s*(.87+.226*j),-1.189+.123*j,3.615-.123*j),(.089,.073,.097),cheek)
        ball(h,(s*.59,-1.466,3.611),(.388,.175,.094),tone,(0,s*13,0))
    smile(h,3.216,.956,.622,0)
    for s in (-1,1):
        for j in range(2):
            ball(root,(s*.266,-1.013,.917-j*.282),(.072,.037,.072),navy)
    # Toque de cuisine à bord côtelé
    g=group(h,(-.08,-.067,4.73),(0,-5,0))
    cyl(g,(0,0,.205),.958,.676,'fff8dc',.061,top=1.074)
    for j in range(29):
        a=j*2*pi/29
        ball(g,(.987*cos(a),.987*sin(a),.187),(.064,.061,.346),cream)
    ring(g,(0,0,.015),.985,.053,cream)
    for j in range(6):
        a=j*pi/3
        ball(g,(.764*cos(a),.792*sin(a),.696),(.60,.58,.459),porcelain)
    ball(g,(0,0,.898),(.81,.784,.391),porcelain)

def moka(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    h=base(root,i,pal)
    for s in [-1,1]:
        ear(h,s,skin,tone)
        horn=group(h,(s*1.146,.085,4.484),(0,s*19,0))
        tube(horn,[(0,0,-.19,1.28),(0,0,.622),(-s*.158,0,1.151,.734)],.168,tone,True)
        tube(horn,[(0,0,.326),(s*.356,0,.693),(s*.422,0,.884,.78)],.117,tone,True)
        ball(horn,(-s*.158,0,1.151),.174,gold)
        eye(h,s*.734,-1.277,3.647,.592,iris,brows=True)
        ring(h,(s*.735,-1.796,3.59),.681,.073,ink,(90,0,s*6))
        tube(h,[(s*1.375,-1.75,3.64),(s*1.744,-1.35,3.709),(s*1.922,-.132,3.579)],.055,ink)
        ball(h,(s*1.397,-1.697,3.71),.098,gold)
    tube(h,[(-.173,-1.764,3.628),(0,-1.871,3.679),(.17,-1.764,3.628)],.084,gold)
    smile(h,2.649,.40,.214,1)
    g=group(h,(0,0,4.919),(0,-6,9))
    cyl(g,(0,0,.093),.993,.368,navy,.075)
    box(g,(0,0,.319),(2.133,2.133,.128),navy,.059,(0,0,45))
    tube(g,[(0,0,.4),(.745,-.68,.447),(1.131,-.694,.284),(1.133,-.709,-.089)],.034,gold)
    cyl(g,(1.133,-.709,-.27),.106,.394,gold,.024,top=.059)
    ball(g,(1.133,-.709,-.063),.092,tie)

def pixel(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    h=base(root,i,pal)
    g=group(h,(0,0,3.529))
    box(g,(0,0,0),(3.948,2.673,3.014),skin,.688)
    box(g,(0,-1.056,.002),(3.627,1.017,2.563),tone,.50)
    box(g,(0,-1.277,0),(3.472,.784,2.398),material('211d4d',.264,.185,.3),.38)
    light=material('54fff2',.21,.17,.42,.55)
    for s in [-1,1]:
        box(g,(s*1.997,0,.118),(.558,1.132,1.245),tone,.244)
        box(g,(s*2.198,0,.116),(.341,.798,.964),tie,.146)
        screen=group(g,(.697*s,-1.688,.216),name='Diode')
        joints['screens'].append((screen,s))
        if reaction=='watch':
            for kind in ['look','laugh','shock']:
                diode=group(screen,name='LED '+kind)
                joints['features'].append((diode,kind))
                if kind=='look':ball(diode,(0,0,0),(.262,.103,.461),light)
                elif kind=='laugh':
                    tube(diode,[(-.303,-.067,-.076),(0,-.074,.211),(.303,-.064,-.076)],.093,light,True)
                    droplet(diode,(.389*s,-.053,-.143),.208)
                else:
                    tube(diode,[(0,-.063,.397,1.17),(0,-.063,-.043,.68)],.138,shine,True)
                    ball(diode,(0,-.063,-.368),.118,light)
        elif reaction in ('win','wow'):
            star(screen,(0,-.092,0),.47,material('ffdb38',.18,.2,.39,.79))
            star(screen,(0,-.189,0),.305,shine)
        elif reaction=='wrong':
            for k in (-1,1):
                tube(screen,[(-.257,-.055,k*.27),(.257,-.055,-k*.27)],.087,material('ff5275',.19,.13,.22,.85),True)
        elif reaction=='yes':
            tube(screen,[(-.319,-.065,.017),(0,-.065,.267),(.319,-.065,.017)],.086,light,True)
        elif reaction=='sad':
            tube(screen,[(-.342,-.064,.09*s),(.01,-.054,-.057),(.34,-.063,-.193*s)],.09,light,True)
            if s==1:droplet(screen,(.092,-.069,-.299),.236)
        else:
            ball(screen,(0,0,0),(.262,.103,.461),light)
            ball(screen,(-.077,-.096,.18),(.071,.027,.107),shine)
        for k in range(3):
            box(g,(s*2.23,-.398,-.051+.16*k),(.14,.059,.059),cream,.018)
        cyl(g,(s*1.379,-1.646,.885),.082,.041,tone,.019,(90,0,0))
        box(g,(s*1.379,-1.677,.885),(.114,.022,.031),skin,.009,(0,s*29,0))
        for j in range(3):
            box(g,(s*(.878+.116*j),-1.691,-.309),(.066,.081,.224),rose,.032,(0,20,0))
        box(g,(s*.988,-.69,1.391),(.368,.22,.186),trim,.052)
    if reaction=='watch':response_mouth(g,-.394,.46,.165,0,cyborg=True)
    elif reaction in ('sad','wrong','think'):expression(g,-.455,.531,.269,cyborg=True)
    else:tube(g,[(-.461,-1.709,-.394),(0,-1.727,-.589),(.461,-1.709,-.394)],.071,light,True)
    stem,anchor=pivot(g,(0,0,1.563),'Antenne')
    joints['springs'].append((stem,1))
    cyl(anchor,(0,0,1.783),.074,.574,navy)
    cyl(g,(0,0,1.522),.238,.154,tone)
    ring(g,(0,0,1.591),.182,.034,light)
    ball(anchor,(0,0,2.062),.254,material(tie,.18,.27,.39,.39))
    ball(anchor,(-.083,-.211,2.149),.056,shine)
    for j in range(3):
        box(root,(-.193+j*.193,-1.112,1.109),(.111,.081,.111),[tie,light,cream][j],.033)

def lune(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    h=base(root,i,pal)
    for s in [-1,1]:
        ear_joint,anchor=pivot(h,(s*.877,.198,4.234),'Oreille')
        joints['springs'].append((ear_joint,s))
        g=group(anchor,(s*1.185,.198,5.028),(0,s*27,0))
        ball(g,(0,0,0),(.467,.373,1.219),skin)
        ball(g,(0,-.29,.073),(.278,.129,.938),tone)
        ring(g,(0,0,.721),.36,.053,gold,s=(1.12,1,1))
        eye(h,s*.797,-1.256,3.56,.694,iris,8*s,lash=True)
        ball(h,(s*1.367,-1.003,2.994),(.228,.091,.114),tone,(0,0,s*42))
        for j in range(4):
            x=s*(.207+j*.228)
            ball(h,(x,-.927+.035*j,4.827-.052*j),.147+.015*sin(j*3),gold)
        star(h,(s*.677,-.962,4.921),.217,gold,(0,12*s,0),4)
    star(h,(0,-1.022,5.126),.546,gold,(0,0,0),4)
    ball(h,(0,-1.148,5.132),(.145,.118,.217),material(tie,.117,.29,.45,.264))
    ball(h,(-.038,-1.257,5.20),(.033,.016,.045),shine)
    for s in (-1,1):
        star(h,(s*.449,-1.082,4.683),.109,shine,n=4)
        ball(h,(s*.502,-1.079,4.847),.081,tie)
    smile(h,2.835,.398,.255,3)

# Corps, oreille, taches, veste, revers, accessoire et iris.
cast=[
 ('ziggy',ziggy,['95ee40','54ba38','49b736','393aa2','5e62de','fc4439','09a584']),
 ('nova',nova,['bb81ff','9951e2','fa72ac','e62c74','ff5497','ffb628','7134bf']),
 ('orbit',orbit,['3798fc','1e54b2','bbebff','fff1d2','ff6524','ff7326','297ac7']),
 ('mochi',mochi,['ff92ba','ff486c','ffbdd6','ffefcd','08a594','ffc028','ad4183']),
 ('disco',disco,['ff9b27','ff592a','ffd661','592e98','aa53f3','66ffff','ab4e1b']),
 ('bulle',bulle,['15dcc1','1482b4','92ffd2','2c5595','174079','ff7634','1b5467']),
 ('cosmo',cosmo,['6145bf','bb7bff','c266ef','221442','49279b','ff2a60','d72b89']),
 ('pip',pip,['ffd13b','e56a2e','ff853a','ffedca','3271c0','e52946','6d4278']),
 ('paprika',paprika,['fc5443','972a31','ffb540','f9eacf','ffdc83','218c84','853740']),
 ('moka',moka,['ce8552','784436','ffe5ae','19685d','2ba89e','cb1e39','6d3922']),
 ('pixel',pixel,['49d8f3','4651bd','307ace','fdf5ec','6935e3','ff5875','ce2eb2']),
 ('lune',lune,['fff3e1','ff94b6','f797b4','8849bf','a685ec','3dd4df','2584d1']),

]
def animate(i,root,j):
    # Boucle sans arrêt en fin de cycle. L'image 65 est la clef de raccord,
    # les 64 précédentes sont exportées. Les impulsions ont une attaque douce.
    length=sc.frame_end
    def pulse(t,center,width):
        d=(t-center+.5)%1-.5
        return .5+.5*cos(pi*d/width) if abs(d)<width else 0
    def pose(o,angles):
        o.rotation_euler=tuple(radians(a) for a in angles)
        o.keyframe_insert(data_path='rotation_euler',frame=f)
    def shift(o,pos):
        o.location=pos
        o.keyframe_insert(data_path='location',frame=f)
    def resize(o,scale):
        o.scale=scale
        o.keyframe_insert(data_path='scale',frame=f)

    for f in range(1,length+2):
        t=(f-1)/length
        a=t*2*pi
        phase=(i*.137)%1
        q=a+phase*2*pi
        sway=sin(q)
        accent=pulse(t,.284+.031*(i%5),.265)
        glance=pulse(t,.698+.033*(i%4),.214)
        beat=sin(4*a)
        breath=sin(2*q-.47)
        # Approche, salutation et petite reprise du regard vers le voisin.
        bob=.047*breath+.051*accent
        roll=2.06*sway+[-4,3,-2,5,4,-3,4,-4,3,-4,-3,3][i]*accent
        nod=1.5*breath-3.1*accent
        if i==4:
            bob+=.071*beat
            roll+=4.2*cos(a*2)
            nod+=3.8*beat
        elif i in (2,5,9):
            nod-=5.42*pulse(t,.455,.12)
        elif i==11:
            bob*=.53
            roll*=.68
        shift(root,(0,0,.027*breath))
        shift(j['head'],(.039*sway,0,3.124+bob))
        pose(j['head'],(nod,roll,3.6+3.1*cos(q)+6*glance))
        for stem,s in j['springs']:
            tip=(5.4 if i==11 else 11)*s
            pose(stem,(2.3*sin(2*q-.6),tip*(.4*sin(2*q-.83)+.59*accent*sin(a*3-.43)),0))
        blink_center=[.625,.78,.26,.655,.734,.446,.72,.642,.71,.536,.693,.736][i]
        blink=min(1,1.42*pulse(t,blink_center,.049))
        gaze=pulse(t,.655+.033*(i%4),.19)
        for opening,socket,lid,x in j['eyes']:
            wink=min(1,1.23*pulse(t,.321,.091)) if i in (0,1,7,11) and x<0 else 0
            closed=max(blink,wink)
            aperture=1-closed
            width=.001 if aperture<.32 else 1-.061*closed
            resize(opening,(width,width,max(.001,aperture)))
            visible=1 if aperture<.32 else .001
            resize(lid,(visible,visible,visible))
            pose(socket,(-2.2*breath-2*accent,0,6.6*gaze-3.3*accent))
        for screen,s in j['screens']:
            resize(screen,(1+.22*blink,1,1-.87*blink))
            shift(screen,(.697*s+.077*gaze,-1.688,.216+.031*breath))
        # Un mouvement par métier, autour du coude puis du poignet.
        salute=sin(5*a-.15)*accent
        elbow=1.29*sin(2*q)+1.62*accent
        wrist=2.1*sin(q-.46)
        lift=.081*accent
        if i in (0,1,11):
            wrist+=11*accent+(18 if i==0 else 12)*salute
            elbow+=2.4*salute
        elif i in (2,5):
            lift=.177*accent+.084*salute
            wrist+=8.7*salute
        elif i==3:
            lift=.14*accent
            resize(j['heart'],(1+.169*accent+.068*salute,)*3)
            wrist+=4.8*salute
        elif i==4:
            lift=.108*beat
            wrist=9+11.5*cos(2*a)
            elbow=2.6*cos(2*a-.485)
        elif i==7:
            wrist=-3+5.9*sin(2*a)
        elif i in (6,9):
            wrist+=5*(1+sin(q))+.5+6.9*salute
            if 'wand' in j:pose(j['wand'],(0,27*sin(2*a),9*sin(q)))
        elif i==8:
            for jaw,s in j['claw']:
                pose(jaw,(0,s*(6.4+5.9*sin(a*3)+5.2*accent),0))
            lift+=.063*sin(3*a)
        elif i==10:
            wrist=round(4+7.7*sin(2*a))
        shift(j['elbow'],(-1.967,-.35,.777+lift))
        pose(j['elbow'],(3.2*breath,elbow,1.76*sway))
        pose(j['wrist'],(18+3*accent if i==7 else -5.3*accent,wrist,6*sin(q)-5*salute))
    sc.frame_set(1)

def save_scene(key):
    # Sauvegarder une vraie scène Blender, caméra et courbes d’animation incluses.
    args.blend.mkdir(parents=True,exist_ok=True)
    sc.name=key.capitalize()
    sc.render.filepath='//rendu/'+key+'-'
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.region_3d.view_perspective='CAMERA'
            view.overlay.show_overlays=False
            view.shading.color_type='MATERIAL'
            view.region_3d.view_camera_zoom=12
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()/(key.capitalize()+'.blend')),compress=True,copy=True)

def render(key):
    sc.render.filepath=str(args.output.resolve()/(key+('.png' if args.png else '.webp')))
    bpy.ops.render.render(write_still=True)

reaction_lengths={'yes':12,'wrong':12,'think':12,'wow':16,'win':16,'sad':16}

def prize(root,skin,cloth,trim,i):
    cup=group(root,(1.75,-1.641,1.71),name='Coupe de la manche')
    brass=material('ffc14b',.203,.659,.38,.037)
    glow=material('fff49c',.187,.185,.33,.32)
    cyl(cup,(0,0,-.489),.514,.273,navy,.073)
    cyl(cup,(0,0,-.582),.532,.095,gold)
    cyl(cup,(0,0,-.329),.421,.089,brass)
    lathe(cup,(0,0,0),[(.395,-.32),(.265,-.243),(.11,-.16),(.134,.157),(.228,.209),
          (.523,.298),(.69,.626),(.72,1.109),(.722,1.226),(.611,1.229),(.514,.52),(.062,.36)],brass)
    for s in (-1,1):
        tube(cup,[(s*.62,0,1.022),(s*.987,0,1.081),(s*.959,0,.739),(s*.543,0,.428)],.085,brass,True)
    ring(cup,(0,0,1.184),.693,.068,glow)
    ring(cup,(0,0,.318),.438,.033,brass)
    star(cup,(0,-.695,.782),.394,navy,(-9,0,0))
    star(cup,(0,-.77,.789),.294,glow,(-9,0,0))
    if i==10:
        box(cup,(.065,.09,-.655),(.798,.686,.365),skin,.117)
        for s in (-1,1):
            box(cup,(s*.194,-.387,-.654),(.286,.328,.271),skin,.086)
            box(cup,(s*.194,-.538,-.653),(.153,.051,.097),trim,.024)
    elif i==8:
        ball(cup,(.04,.077,-.673),(.408,.406,.224),skin)
        for s in (-1,1):
            tube(cup,[(s*.17,.1,-.614),(s*.514,-.203,-.53),(s*.36,-.426,-.499,.732)],.178,skin,True)
            tube(cup,[(s*.36,-.426,-.499),(s*.158,-.491,-.476,.412)],.124,'ffd28d',True)
    else:
        hand=group(cup,name='Soutien du socle')
        ball(hand,(.075,.076,-.645),(.458,.397,.242),skin)
        tube(hand,[(.202,.157,-.665),(.441,.114,-.434),(.486,-.048,-.292,.94)],.156,skin,True)
        for k in range(3):
            x=.24-k*.266
            tube(hand,[(.739*x,.043,-.713),(x,-.281,-.739),(x,-.459,-.636),
                (x,-.506,-.456+.029*k,.941)],.127,skin,True)
        fuse(hand,skin)
    # Le poignet se lève avec la coupe, entre le coude et le socle.
    tube(cup,[(.018,.154,-.481),(.021,.198,-.936),(-.088,.443,-1.16)],.252,skin,True)
    cyl(cup,(0,.211,-.919),.343,.216,trim,.069)
    ring(cup,(0,.21,-.844),.34,.026,gold)
    tube(cup,[(0,.283,-1.11),(-.089,.628,-1.45),(-.53,1.047,-1.43)],.383,velvet(cloth),True)
    cup.scale=(.906,)*3
    return cup

def react(i,root,j,palette):
    # La pose de chaque image est calculée dans l'espace du modèle, avant éclairage.
    # Les images de victoire et de défaite se raccordent pour le podium.
    length=reaction_lengths[reaction]
    sc.frame_end=length
    cam.data.ortho_scale=6.85
    frame(3.135)
    if reaction=='win':j['cup']=prize(root,palette[0],palette[3],palette[4],i)
    if reaction=='wrong':
        droplet(j['head'],(1.71,-.946,.92),.292)
    happy=reaction in ('win','yes','wow')
    for f in range(1,length+1):
        t=(f-1)/length
        a=2*pi*t
        def rot(o,x=0,y=0,z=0):
            o.rotation_euler=tuple(radians(k) for k in (x,y,z))
            o.keyframe_insert(data_path='rotation_euler',frame=f)
        def move(o,x,y,z):
            o.location=(x,y,z)
            o.keyframe_insert(data_path='location',frame=f)
        def stretch(o,x,y=None,z=None):
            o.scale=(x,y,z) if y is not None else (x,)*3
            o.keyframe_insert(data_path='scale',frame=f)
        impulse=sin(pi*t)**.86
        lift=sin(2*a-.9)
        phase=sin(a+i*.421)
        sway=sin(a)
        lean=-1 if i in (0,3,5,7,9) else 1
        arm=0
        if reaction=='yes':
            nod=8*sin(a-.93)
            roll=(4*impulse+2*sway)*lean
            yaw=4+3*sway
            up=.108*sin(a-1.611)+.045*impulse
            arm=.25*impulse
        elif reaction=='wrong':
            nod=.68+3.1*impulse
            roll=-3+2.6*sway
            yaw=3+15*sin(2*a)*(1-.68*t)
            up=.083*sway-.085
            arm=-.094*impulse
        elif reaction=='think':
            nod=3*cos(a)
            roll=lean*(4+6*impulse)
            yaw=1.56-6*sway
            up=.058*phase-.045
        elif reaction=='wow':
            nod=4.7+4*sin(a-.81)
            roll=3.27*sway
            yaw=3+5*phase
            up=.108*lift+.052*impulse
            arm=.193*impulse+.068*lift
        elif reaction=='win':
            nod=2.04+4.4*lift
            roll=4.08*phase
            yaw=4+5.33*sway
            up=.125*lift+.03
            arm=.173*lift+.047
            move(j['cup'],1.903+.078*phase,-1.671,1.624+.156*sin(a-.428))
            rot(j['cup'],3-5*phase,5+3.85*sway,5*sway)
        else:
            nod=-6.93+2.08*cos(a)
            roll=lean*(5.2+1.83*cos(a))
            yaw=2.43+6*sway
            up=-.171+.033*cos(a)
            arm=-.194+.018*phase
        if i==11:
            roll*=.59
            up*=.59
        if i==6:roll*=.72
        move(root,0,0,up*.55)
        move(j['head'],.034*sway,0,3.124+up*.45)
        rot(j['head'],nod,roll,yaw)
        for stem,s in j['springs']:
            rot(stem,phase*2.7,s*(3.28 if i==11 else 7.59)*sin(a-.89),0)
        for opening,socket,lid,x in j['eyes']:
            close=reaction=='yes' and .14<t<.769 or reaction=='win' and x<=0 and .17<t<.54
            stretch(opening,.001 if close else 1)
            stretch(lid,1 if close else .001)
            look=8*sin(a) if reaction=='think' else 1.77*sway
            rot(socket,-8.4 if reaction=='sad' else 2.82*sway,0,look)
            if reaction=='think' and x<0:stretch(opening,1,.974,.634)
        for g in j['golden']:
            rot(g,0,18*sway,0)
            stretch(g,.958+.116*sin(a*2))
        for o,p,size in j['drops']:
            drop=(1-cos(a))*.5
            shift=1.034 if reaction=='wrong' else .659
            move(o,p[0]+drop*.087,p[1]-.072,p[2]-shift*drop)
            rot(o,0,13 if reaction=='wrong' else -5,0)
            stretch(o,size*(.733+.474*drop))
        for screen,s in j['screens']:
            stretch(screen,1,1,.39 if reaction=='think' and s<0 else 1)
            rot(screen,0,8*phase,0)
        move(j['elbow'],-1.936,-.35,.777+arm)
        rot(j['elbow'],1+3.1*phase,3+3*sway,1.83*lift)
        wave=6.63+9*phase if happy else -1.5+3*sway
        if i in (6,7,9):wave=-3+4.7*sway
        rot(j['wrist'],19 if i==7 else 5,wave,4.59*sin(2*a))
        if 'heart' in j:stretch(j['heart'],1+.098*lift)
        if 'wand' in j:rot(j['wand'],0,28*sway,6*phase)
        for jaw,s in j['claw']:rot(jaw,0,s*(6.47+6.11*lift),0)
    sc.frame_set(1)

def strike_hand(palm,i,palette):
    """Le pli des phalanges se propage des articulations jusqu'aux bouts des doigts."""
    skin,tone,cheek,cloth,trim,tie,iris=palette
    flesh=group(palm,name='Main gauche')
    ball(flesh,(0,.107,-.015),(.451,.49,.263),skin)
    ball(flesh,(-.018,-.117,.01),(.511,.316,.242),skin)
    ball(flesh,(-.25,.04,-.067),(.261,.32,.187),skin)
    tube(flesh,[(-.23,.155,-.008,1.311),(-.406,.001,-.017,1.047),
          (-.547,-.166,-.077,.874),(-.614,-.335,-.137,.804)],.187,skin,True)
    # Index légèrement avancé et doigts d'épaisseurs différentes.
    for n,h,r in [(-1,.882,.159),(0,.946,.169),(1,.764,.147)]:
        x=.319*n
        tube(flesh,[(x*.81,-.085,.01,1.161),(x,-.317,.077,1.026),
            (x*1.102,-h*.622,.03,.884),(x*1.162,-h*.795,-.065,.891),
            (x*1.171,-h,-.139,.963)],r,skin,True)
    mesh=fuse(flesh,skin)
    nails=material(tint(skin,'fff4cb',.26),.32,0,.24)
    forms=[mesh]
    for n,h in [(-1,.882),(0,.946),(1,.764)]:
        forms.append(ball(flesh,(n*.373,-h-.034,-.012),(.094,.108,.038),nails,(25,0,3*n)))
        # Taches de la même famille que les pommettes du personnage.
        ball(palm,(n*.183,.061+.091*abs(n),.237-.028*abs(n)),(.043,.059,.02),
             tint(skin,cheek,.64),(0,14*n,15*n))
    forms.append(ball(flesh,(-.637,-.352,-.011),(.085,.091,.031),nails,(26,-16,-28)))
    bpy.context.view_layer.update()
    poses=[]
    for obj in forms:
        obj.shape_key_add(name='Repos')
        opened=obj.shape_key_add(name='Écarter')
        curled=obj.shape_key_add(name='Replier')
        flatten=obj.shape_key_add(name='Amortir')
        local=flesh.matrix_world.inverted()@obj.matrix_world
        inv=local.inverted()
        for v in obj.data.vertices:
            p=local@v.co
            x,y,z=p
            tip=max(0,min(1,(-y-.26)/.73))
            thumb=max(0,min(1,(-x-.455)/.161))*max(0,min(1,(y+.68)/.31))
            # Éventail à l'élan puis doigts légèrement courbés au relâchement.
            opened.data[v.index].co=inv@(p+Vector((.531*x*tip-.126*thumb,.06*thumb,.072*tip)))
            curled.data[v.index].co=inv@(p+Vector((-.058*x*tip,(.182+z*.74)*tip**2,-.214*tip**2-.093*thumb)))
            flatten.data[v.index].co=inv@Vector((x*(1+.045*tip),y-.058*tip,max(-.266,z-.025*tip)))
        poses.append((opened,curled,flatten))
    return poses
def sleeve_and_hand(i,root,palette):
    # Le coude rejoint la manche du portrait. L'avant-bras est le seul
    # élément à passer devant la console, sans interrompre les expressions.
    skin,tone,cheek,cloth,trim,tie,iris=palette
    sleeve=group(root,name='Avant-bras')
    joint=group(root,name='Manchette')
    palm=group(root,name='Paume')
    # Axe local Z du coude vers le poignet, longueur réglée à chaque image.
    suit=velvet(cloth)
    ball(sleeve,(0,0,.39),(.397,.394,.69),suit)
    cyl(sleeve,(0,0,.58),.399,.56,suit,.081,top=.35)
    cyl(joint,(0,0,-.224),.421,.298,satin(trim),.056)
    cyl(joint,(0,0,-.045),.374,.155,cream,.041)
    ring(joint,(0,0,-.307),.416,.026,gold)
    ball(joint,(.382,0,-.181),.093,gold)
    ball(joint,(0,0,.11),(.288,.286,.355),skin)
    fingers=[]
    flex=[]
    if i==10:
        box(palm,(0,0,0),(.975,.817,.546),skin,.16)
        box(palm,(0,-.131,.217),(.781,.528,.21),trim,.094)
        star(palm,(0,-.171,.338),.154,shine,(-90,0,0),n=4)
        for side in (-1,1):
            digit=group(palm,(side*.231,-.298,.031))
            fingers.append((digit,side))
            box(digit,(0,-.196,0),(.402,.444,.354),skin,.124)
            cyl(digit,(0,-.389,0),.143,.404,navy,.02,(0,90,0))
            box(digit,(0,-.536,-.07),(.38,.298,.34),skin,.119,(21,0,0))
            for d in (-1,1):
                cyl(digit,(.202*d,-.389,0),.076,.023,gold,.009,(0,90,0))
            box(digit,(0,-.597,.076),(.236,.114,.048),trim,.022,(21,0,0))
            box(digit,(0,-.703,-.064),(.148,.042,.062),shine,.018,(21,0,0))
        box(palm,(-.47,-.154,-.073),(.312,.454,.326),skin,.11,(5,0,-38))
        cyl(palm,(-.552,-.275,.076),.084,.055,trim,.019,(0,0,-38))
    elif i==8:
        ball(palm,(0,.061,.017),(.493,.496,.318),skin)
        for k in (-1,0,1):
            ball(palm,(.216*k,.064+.1*abs(k),.317-.036*abs(k)),(.062,.075,.038),cheek,(0,k*19,0))
        for s in (-1,1):
            jaw=group(palm,(s*.189,-.182,0))
            fingers.append((jaw,s))
            tube(jaw,[(0,0,.013,1.09),(s*.155,-.307,.028,.91),
                (s*.079,-.575,-.094,.608)],.249,skin)
            tube(jaw,[(s*.101,-.535,-.079,1.032),(s*.034,-.65,-.13,.887),
                (-s*.103,-.827,-.193,.329)],.16,'ffd28d',True)
            for k in (0,1):ball(jaw,(-s*.085,-.282-.179*k,-.004),(.116,.088,.087),cream)
    else:
        flex=strike_hand(palm,i,palette)
        if i==11:
            for n in range(10):
                a=2*pi*n/10
                ball(joint,(.335*cos(a),.335*sin(a),.076),.101,gold if n%2 else tie)

    return sleeve,joint,palm,fingers,flex

def buzzer_arm(i,root,palette):
    frame()
    sc.frame_end=16
    sleeve,joint,palm,fingers,flex=sleeve_and_hand(i,root,palette)
    # La lèvre du pupitre masque l'arrière du coude en contre-plongée.
    mask=box(root,(1.6,-1.401,-.396),(3.4,.022,1.927),ink,0)
    mask.is_holdout=True
    mask.visible_shadow=False
    # Paume, angle du poignet, écartement des doigts. 7 = effleurement,
    # 8 = butée maintenue pendant la requête, 9 = rebond du ressort.
    path=[
        (1.84,-1.065,.233,24,-15,.08),
        (1.921,-1.124,.835,16,-14,.31),
        (1.966,-1.532,1.502,1,-17,.64),
        (1.821,-1.941,1.989,-12,-21,.89),
        (1.679,-2.083,2.104,-12,-24,1),
        (1.509,-2.169,1.816,-7,-26,.94),
        (1.348,-2.246,1.332,2,-25,.56),
        (1.326,-2.244,1.092,1,-24,.24),
        (1.341,-2.239,1.332,0,-24,.39),
        (1.469,-2.183,1.658,-8,-24,.62),
        (1.616,-2.071,1.78,-10,-22,.72),
        (1.788,-1.896,1.709,-7,-20,.64),
        (1.932,-1.682,1.482,0,-15,.5),
        (1.996,-1.366,1.086,8,-11,.38),
        (1.928,-1.133,.642,19,-10,.2),
        (1.85,-1.046,.231,24,-13,0)]
    for f,(x,y,z,rx,rz,splay) in enumerate(path,1):
        palm.location=(x,y,z)
        palm.rotation_euler=(radians(rx),radians(-4*splay),radians(rz))
        palm.scale=(1.055,1.018,.84) if f==8 else (1,1,1)
        wrist=palm.location+palm.rotation_euler.to_matrix()@Vector((0,.48,0))
        elbow=Vector((1.772+.315*splay+.119*(-y-1),-.793-.162*splay,.735+.357*splay))
        axis=wrist-elbow
        sleeve.location=elbow
        sleeve.scale.z=max(.59,axis.length)
        joint.location=wrist
        joint.rotation_euler=sleeve.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
        for digit,n in fingers:
            digit.rotation_euler=(radians(1.7+(1-splay)*1.4),0,radians(n*(1+12*splay)))
        for opened,curled,flatten in flex:
            opened.value=.12+.85*splay
            curled.value=[.9,.97,.73,.32,.06,0,0,0,.03,.146,.37,.659,.84,.931,.93,.91][f-1]
            flatten.value=1 if f==8 else .34 if f==7 else 0
            for pose in (opened,curled,flatten):pose.keyframe_insert(data_path='value',frame=f)
        for obj in [palm,joint,sleeve]+[d[0] for d in fingers]:
            for attr in ('location','scale','rotation_euler'):
                obj.keyframe_insert(data_path=attr,frame=f)
    sc.frame_set(1)


def response_mouth(head,z,w,h,kind,cat=False,cyborg=False):
    """Les trois bouches restent plaquées sur le volume du crâne de trois quarts."""
    light=material('54fff2',.21,.17,.42,.55)
    for mood in ('look','laugh','shock'):
        part=group(head,name='Bouche '+mood)
        joints['features'].append((part,mood))
        if cyborg:
            if mood=='look':
                tube(part,[(-.461,-1.709,-.394),(0,-1.727,-.589),(.461,-1.709,-.394)],.071,light,True)
            elif mood=='laugh':
                tube(part,[(-.567,-1.727,-.345),(0,-1.727,-.826),(.567,-1.727,-.345)],.093,light,True)
                tube(part,[(-.567,-1.727,-.345),(.567,-1.727,-.345)],.093,light,True)
            else:ring(part,(0,-1.734,-.527),.232,.089,light,(90,0,0))
        elif mood=='look':
            if cat:
                for s in (-1,1):
                    tube(part,[(0,-1.553,2.964),(.272*s,-1.531,2.817),(.513*s,-1.481,2.974)],.048,ink,True)
            else:lips(part,z,w,h,kind)
        elif mood=='laugh':
            if cat:
                ball(part,(0,-1.484,2.683),(.448,.149,.298),ink,(26,0,0))
                ball(part,(0,-1.582,2.562),(.281,.078,.099),rose,(26,0,0))
                for s in (-1,1):
                    box(part,(s*.208,-1.591,2.865),(.156,.121,.166),porcelain,.049,(0,0,9*s))
            else:
                height=min(.749,max(.458,h*1.215+.15),z-3.52+headheight-.122)
                lips(part,z+.061,min(1.019,max(.583,w*1.32)),height,2 if kind==2 else 0)
        else:
            # Bouche ronde, bord et langue incurvés. Le diamètre est adapté au
            # menton des cyclopes, beaucoup plus court que celui des autres.
            size=max(.221,min(.373,h*.321+.167))
            center=z-.105 if z>2.7 else z-.044
            if z<2.6:
                size=.213
                center=z-.149
            def mouth_y(x,f):
                if cat:return -1.555-.36*(f-2.7)+x*x*.386
                return -1.575*sqrt(max(.025,1-(x/headwidth)**2-((f-3.52)/headheight)**2))
            def oval(cx,cz,rx,rz,offset,col):
                points=[]
                faces=[]
                for a in range(40):
                    for k in range(8):
                        amp=(k+.001)/7.001
                        x=cx+rx*amp*cos(a*pi/20)
                        f=cz+rz*amp*sin(a*pi/20)
                        points.append((x,mouth_y(x,f)-offset-(1-amp*amp)*.023,f))
                        if k:
                            q=a*8+k
                            faces.append((q-1,q,(q+8)%320,(q+7)%320))
                shape=surface(points,faces,col,part)
                shape.modifiers.new('Épaisseur','SOLIDIFY').thickness=.021
            oval(0,center,size,size*1.21,.052,ink)
            oval(0,center-.66*size,.627*size,.309*size,.089,rose)
            oval(.175*size,center-.529*size,.193*size,.054*size,.127,'ffbcb7')

directions={'e':(1,0),'se':(1,1),'s':(0,1),'sw':(-1,1),
            'w':(-1,0),'nw':(-1,-1),'n':(0,-1),'ne':(1,-1)}
def watch_pose(i,root,j,hand,direction,k):
    """20 poses réutilisables par axe. Le jeu cale les raccords sur le signal réel."""
    dx,dy=directions[direction]
    def orient(o,x=0,y=0,z=0):o.rotation_euler=tuple(radians(k) for k in (x,y,z))
    def size(o,factor):o.scale=(factor,)*3
    # Les pupilles devancent la tête et les épaules. Le geste de retour
    # repasse par les mêmes poses, dans l'ordre inverse.
    turn=[.072,.284,.62,.922,1.][k] if k<5 else 1.
    gaze=min(1.,.34+2.01*turn)
    body=turn**1.57
    laugh=8<=k<14
    shock=k>=14
    agree=5<=k<8
    diagonal=dx!=0 and dy!=0
    lift=raise_arm=bend=0
    amplitude=[1,.94,.86,.89,1.04,1.03,.86,.88,.88,.81,.93,.73][i]
    if laugh:
        beat=[-.38,-.897,-.352,.364,.868,1][k-8]
        lift=beat*.149*amplitude-.012
        bend=[.34,.71,.87,.94,1,.97][k-8]
        raise_arm=.127*beat+.041
    elif shock:
        beat=[-.28,.21,.78,1,.83,.643][k-14]
        lift=beat*.158*amplitude
        bend=[.23,.51,.73,.863,.97,1][k-14]
        raise_arm=beat*.212
    elif agree:
        beat=[.51,1.,.397][k-5]
        lift=-.14*beat*amplitude
        raise_arm=.158*beat
    else:
        beat=0
        lift=-.053*sin(pi*turn)
        raise_arm=.056*turn
    # Un personnage en trois quarts regarde le vrai voisin, sans inverser
    # son couvre-chef, sa main levée ni les accessoires.
    yaw=(23.5 if diagonal else 34.0)*dx
    if i==8:yaw*=.794
    pitch=(11.91 if diagonal else 16.4)*dy-2.68
    if dy<0:pitch*=.878
    nod=pitch*turn+3.1*sin(pi*turn)
    roll=(-3.3*dx+sin(i*2.7)*1.77)*turn
    if laugh:
        nod+=-11.3*beat-1.6
        roll+=beat*(5.8 if i%2 else -5.7)
    if shock:
        nod-=beat*4.4
        roll-=dx*beat*6.28
    if agree:nod+=10.5*beat
    if i in (6,11):roll*=.59
    root.location=(.034*dx*body,0,lift*.548)
    orient(root,0,0,dx*3.1*body)
    head=j['head']
    head.location=(dx*(.081*turn-(.18*beat if shock else 0)),.066*body,3.124+lift*.452)
    orient(head,nod,roll,4*(1-turn)+yaw*turn)
    for stem,s in j['springs']:
        whip=beat if laugh or shock else -sin(turn*pi)
        orient(stem,8.4*whip,(3.27 if i==11 else 7.61)*whip*s,0)
    mood='laugh' if laugh else 'shock' if shock else 'look'
    for face,kind in j['features']:size(face,1 if kind==mood else .0001)
    for o in j['pupils']:
        tiny=max(.408,.613-.198*beat) if shock else 1
        o.scale=(tiny,1,tiny)
        o.location=(.008,-.525-.035*(1-tiny),-.033)
    for opening,socket,lid,x in j['eyes']:
        size(opening,.001 if laugh else 1)
        if shock:
            wide=1+.088*beat
            opening.scale=(wide,1,1+.126*beat)
        size(lid,(1.01 if i==1 else 1.09) if laugh else .001)
        if shock and i in (2,6):opening.scale=(1+.033*beat,1,1-.063*beat)
        orient(socket,dy*gaze*(18.1 if shock else 12.6)+(6 if shock else 0),0,dx*gaze*(15.6 if not diagonal else 11.6))
    for screen,s in j['screens']:
        screen.location=(.697*s+.156*dx*gaze,-1.688,.216-.107*dy*gaze)
        size(screen,1+.103*beat if shock else 1)
        orient(screen,0,-s*5.7 if laugh else 0,0)
    for drop,p,r in j['drops']:
        sign=-1 if p[0]<0 else 1
        drop.location=(p[0]+sign*(.234+.193*beat),p[1]+(.188 if i!=10 else -.12),p[2]-.203+.313*beat)
        orient(drop,0,-sign*(42+16*beat),0)
        size(drop,r*(.96+.183*beat) if laugh else .0001)
    # La main libre apporte un deuxième temps à la mimique. Le bras qui
    # tient le micro ou l'accessoire reste du même côté du buste.
    j['elbow'].location=(-1.923,-.424,.777+raise_arm)
    orient(j['elbow'],4.91*turn,3.55+3.195*beat,1.33*turn)
    orient(j['wrist'],18 if i==7 else 5,6.1+4*beat if i not in (6,7,9) else 0,6.26*turn)
    if 'heart' in j:size(j['heart'],1+.1*beat)
    if 'wand' in j:orient(j['wand'],0,19*beat,6*beat)
    for jaw,s in j['claw']:orient(jaw,0,s*(6.47+6.11*beat),0)
    sleeve,cuff,palm,fingers,flex=hand
    if not bend:
        for obj in [palm,cuff,sleeve]:obj.location=(1,0,-3.45)
        return
    reach=(1.34+.63*dx if shock else .785+.707*dx)
    stop=(2.071 if shock else 1.679)-.223*dy+.066*beat
    if i in (2,6):stop-=.206
    palm.location=(1.722+(reach-1.722)*bend,-1.045-.991*bend,.02+stop*bend)
    orient(palm,76+18*bend,180-bend*(19 if shock else 28),-6+dx*11)
    size(palm,.93)
    wrist=palm.location+palm.rotation_euler.to_matrix()@Vector((0,.441,0))
    elbow=Vector((1.751,-.773,.571))
    axis=wrist-elbow
    sleeve.location=elbow
    sleeve.scale.z=max(.59,axis.length)
    cuff.location=wrist
    cuff.rotation_euler=sleeve.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
    for digit,n in fingers:orient(digit,2.52,0,n*(12 if shock else 4))
    for opened,curled,flatten in flex:
        opened.value=.885 if shock else .183
        curled.value=.11 if shock else .62
        flatten.value=0

def render_watch(i,key,root,j,palette):
    hand=sleeve_and_hand(i,root,palette)
    # Lune déploie les oreilles lorsque sa tête part en arrière.
    frame(3.238 if i==11 else 3.128)
    cam.data.ortho_scale=6.71 if i==11 else 6.56
    sc.render.image_settings.file_format='PNG'
    for direction in (directions if args.watch=='all' else args.watch.split(',')):
        if direction not in directions:raise ValueError('Direction inconnue '+direction)
        folder=args.output.resolve()/key/direction
        folder.mkdir(parents=True,exist_ok=True)
        for f in (map(int,args.poses.split(',')) if args.poses else range(1,21)):
            watch_pose(i,root,j,hand,direction,f-1)
            sc.render.filepath=str(folder/f'{f:03d}.png')
            bpy.ops.render.render(write_still=True)
def make_actor(i,key,build,pal):
    global joints
    print('Création de',key,reaction,flush=True)
    frame()
    root=group(r=(0,0,args.angle),name=key.capitalize())
    joints={'eyes':[],'springs':[],'claw':[],'screens':[],'drops':[],'golden':[],'pupils':[],'features':[]}
    spheres.clear()
    if args.buzzer:buzzer_arm(i,root,pal)
    else:
        build(root,i,pal)
        if args.watch:render_watch(i,key,root,joints,pal)
        elif reaction:react(i,root,joints,pal)
        else:animate(i,root,joints)
    if args.blend:save_scene(key+('-'+reaction if reaction else ''))
    if args.save_only or args.watch:pass
    elif args.motion or args.poses or reaction or args.buzzer:
        sc.render.image_settings.file_format='PNG'
        folder=args.output.resolve()/key/('buzzer' if args.buzzer else reaction)
        folder.mkdir(parents=True,exist_ok=True)
        for f in (map(int,args.poses.split(',')) if args.poses else range(1,sc.frame_end+1)):
            sc.frame_set(f)
            sc.render.filepath=str(folder/f'{f:03d}.png')
            bpy.ops.render.render(write_still=True)
    else:render(key)
    bpy.data.batch_remove([x for x in sc.objects if x.type not in ('LIGHT','CAMERA')])
    bpy.data.orphans_purge(do_recursive=True)

for i,(key,build,pal) in enumerate(cast):
    if args.only and key not in args.only.split(','):continue
    if args.watch:
        reaction='watch'
        make_actor(i,key,build,pal)
        continue
    for reaction in (reaction_lengths if args.reactions=='all' else args.reactions.split(',')):
        if reaction and reaction not in reaction_lengths:raise ValueError('Réaction inconnue '+reaction)
        make_actor(i,key,build,pal)

# Un pupitre par côté. Le nom du joueur est ajouté dans le jeu.
for key,strip,neon in [('aqua','1388c7','35f9e3'),('rose','d13081','ff6dac')]:
    if args.only and key not in args.only.split(','):continue
    if args.motion or args.poses or args.save_only or args.reactions or args.buzzer or args.watch:continue
    print('Création de',key,flush=True)
    frame(-.96,3.84)
    body=material('312561',.27,.28,.18)
    edge=material('6a4d95',.33,.4,.32)
    back=material('1d163a',.26,.2,.29)
    rim=material(strip,.23,.27,.25)
    stripe=material(neon,.23,.041,.33,.32)
    lit=material('ffefb0',.18,.06,.131,1.3)
    g=group()
    # Socle étagé, cadre et plaque de nom.
    box(g,(0,0,-2.467),(4.66,1.947,.331),back,.151)
    box(g,(0,0,-2.33),(4.57,1.92,.17),rim,.077)
    box(g,(0,0,-2.265),(4.42,1.874,.107),stripe,.045)
    box(g,(0,0,-2.145),(4.12,1.755,.212),body,.074)
    def trap(x,y,z,w0,w1,d,h,col,b):
        vs=[]
        for zz,ww in [(-h*.5,w0*.5),(h*.5,w1*.5)]:
            for xx,yy in [(-ww,-d/2),(ww,-d/2),(ww,d/2),(-ww,d/2)]:
                vs.append((x+xx,y+yy,z+zz))
        fs=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
        return round_edges(surface(vs,fs,col,g),b)
    trap(0,0,-1.164,3.978,5.491,1.73,2.033,body,.228)
    trap(0,-.331,-1.137,3.869,5.18,1.114,1.887,rim,.134)
    trap(0,-.499,-1.161,3.538,4.822,.847,1.726,stripe,.133)
    trap(0,-.594,-1.131,3.341,4.574,.731,1.548,edge,.136)
    box(g,(0,-.924,-1.169),(4.065,.421,1.269),back,.21)
    box(g,(0,-1.059,-1.165),(3.885,.194,1.095),material('251545',.4,.07,.07),.085)
    for s in (-1,1):
        star(g,(s*1.704,-1.175,-1.176),.144,gold,(0,s*7,0))
    # Corniche rétroéclairée.
    box(g,(0,0,-.217),(5.644,2.309,.329),back,.15)
    box(g,(0,0,-.016),(5.868,2.47,.554),rim,.214)
    box(g,(0,0,.079),(5.954,2.536,.392),stripe,.171)
    box(g,(0,0,.18),(5.928,2.538,.215),edge,.106)
    box(g,(0,-1.181,-.194),(5.476,.217,.279),body,.105)
    for j in range(13):
        x=(j-6)*.416
        ball(g,(x,-1.289,-.197),(.083,.041,.083),lit)
    # Buzzer en résine avec cerclage en laiton.
    k=group(g,(1.564,-.286,.258))
    cyl(k,(0,0,.076),.846,.157,back,.074)
    cyl(k,(0,0,.171),.769,.111,gold,.037)
    cyl(k,(0,0,.221),.656,.124,back,.035)
    lathe(k,(0,0,.238),[(.045,-.032),(.542,0),(.592,.022),(.596,.176),(.52,.355),(.326,.412),(.05,.423)],material('fa1536',.18,.1,.51))
    render(key)
    bpy.data.batch_remove([x for x in sc.objects if x.type not in ('LIGHT','CAMERA')])
    bpy.data.orphans_purge(do_recursive=True)
