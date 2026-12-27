"""Green Room • figurines et pupitres. Blender 4.5 en mode arrière-plan.
blender -b --factory-startup --python tools/studio.py -- --output public/cast
"""
import bpy
import os, sys, math, argparse, random
from math import sin, cos, pi, sqrt, radians
from mathutils import Vector, Euler
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=Path('public/cast'))
parser.add_argument('--size', type=int, default=896)
parser.add_argument('--samples', type=int, default=40)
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
                break
        except (TypeError,RuntimeError):
            continue
sc.cycles.samples=args.samples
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
sc.view_settings.exposure=-.25
sc.render.image_settings.color_depth='8'
sc.render.threads_mode='FIXED'
sc.render.threads=6
sc.world=bpy.data.worlds.new('Studio')
sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.51,.49,.79,1)
sc.world.node_tree.nodes['Background'].inputs[1].default_value=.48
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
    (lighting('Boîte à lumière',(-4.3,-5.7,8),730,5,(1,.89,.75)),(-4.3,-5.7,6)),
    (lighting('Réflecteur',(4,-4,4),310,4.2,(.75,.84,1)),(4.5,-4,1.8)),
    (lighting('Liseré rose',(3.6,2.4,6),940,3,(1,.35,.72)),(3.6,2.4,3.8)),
    (lighting('Liseré glacier',(-4,1.4,4),790,2.8,(.38,.83,1)),(-4.2,1.6,2)),
    (lighting('Rampe',(0,-4,1),90,3,(1,.72,.72)),(0,-4.5,-2.5))]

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

def apply(o,col,parent=None,p=(0,0,0),r=(0,0,0)):
    if col is not None: o.data.materials.append(material(col) if isinstance(col,str) else col)
    o.parent=parent
    o.location=p
    o.rotation_euler=tuple(radians(a) for a in r)
    return o

def group(parent=None,p=(0,0,0),r=(0,0,0)):
    o=bpy.data.objects.new('Assemblage',None);sc.collection.objects.link(o)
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
        mod.width=w;mod.segments=5;mod.harden_normals=True
        n=o.modifiers.new('Reflets','WEIGHTED_NORMAL');n.keep_sharp=True
    return o

def ball(parent,p,s,c,r=(0,0,0)):
    size=(s,s,s) if isinstance(s,(float,int)) else s
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48 if max(size)>.19 else 24,ring_count=32 if max(size)>.19 else 16)
    o=bpy.context.object
    for v in o.data.vertices:
        v.co.x*=size[0];v.co.y*=size[1];v.co.z*=size[2]
    for f in o.data.polygons:f.use_smooth=True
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
gold=material('ffb730',.27,.46,.32)
shine=material('fffdf4',.16,0,.24,.92)
porcelain=material('fff5de',.32)
navy='30254c'
rose='ff678e'
red='ff4355'
cream='fff4d2'

def eye(parent,x,y,z,size,color='19b0b4',look=0,brows=False,lash=False):
    g=group(parent,(x,y,z),(-4,0,look))
    g.scale=(size,)*3
    if lash:
        for a in [42,68,101,125]:
            dx,dz=cos(radians(a)),sin(radians(a))
            tube(g,[(dx*.72,-.34,dz*.82),(dx*.96,-.45,dz*1.1),(dx*1.16,-.5,dz*1.26,.78)],.068,ink,True)
    ball(g,(0,0,0),(.96,.72,1.045),porcelain)
    iris=group(g,(.03,-.57,.015),(-1,0,2))
    ball(iris,(0,0,0),(.675,.276,.764),ink)
    ball(iris,(0,-.045,0),(.62,.262,.710),material(color,.26,.12,.17))
    ball(iris,(0,-.114,.062),(.532,.241,.598),material('141029',.16,.06,.36))
    ball(iris,(-.23,-.332,.357),(.156,.045,.171),shine,(-14,0,-12))
    ball(iris,(.249,-.324,-.11),(.071,.032,.078),shine)
    if brows:
        sign=1 if x>=0 else -1
        tube(g,[(-.39*sign,-.05,1.07,.6),(0,-.08,1.24),(.46*sign,.1,1.19,.6)],.095,ink,True)

def smile(head,z,w,h,kind=0):
    dark=material('451531',.58,0,.01)
    def line(x):return z+.13*x*x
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
    patch(-1,1,line,border,dark,.026)
    patch(-.68,.68,lambda x:border(x)+h*.42*(1-(x/.68)**2)**.78,border,material('ff6282',.44,0,0),.044)
    if kind==0:
        patch(-.81,.81,line,lambda x:line(x)-.27*h*(1-(x/.81)**2)**.4,porcelain,.052)
    if kind==2:
        for sign in [-1,1]:
            x=sign*.38
            box(head,(x*w,y(x,line(x))-.043,line(x)-.064),(.19,.084,.162),porcelain,.042,(11,sign*-12,sign*9))
    for x in [-1,1]:
        ball(head,(x*w,y(x,line(x))-.023,line(x)),.047,dark)

def cap(head,hue,trim,band):
    c=group(head,(-.28,-.04,4.60),(0,-12,-15))
    lathe(c,(0,0,0),[(.15,-.09),(.99,-.08),(1.2,-.04),(1.21,.1),(1.16,.54),(.98,.85),(.53,1.11),(.16,1.16),(.01,1.16)],hue,ratio=.96)
    ring(c,(0,0,.01),1.16,.052,band,s=(1,.97,1))
    ball(c,(0,-.93,.038),(1.38,1.03,.115),band)
    ball(c,(0,-.94,.09),(1.36,1.01,.094),hue)
    cyl(c,(0,0,1.181),.15,.095,trim,.04)
    for s in [-1,1]:
        tube(c,[(0,0,1.18),(s*.38,-.565,.97),(s*.615,-.89,.61),(s*.697,-.93,.16)],.016,band)
    ball(c,(0,-1.007,.596),(.37,.065,.37),trim,(-25,0,0))
    star(c,(0,-1.085,.64),.271,band,(-25,0,0))

def antenna(head,s,skin,end,z=5.28,x=2.00):
    tube(head,[(s*.99,.03,4.10,1.4),(s*1.67,.02,4.56),(s*x,-.05,z,.76)],.115,skin)
    ball(head,(s*x,-.05,z),.232,material(end,.26,0,.42,.09))

def ear(head,s,skin,pink):
    g=group(head,(s*1.97,-.03,3.32),(0,s*60,0))
    ball(g,(0,0,0),(.417,.306,.649),skin)
    ball(g,(0,-.238,.09),(.244,.081,.41),pink)

def bow(parent,p,col):
    g=group(parent,p,(0,-4,0))
    for s in [-1,1]:
        ball(g,(s*.286,.04,0),(.306,.14,.245),col,(0,0,-s*14))
        ball(g,(s*.29,.034,-.108),(.263,.126,.159),col,(0,0,-s*14))
    ball(g,(0,-.078,0),(.175,.137,.178),col)

def shirt(root,cloth,trim,tie,style):
    ball(root,(0,.02,.558),(1.47,.96,1.63),cloth)
    ball(root,(0,-.809,.84),(.632,.197,1.114),cream)
    for side in (-1,1):
        s=side
        ball(root,(s*.955,-.51,.714),(.562,.362,1.035),cloth,(0,-s*12,0))
        ball(root,(s*.60,-.877,.97),(.222,.119,.841),trim,(0,s*22,s*19))
        if style in (0,1):
            box(root,(s*.356,-.93,1.408),(.601,.112,.522),cream,.055,(0,s*38,0))
    if style in (0,1):star(root,(.93,-.957,.844),.168,gold,(0,13,16))
    if style==0:bow(root,(0,-1.128,1.15),tie)
    if style==1:
        box(root,(0,-1.06,1.19),(.335,.147,.311),tie,.063,(0,45,0))
        ball(root,(0,-1.028,.585),(.217,.138,.604),tie)
        tube(root,[(-.17,-1.14,.582),(0,-1.173,.66),(.17,-1.14,.74)],.036,gold)
    if style==2:
        ball(root,(0,-.894,1.33),(1.05,.34,.335),tie)
        ball(root,(.61,-1.03,.888),(.272,.168,.67),tie,(0,-17,0))
        star(root,(-.92,-.94,.77),.194,gold,(0,6,-14))
    if style==3:
        ball(root,(0,-.852,.772),(.93,.257,.6),trim)
        ring(root,(0,-.1,1.57),.88,.18,cream)
        for s in [-1,1]:
            box(root,(s*.64,-.982,1.12),(.25,.187,1),trim,.066,(0,s*8,0))
            ball(root,(s*.61,-1.113,1.02),(.10,.033,.1),gold)
        star(root,(0,-1.152,.794),.247,tie)

def arms(root,skin,cloth,style=0):
    # Main droite au pupitre, main gauche levée.
    tube(root,[(1.01,.02,1.29),(1.52,-.13,1.08),(1.76,-.665,.73),(1.64,-.91,.083)],.415,cloth,True)
    tube(root,[(-.98,.02,1.25),(-1.6,-.105,.82),(-1.973,-.35,.725),(-2.282,-.67,1.42)],.396,cloth,True)
    ring(root,(-2.282,-.684,1.56),.299,.106,cream,(14,-12,0))
    tube(root,[(-2.29,-.69,1.43),(-2.35,-.73,1.98)],.259,skin,True)
    g=group(root,(-2.345,-.8,2.102),(4,-11,0))
    ball(g,(0,0,0),(.461,.31,.544),skin)
    if style==0:
        for px,h,a in [(-.30,.72,-.16),(-.012,.925,-.024),(.25,.752,.157)]:
            tube(g,[(px*.79,-.025,.18,1.07),(px+a,-.01,h,.90)],.17,skin,True)
        tube(g,[(.245,-.04,-.03),(.474,-.156,.116),(.645,-.19,.201,.85)],.177,skin,True)
    elif style==1:
        for px,h,a in [(-.19,1.01,-.208),(.12,1.02,.246)]:
            tube(g,[(px*.76,0,.201),(px+a,0,h,.92)],.174,skin,True)
        ball(g,(-.27,-.203,.144),(.195,.161,.28),skin)
        tube(g,[(.36,-.016,-.05),(.315,-.2,.15),(.105,-.30,.25,.89)],.176,skin,True)
    else:
        for z in (-.22,.047,.298):ball(g,(.095,-.19,z),(.409,.199,.151),skin)
        tube(g,[(-.172,.02,.035),(-.277,-.022,.5),(-.222,-.04,.916,.885)],.201,skin,True)

def base(root,i,palette):
    global headwidth,headheight
    skin,tone,cheek,cloth,trim,tie,iris=palette
    headwidth=[1.93,1.97,1.76,1.98,1.86,1.822,1.792,1.92,1.932,1.905,1.914,1.964][i]
    headheight=[1.603,1.59,1.674,1.54,1.61,1.57,1.61,1.593,1.469,1.635,1.622,1.54][i]
    head=group(root,(0,0,0),(0,0,5))
    ball(head,(0,0,3.52),(headwidth,1.575,headheight),skin)
    for s in [-1,1]:
        for x,z,d in [(1.449,3.083,.112),(1.569,3.301,.072),(1.274,2.985,.069)]:
            y=-1.574*sqrt(1-(x/headwidth)**2-((z-3.52)/headheight)**2)
            ball(head,(s*x,y,z),(d,d*.51,d),cheek,(0,0,s*43))
    shirt(root,cloth,trim,tie,[1,0,2,3,1,2,0,3,2,0,3,0][i])
    arms(root,skin,cloth,[0,1,2,0,1,2,0,1,2,0,1,0][i])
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
    for j in range(3):box(root,(-.296+j*.208,-1.108,.705),(.145,.044,.121),[trim,navy,tie][j],.022)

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
        antenna(h,s,skin,tone,5.008,1.782)
        star(h,(s*1.808,-.303,5.016),.37,gold,(0,s*15,0))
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
        for j in range(2):
            z=2.949+j*.166
            tube(h,[(s*1.174,-1.135,z),(s*1.696,-1.124,z+j*.111-.094),(s*2.045,-1,z+j*.161-.13,.5)],.044,navy,True)
        tube(h,[(0,-1.524,2.964),(.272*s,-1.425,2.817),(.513*s,-1.388,2.974)],.048,ink,True)
    ball(h,(0,-1.532,3.022),(.185,.103,.119),tone)
    g=group(h,(-.295,-.211,4.985),(0,-13,-6))
    cyl(g,(0,0,0),1.043,.252,navy,.088)
    ball(g,(0,0,.225),(1.392,1.091,.414),tie)
    tube(g,[(0,0,.566),(-.085,0,.799)],.083,tie,True)
    for j in range(3):ball(root,(-.371+j*.281,-1.096,.76+.147*sin(j*4)),(.067,.041,.086),[tone,tie,'fff038'][j])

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
        ball(g,(.697*s,-1.688,.216),(.262,.103,.487),light)
        for j in range(3):
            box(g,(s*(.878+.116*j),-1.691,-.309),(.066,.081,.224),rose,.032,(0,20,0))
        box(g,(s*.988,-.69,1.391),(.368,.22,.186),trim,.052)
    tube(g,[(-.461,-1.709,-.394),(0,-1.727,-.589),(.461,-1.709,-.394)],.071,light,True)
    cyl(g,(0,0,1.683),.074,.588,navy)
    cyl(g,(0,0,1.522),.238,.154,tone)
    ball(g,(0,0,2.062),.254,tie)

def lune(root,i,pal):
    skin,tone,cheek,cloth,trim,tie,iris=pal
    h=base(root,i,pal)
    for s in [-1,1]:
        g=group(h,(s*1.185,.198,5.028),(0,s*27,0))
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
    ball(h,(0,-1.094,5.132),(.139,.086,.213),tie)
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
def render(key):
    sc.render.filepath=str(args.output.resolve()/(key+('.png' if args.png else '.webp')))
    bpy.ops.render.render(write_still=True)

for i,(key,build,pal) in enumerate(cast):
    if args.only and key not in args.only.split(','):continue
    print('Création de',key,flush=True)
    frame()
    root=group(r=(0,0,args.angle))
    build(root,i,pal)
    render(key)
    bpy.data.batch_remove([x for x in sc.objects if x.type not in ('LIGHT','CAMERA')])
    bpy.data.orphans_purge(do_recursive=True)

# Un pupitre par côté. Le nom du joueur est ajouté dans le jeu.
for key,strip,neon in [('aqua','1388c7','35f9e3'),('rose','d13081','ff6dac')]:
    if args.only and key not in args.only.split(','):continue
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
