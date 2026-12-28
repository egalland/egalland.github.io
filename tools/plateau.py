"""Volumes du plateau orbital de Green Room • Blender 4.5, Cycles.
Exemple : blender -b --factory-startup --python tools/plateau.py -- --part logo --shape work/forme.json
"""
import sys, bpy, bmesh, json, math, argparse, random
from math import sin, cos, pi, tau, sqrt, radians, atan2
from mathutils import Vector
from pathlib import Path

opt=argparse.ArgumentParser()
opt.add_argument('--output',type=Path,default=Path('public/studio'))
opt.add_argument('--part',required=True)
opt.add_argument('--shape',type=Path,default=Path('work/forme.json'))
opt.add_argument('--width',type=int,default=1280)
opt.add_argument('--samples',type=int,default=20)
opt.add_argument('--png',action='store_true')
opt.add_argument('--cpu',action='store_true')
opt.add_argument('--save',type=Path)
opt.add_argument('--save-only',action='store_true')
opt.add_argument('--frames',type=int,default=1)
opt.add_argument('--phase',type=float,default=0)
args=opt.parse_args(sys.argv[sys.argv.index('--')+1:])
folder=args.output.resolve()
folder.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
if not args.cpu:
    addon=bpy.context.preferences.addons['cycles'].preferences
    for kind in ['OPTIX','CUDA','METAL','HIP']:
        try:
            addon.compute_device_type=kind
            addon.refresh_devices()
            if any(d.type==kind for d in addon.devices):
                for d in addon.devices:d.use=(d.type==kind)
                sc.cycles.device='GPU'
                if kind=='OPTIX':sc.cycles.denoiser='OPTIX'
                break
        except (TypeError,RuntimeError):
            continue
sc.cycles.use_denoising=True
sc.cycles.samples=args.samples
sc.cycles.max_bounces=6
sc.cycles.diffuse_bounces=2
sc.cycles.glossy_bounces=4
sc.cycles.transparent_max_bounces=5
sc.cycles.sample_clamp_indirect=7
sc.render.use_persistent_data=True
sc.render.threads_mode='FIXED'
sc.render.threads=6
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG' if args.png else 'WEBP'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.color_depth='8'
sc.render.image_settings.quality=94
sc.render.image_settings.compression=11
sc.render.film_transparent=True
sc.view_settings.view_transform='Khronos PBR Neutral'
sc.view_settings.exposure=-.44
sc.world=bpy.data.worlds.new('Dôme')
sc.world.use_nodes=True
sky=sc.world.node_tree.nodes['Background']
sky.inputs[0].default_value=(.24,.39,.73,1)
sky.inputs[1].default_value=.31
link=sc.collection.objects.link
cam=bpy.data.objects.new('Caméra',bpy.data.cameras.new('Objectif'))
link(cam)
sc.camera=cam

def aim(o,pos,target=(0,0,0)):
    o.location=pos
    o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    return o

def shot(dim,ratio,pos=(0,-22,0),target=(0,0,0),lens=0):
    sc.render.resolution_x=args.width
    sc.render.resolution_y=round(args.width*ratio)
    cam.data.sensor_fit='HORIZONTAL'
    if lens:
        cam.data.type='PERSP'
        cam.data.lens=lens
    else:
        cam.data.type='ORTHO'
        cam.data.ortho_scale=dim
    aim(cam,pos,target)

def rgba(code):
    return [((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in
            [int(code[j:j+2],16)/255 for j in (0,2,4)]]+[1]

def light(pos,energy,w,h,color='ffffff',target=(0,0,0),name='Boîte à lumière',roll=0):
    o=bpy.data.objects.new(name,bpy.data.lights.new(name,'AREA'))
    link(o)
    o.data.shape='RECTANGLE'
    o.data.energy=energy
    o.data.size=w;o.data.size_y=h
    o.data.color=rgba(color)[:3]
    aim(o,pos,target)
    o.rotation_euler.rotate_axis('Z',radians(roll))
    return o

library={}
def mat(code,rough=.3,metal=.12,coat=.19,glow=0):
    key=(code,rough,metal,coat,glow)
    if key in library:return library[key]
    m=bpy.data.materials.new('Studio • '+code)
    m.use_nodes=True
    v=rgba(code)
    m.diffuse_color=v
    s=m.node_tree.nodes['Principled BSDF']
    for prop,value in [('Base Color',v),('Metallic',metal),('Roughness',rough),
                       ('Coat Weight',coat),('Coat Roughness',.157),('Emission Color',v),('Emission Strength',glow)]:
        s.inputs[prop].default_value=value
    library[key]=m
    return m

def led(code,amt=2):
    return mat(code,.23,.12,.19,amt)

def grad(name,stops,metal=.27,rough=.22,glow=.03,axis='Z'):
    m=mat(stops[0][1],rough,metal,.29,glow).copy()
    m.name=name
    m.diffuse_color=rgba(stops[len(stops)//2][1])
    tree=m.node_tree
    sh=tree.nodes['Principled BSDF']
    tex=tree.nodes.new('ShaderNodeTexCoord')
    xyz=tree.nodes.new('ShaderNodeSeparateXYZ')
    ramp=tree.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation='LINEAR'
    while len(ramp.color_ramp.elements)>1:ramp.color_ramp.elements.remove(ramp.color_ramp.elements[-1])
    for i,(v,c) in enumerate(stops):
        el=ramp.color_ramp.elements.new(v) if i else ramp.color_ramp.elements[0]
        el.position=v
        el.color=rgba(c)
    tree.links.new(tex.outputs['Generated'],xyz.inputs[0])
    tree.links.new(xyz.outputs[axis],ramp.inputs['Fac'])
    tree.links.new(ramp.outputs[0],sh.inputs['Base Color'])
    tree.links.new(ramp.outputs[0],sh.inputs['Emission Color'])
    return m

def obj(name,data=None,paint=None,p=(0,0,0),r=(0,0,0),root=None):
    o=bpy.data.objects.new(name,data)
    link(o);o.parent=root;o.location=p
    o.rotation_euler=tuple(radians(a) for a in r)
    if paint:
        data.materials.append(mat(paint) if isinstance(paint,str) else paint)
    return o

def mesh(name,vs,fs,c,p=(0,0,0),r=(0,0,0),root=None,bevel=0,smooth=False):
    me=bpy.data.meshes.new(name)
    me.from_pydata(vs,[],fs)
    me.update()
    o=obj(name,me,c,p,r,root)
    if smooth:
        for f in me.polygons:f.use_smooth=True
    if bevel:
        b=o.modifiers.new('Chanfrein','BEVEL')
        b.width=bevel;b.segments=4;b.harden_normals=True
        b.limit_method='ANGLE';b.angle_limit=radians(27)
        n=o.modifiers.new('Normales de surface','WEIGHTED_NORMAL');n.keep_sharp=True
    return o

def cube(name,p,size,c,bevel=0,r=(0,0,0),root=None):
    x,y,z=[k*.5 for k in size]
    vs=[(a,b,h) for h in (-z,z) for a,b in [(-x,-y),(x,-y),(x,y),(-x,y)]]
    fs=[(0,3,2,1),(4,5,6,7)]+[(k,(k+1)%4,(k+1)%4+4,k+4) for k in range(4)]
    return mesh(name,vs,fs,c,p,r,root,bevel)

def cylinder(name,p,rad,h,c,bevel=.015,r=(0,0,0),root=None,top=None,n=88):
    vs=[(l*cos(tau*i/n),l*sin(tau*i/n),z) for l,z in [(rad,-h/2),(rad if top is None else top,h/2)] for i in range(n)]
    fs=[list(reversed(range(n))),list(range(n,n*2))]+[(i,(i+1)%n,n+(i+1)%n,i+n) for i in range(n)]
    o=mesh(name,vs,fs,c,p,r,root,bevel)
    for f in o.data.polygons[2:]:f.use_smooth=True
    return o

def orb(name,p,s,c,r=(0,0,0),root=None,n=42):
    me=bpy.data.meshes.new(name)
    bm=bmesh.new()
    bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=n//2,radius=1)
    bm.to_mesh(me);bm.free()
    for f in me.polygons:f.use_smooth=True
    o=obj(name,me,c,p,r,root)
    o.scale=s if isinstance(s,tuple) else (s,s,s)
    return o

def wire(name,ps,w,c,root=None,loop=False):
    cr=bpy.data.curves.new(name,'CURVE')
    cr.dimensions='3D';cr.bevel_depth=w;cr.bevel_resolution=4
    cr.resolution_u=4;cr.use_fill_caps=True
    line=cr.splines.new('POLY')
    line.points.add(len(ps)-1)
    for pt,xyz in zip(line.points,ps):
        pt.co=(*xyz[:3],1)
        if len(xyz)==4:pt.radius=xyz[3]
    line.use_cyclic_u=loop
    return obj(name,cr,c,root=root)

def ring(name,p,rad,w,c,r=(0,0,0),root=None,n=112):
    o=wire(name,[(rad*cos(tau*i/n),rad*sin(tau*i/n),0) for i in range(n)],w,c,root,True)
    o.location=p;o.rotation_euler=tuple(radians(t) for t in r)
    return o

def relief(name,contours,p,depth,bevel,c,root=None,unit=1):
    # Polygones dans le plan de la façade. Les trous sont des courbes fermées.
    cr=bpy.data.curves.new(name,'CURVE')
    cr.dimensions='2D';cr.fill_mode='BOTH'
    cr.extrude=depth/2;cr.bevel_depth=bevel;cr.bevel_resolution=4
    for pts in contours:
        edge=cr.splines.new('POLY')
        edge.points.add(len(pts)-1)
        for q,(x,z) in zip(edge.points,pts):q.co=(x*unit,z*unit,0,1)
        edge.use_cyclic_u=True
    return obj(name,cr,c,p,(90,0,0),root)

alloy=mat('8d9bc9',.18,.86,.27)
steel=mat('3c5689',.23,.8,.33)
shell=mat('1a294c',.29,.62,.27)
ink=mat('090f24',.31,.45,.17)
glass=mat('081732',.22,.31,.38)
rubber=mat('080d1a',.51,.1,.07)
pearl=mat('e1efff',.19,.64,.34)

def spark(name,x,y,z,w,c,root,angle=0):
    path=[(cos(tau*i/8)*w*(.27 if i%2 else 1),sin(tau*i/8)*w*(.28 if i%2 else 1)*1.23) for i in range(8)]
    o=relief(name,[path],(x,y,z),.075,w*.054,c,root)
    o.rotation_euler.y=radians(angle)
    return o

def logo():
    shape=json.loads(args.shape.read_text(encoding='utf-8'))
    shot(7.83,.512,(-3.2,-20,-7.42),(0,0,.063))
    root=obj('Green Room')
    neon=led('5bfef8',1.72)
    plasma=led('b3fc22',1.4)
    lilac=led('9770ff',1.3)
    amethyst=mat('4e2eb7',.18,.56,.35)
    jade=mat('097954',.17,.54,.29)
    back=shape['back']
    def band(index,y,thick,bevel,c):
        return relief('Contour',back[index],(0,y,0),thick,bevel,c,root,.01)
    band(0,.32,.28,.046,ink)
    band(1,.145,.116,.044,amethyst)
    band(2,-.028,.018,.024,mat("64ccff",.17,.54,.42,.18))
    band(3,-.041,.083,.045,ink)
    lime=grad('Pomme électrique',[(0,'00b675'),(.16,'33e83b'),(.39,'86ff09'),(.57,'a8ff02'),(.91,'d4ff46'),(1,'f4ff92')],.27,.23,.171,'Y')
    snow=grad('Glace',[(0,'2761bd'),(.10,'578afb'),(.33,'bbebff'),(.435,'f0fffc'),(.46,'78aaee'),(.64,'cae9ff'),(.85,'ffffff'),(1,'f4fff8')],.34,.19,.285,'Y')
    for index,(wider,body,inset,inner) in enumerate(shape['glyphs']):
        high=index<5
        col=jade if high else mat('2c46bd',.24,.72,.24)
        lightedge=mat('c9ff57',.19,.47,.29,.12) if high else pearl
        def rim(name,outline,y,d,b,c):
            return relief(name+' '+str(index+1),outline,(0,y,0),d,b,c,root,.01)
        rim('Ombre',wider,-.122,.179,.012,ink)
        rim('Tranche',body,-.229,.298,.021,col)
        rim('Filet',body,-.364,.026,.008,plasma if high else neon)
        rim('Couronne',inset,-.405,.062,.025,lightedge)
        rim('Émail',inner,-.455,.029,.037,lime if high else snow)
    def orbit(w,h,angle,depth,start,end,rad,paint,off=.0):
        points=[]
        s=sin(radians(angle));c=cos(radians(angle))
        for i in range(225):
            u=i/224;t=radians(start+(end-start)*u)
            a=w*cos(t);b=h*sin(t)
            points.append((a*c-b*s,.48+depth*sin(t),a*s+b*c+off,(sin(u*pi)**.48+.034)))
        return wire('Traînée de la comète',points,rad,paint,root)
    orbit(3.75,.9,17,.51,-217,60,.072,amethyst)
    orbit(3.65,.785,17,.38,-236,50,.047,neon)
    orbit(3.54,.764,17,.3,-201,11,.027,plasma)
    orbit(3.56,.757,17,.32,16,136,.052,lilac)
    for sign in (-1,1):
        wire('Récepteur',[(sign*.19,.067,1.386),(sign*.316,.123,1.65),(sign*.426,.148,1.76+sign*.026)],.046,steel,root)
        orb('Noyau',(sign*.426,.148,1.76+sign*.026),.121,amethyst,root=root)
        orb('Diode',(sign*.426,.038,1.76+sign*.026),.096,plasma,root=root)
    spark('Nova',3.24,-.48,1.25,.218,plasma,root,-10)
    spark('Éclat',3.24,-.555,1.25,.123,led('ffffed',2),root,-10)
    spark('Pulsar',-3.27,-.21,-.61,.155,neon,root,-11)
    spark('Binaire',-3.14,-.27,.81,.097,lilac,root,-7)
    spark('Reflet',2.92,-.34,-.67,.071,neon,root,-15)
    light((-5.1,-3,3.8),475,1,5.1,'d7faff',roll=10)
    light((4.8,-3.15,-3.6),338,1.2,5.8,'86bdff',roll=-30)
    light((1.7,-.99,5.2),763,4.52,1.37,'efffc2')
    light((-.73,-2.61,-4.5),270,3.47,1.51,'80aaff')
    light((4.5,1.9,1.1),511,1.1,2.4,'ff80cf')
    light((-4,1.6,-2.3),479,2.1,1.5,'3df6ff')
    light((-.4,-6.84,1.87),181,5.6,4.2,'fffefa')
    glint=light((-6,-3.5,1),145,.66,4.2,'ffffff',name='Balayage',roll=-19)
    def pose(t):
        wave=math.sin(t*tau)
        root.rotation_euler=(radians(wave*1.58),radians(-2.5-.7*wave),radians(2.4*wave))
        power=max(0,cos((t-.18)*tau))**7+.56*max(0,cos((t-.367)*tau))**16
        root.scale=(1+.044*power,)*3
        glint.data.energy=805*max(0,cos((t-.28)*tau))**3
        aim(glint,(-6+12*min(1,max(0,(t-.076)/.435)),-4.6,-.67))
        glint.rotation_euler.rotate_axis('Z',radians(-25))
        for c,base in [(neon,1.72),(plasma,1.4),(lilac,1.3)]:
            c.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=base+power*2.7
    if args.save:
        # Monter une scène autonome de 2,8 s qu’on peut ouvrir et animer sans
        # installer Shapely dans Blender. L’image 57 raccorde sur l’image 1.
        sc.render.fps=20
        sc.render.fps_base=1
        sc.frame_start=1
        sc.frame_end=56
        sc.render.filepath='//rendus/Green-Room-'
        sc.name='Green Room • Pulsation'
        for frame in range(1,58):
            pose(((frame-1)/56+args.phase)%1)
            for item,key in [(root,'rotation_euler'),(root,'scale'),(glint,'location'),
                             (glint,'rotation_euler'),(glint.data,'energy')]:
                item.keyframe_insert(data_path=key,frame=frame)
            for color in [neon,plasma,lilac]:
                socket=color.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
                socket.keyframe_insert(data_path='default_value',frame=frame)
        for frame,name in [(1,'Début'),(11,'Impulsion'),(17,'Balayage'),(22,'Écho')]:
            sc.timeline_markers.new(name,frame=frame)
        for screen in bpy.data.screens:
            for area in screen.areas:
                if area.type=='VIEW_3D':
                    view=area.spaces.active
                    view.region_3d.view_perspective='CAMERA'
                    view.region_3d.view_camera_zoom=14
                    view.overlay.show_overlays=False
                    view.shading.color_type='MATERIAL'
        sc.frame_set(1)
        bpy.context.view_layer.objects.active=root
        root.select_set(True)
    return pose

def palette(cool):
    return (('5bffff','10bdeb','166193','4868fd','abf9ff') if cool
            else ('ff8ae8','ff34a2','9b2368','b447ff','ffcdf9'))

def softboxes():
    light((-3.9,-4.8,5.3),620,4.7,1.9,'cbe2ff',roll=-28)
    light((4.1,-3.2,3.8),460,1.25,4.1,'fff4de',roll=22)
    light((-3.9,1,1.2),690,1,3.6,'32cbff')
    light((3,.96,2.4),534,1.38,4.6,'fc53e6')
    light((0,-2.61,-4.2),157,2.2,1.31,'807aff')

def lamp():
    cool=args.part=='cyan'
    luminous,trim,col,deep,ice=palette(cool)
    outer=mat(col,.245,.47,.35)
    lacquer=mat(trim,.18,.64,.27)
    neon=led(luminous,1.55)
    spot=led(ice,4)
    lens=led('fdffff',7)
    shot(4.2,1)
    softboxes()
    # Pivot central. L'optique est inclinée vers le public à l'intérieur du fût.
    head=obj('Corps mobile',r=(-34,0,0))
    def disc(z,rad,h,c,b=.026,top=None):
        return cylinder('Groupe optique',(0,0,z),rad,h,c,b,root=head,top=top)
    disc(.69,.78,.39,ink,.12,.59)
    for i in range(5):disc(.37+.106*i,.87-.021*i,.059,steel,.016)
    disc(-.013,.84,.83,shell,.087)
    disc(.245,.861,.107,outer)
    disc(.285,.884,.043,neon,.014)
    disc(-.328,.94,.18,ink)
    disc(-.492,1.045,.24,alloy,.043,.94)
    disc(-.602,1.061,.12,lacquer)
    disc(-.685,1.075,.076,neon,.018)
    disc(-.84,1.105,.28,ink,.045,1.077)
    for i in range(34):
        a=tau*i/34
        cube('Ailette',(1.073*sin(a),-1.073*cos(a),-.855),(.078,.105,.191),
             steel,.02,(0,0,360*i/34),head)
    disc(-1.06,1.143,.21,outer,.051)
    disc(-1.15,1.18,.117,alloy,.035)
    disc(-1.239,1.166,.152,glass,.042)
    ring('Guide lumineux',(0,0,-1.276),1.032,.046,neon,root=head)
    disc(-1.301,.969,.091,ink)
    for i in range(9):
        a=tau*i/9
        x,y=.726*sin(a),.726*cos(a)
        cylinder('Alvéole',(x,y,-1.329),.203,.05,lacquer,.022,root=head)
        orb('Lentille',(x,y,-1.345),(.177,.177,.054),spot,root=head)
    disc(-1.358,.512,.15,outer)
    ring('Verre',(0,0,-1.433),.468,.028,neon,root=head)
    orb('Fresnel',(0,0,-1.447),(.436,.436,.118),lens,root=head)
    for d in (-1,1):
        cube('Flanc',(d*.715,0,.112),(.381,.847,.835),shell,.143,root=head)
        for k in range(3):
            cube('Rainure',(d*.759,-.44,-.055+.153*k),(.262,.055,.049),lacquer,.022,root=head)
    # Disque de la rotule, normal au plan de l'écran.
    for y,rad,d,c in [(-.777,.43,.28,ink),(-.92,.354,.134,alloy),(-1,.314,.105,shell),(-1.065,.205,.048,neon),(-1.094,.143,.044,ink),(-1.126,.074,.057,alloy)]:
        cylinder('Axe',(0,y,0),rad,d,c,.021,(90,0,0))
    light((0,-3,-1.9),47,4,.63,luminous)
    # La plongée varie sur 20 degrés. Chaque image recalcule les réflexions
    # du métal. La rotation autour du second axe reste pilotée par le jeu.
    def tilt(t):
        if args.frames>1:
            head.rotation_euler.x=radians(-24-20*t*args.frames/(args.frames-1))
    return tilt

def support():
    shot(4.2,1)
    softboxes()
    cube('Fixation',(0,.72,1.91),(1.72,.84,.73),ink,.11)
    cylinder('Platine',(0,.68,1.687),.87,.27,steel,.08)
    cylinder('LED de présence',(0,.68,1.583),.791,.138,led('817cfc',1.31))
    cylinder('Moteur',(0,.68,1.38),.63,.32,ink,.06)
    cube('Fourche',(0,.68,.728),(1.1,.64,1.224),steel,.14)
    for d in (-1,1):
        cube('Nervure',(d*.431,.28,.737),(.136,.17,1.156),alloy,.04)
    cylinder('Attache',(0,.927,0),.49,.39,ink,.042,(90,0,0))

def desk():
    # En jeu, la même console est rendue au repos et en butée pour chaque
    # couleur. La lumière se reflète dans le verre et sur la carrosserie.
    live='-' in args.part
    state=args.part.split('-')[-1]
    down=args.part.startswith('down-')
    cool=state=='aqua'
    luminous,trim,col,deep,ice=palette(cool)
    if state=='green':luminous,trim,col,ice='18ff64','0eed6a','05663c','aaffc8'
    if state=='red':luminous,trim,col,ice='ff1826','ff3021','a60922','ffd0bd'
    outer=mat(col,.243,.64,.27)
    lacquer=mat(trim,.18,.5,.21)
    neon=led(luminous,1.74)
    gleam=led(ice,2.52)
    screen=grad('Verre sérigraphié',[(0,'0b1830'),(.6,'071024'),(.71,'0f1f3a'),(1,'162651')],.13,.37,.09,'Y')
    shot(6.42,.552,(0,-24,3.18))
    softboxes()
    # L'embase elliptique et la colonne portent deux consoles concentriques.
    for z,rad,h,c,top in [
        (-1.463,2.35,.17,ink,2.34),(-1.356,2.34,.097,outer,2.29),
        (-1.28,2.273,.089,neon,2.192),(-1.196,2.20,.135,steel,2.08),
        (-1.104,1.979,.078,glass,1.876),(-1.06,1.742,.23,outer,1.62)]:
        o=cylinder('Embase',(0,0,z),rad,h,c,.038,top=top)
        o.scale.y=.57
    cube('Colonne',(0,.087,-.92),(3.25,1.51,.71),shell,.15)
    for k in range(13):
        cube('Témoin',(k*.125-.75,-.716,-.982),(.062,.04,.109),neon if k not in (0,12) else steel,.012)
    def frame(name,y,z,w0,w1,h,corner,depth,c,bev):
        a,b,v=w0/2,w1/2,h/2
        k=corner
        points=[(-a+k,-v),(a-k,-v),(a+.36*k,-v+k),(b-.36*k,v-k),(b-k,v),
                (-b+k,v),(-b+.36*k,v-k),(-a-.36*k,-v+k)]
        return relief(name,[points],(0,y,z),depth,bev,c)
    frame('Carrosserie',.02,-.09,4.95,6.12,1.53,.145,1.89,shell,.069)
    frame('Soubassement',-.206,-.172,4.625,5.694,1.505,.139,1.67,outer,.061)
    frame('Liseré',-.445,-.138,4.536,5.572,1.397,.127,1.39,neon,.035)
    frame('Déflecteur',-.625,-.107,4.472,5.526,1.34,.136,1.14,ink,.062)
    frame('Moulure',-1.206,-.115,4.34,4.878,1.248,.101,.174,alloy,.042)
    frame('Cadre de verre',-1.316,-.111,4.245,4.772,1.166,.105,.112,outer,.037)
    frame('Liseré de verre',-1.385,-.107,4.089,4.65,1.014,.082,.04,neon,.022)
    frame('Afficheur',-1.421,-.106,3.958,4.534,.935,.081,.069,screen,.026)
    for side in (-1,1):
        for i in range(3):
            x=side*(2.45+i*.077)
            cube('Jauge',(x,-1.23,-.367+i*.221),(.194,.112,.099),gleam if i==2 else neon,.025,(0,side*11,0))
        cube('Renfort',(side*2.7,-.85,-.055),(.311,.713,1.046),steel,.077,(0,side*21,0))
        cube('Insert',(side*2.2,-.913,-.923),(.305,.17,.095),alloy,.036,(0,side*4,0))
    # Plan de travail, panneau de diodes et bouton à course courte.
    cube('Plan de travail',(0,0,.703),(6.072,2.406,.357),outer,.159)
    cube('Ceinture',(0,0,.795),(6.166,2.51,.19),neon,.092)
    cube('Lèvre',(0,0,.89),(6.168,2.513,.17),steel,.082)
    cube('Verre trempé',(0,0,.942),(5.925,2.298,.162),glass,.074)
    cube('Rail',(0,-1.23,.618),(5.708,.224,.251),ink,.108)
    for side in (-1,1):
        cube('Épaulière',(side*2.738,-.011,.806),(.479,2.437,.357),steel,.137)
        for k in range(4):
            cube('Diode',(side*(2.549-k*.196),-1.353,.618),(.127,.045,.086),neon,.021)
        cube('Reflet',(side*1.24,-1.343,.625),(1.016,.031,.029),outer,.011)
    x,y=1.255,-.264
    for z,rad,h,c,b in [(1.076,.742,.143,ink,.051),(1.137,.691,.136,alloy,.049),
                        (1.202,.639,.081,neon,.031),(1.24,.594,.111,rubber,.055)]:
        cylinder('Buzzer',(x,y,z),rad,h,c,b)
    if live:
        # Le centre de la calotte se projette à 69,55 % de la largeur.
        # La course de 0,216 est raccordée à la main dans studio.py.
        on=state in ('green','red')
        color=('0cff49' if state=='green' else 'ff0c0f') if on else 'ffac18'
        cap=mat(color,.165,.062,.5,.92 if on else .23)
        edge=led(color,2.4 if on else .53)
        cylinder('Contacteur',(x,y,1.104),.835,.15,ink,.058)
        cylinder('Frette',(x,y,1.153),.81,.131,alloy,.049)
        cylinder('Témoin du contact',(x,y,1.194),.805,.096,edge,.035)
        cylinder('Butée',(x,y,1.248),.764,.111,rubber,.051)
        z=1.485-(.216 if down else 0)
        cylinder('Poussoir',(x,y,z-.063),.675,.366,cap,.111)
        orb('Cabochon',(x,y,z+.056),(.659,.659,.133),cap)
        ring('Joint du bouton',(x,y,z-.121),.665,.017,edge)
        if on:
            light((x,-1.49,1.62),69,1.69,.251,color,target=(x,0,.92))
            light((0,-2.14,-1.46),64,4.1,.42,luminous,target=(0,0,-1.3))
    else:
        cap=mat('ff273f' if cool else 'ff9e14',.181,.065,.51,.245)
        cylinder('Poussoir',(x,y,1.351),.529,.29,cap,.119)
        orb('Cabochon',(x,y,1.429),(.501,.501,.13),cap)
    for i in range(3):
        cube('Curseur',(-1.92+i*.22,-.472,1.065),(.14,.377,.069),neon if i==1 else lacquer,.033)
    light((0,-3.3,1.91),80,3.41,.4,luminous,target=(0,0,-.55))

def haze():
    # Mélange optique des hautes lumières des enseignes, calculé hors ligne.
    sc.use_nodes=True
    tree=sc.node_tree
    tree.nodes.clear()
    src=tree.nodes.new('CompositorNodeRLayers')
    fog=tree.nodes.new('CompositorNodeGlare')
    fog.glare_type='FOG_GLOW';fog.quality='HIGH'
    for name,value in [('Threshold',.92),('Size',.48),('Strength',.86),('Saturation',1.22)]:
        fog.inputs[name].default_value=value
    out=tree.nodes.new('CompositorNodeComposite')
    tree.links.new(src.outputs['Image'],fog.inputs[0]);tree.links.new(fog.outputs[0],out.inputs[0])

def cosmos():
    # Verrière donnant sur une nébuleuse. Les étoiles sont des pointes émissives
    # de tailles différentes, derrière les rampes et non sur les candidats.
    m=bpy.data.materials.new('Voie lactée')
    m.use_nodes=True
    t=m.node_tree;t.nodes.clear()
    noise=t.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=2.7
    noise.inputs['Detail'].default_value=8.1
    noise.inputs['Roughness'].default_value=.63
    noise.inputs['Distortion'].default_value=.62
    coords=t.nodes.new('ShaderNodeTexCoord')
    ramp=t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation='EASE'
    for i,(value,col) in enumerate([(.24,'020617'),(.4,'0a1234'),(.52,'171c55'),(.59,'392579'),(.706,'2b67a0'),(.82,'397bc9')]):
        el=ramp.color_ramp.elements[i] if i<2 else ramp.color_ramp.elements.new(value)
        el.position=value;el.color=rgba(col)
    glow=t.nodes.new('ShaderNodeEmission')
    glow.inputs['Strength'].default_value=.69
    output=t.nodes.new('ShaderNodeOutputMaterial')
    for src,end in [(coords.outputs['Generated'],noise.inputs['Vector']),(noise.outputs['Fac'],ramp.inputs[0]),
                    (ramp.outputs[0],glow.inputs[0]),(glow.outputs[0],output.inputs[0])]:t.links.new(src,end)
    cube('Ciel',(0,16.51,6),(55,.03,25),m)
    rng=random.Random(9217)
    for k,color in enumerate(['736cff','42ccff','e19dff','ffffff']):
        vs=[];fs=[]
        for _ in range(260):
            x=rng.uniform(-21,21)
            z=rng.uniform(.25,16)
            y=rng.uniform(14,15.9)
            r=.005+.027*rng.random()**4
            if k==3:r*=.75
            a=len(vs)
            vs.extend((x+cos(tau*i/7)*r,y,z+sin(tau*i/7)*r) for i in range(7))
            fs.append([a+i for i in range(7)])
        mesh('Constellations',vs,fs,led(color,1.43+.4*k))

def shell_strip(name,fn,start,end,h1,h2,c,bevel=0,steps=42):
    # Le repère local fn(t, hauteur, profondeur) décrit la courbure d’une rampe.
    vs=[];fs=[]
    for i in range(steps+1):
        angle=radians(start+(end-start)*i/steps)
        for h,d in [(h1[0],h2[0]),(h1[1],h2[0]),(h1[1],h2[1]),(h1[0],h2[1])]:
            vs.append(fn(angle,h,d))
        if i:
            for j in range(4):
                a=(i-1)*4+j;b=(i-1)*4+(j+1)%4
                fs.append((a,b,b+4,a+4))
    fs.extend([(0,3,2,1),tuple(steps*4+k for k in range(4))])
    return mesh(name,vs,fs,c,bevel=bevel)

def arena():
    portrait=args.part=='vertical'
    shot(1,1.275 if portrait else .5625,(0,-16,3.12),(0,0,3.67 if portrait else 3.72),59 if portrait else 29)
    sx=.515 if portrait else 1
    sc.render.film_transparent=False
    sc.render.image_settings.color_mode='RGB'
    sc.view_settings.exposure=-.56
    sc.cycles.glossy_bounces=3
    sky.inputs[1].default_value=.087
    haze()
    cosmos()
    left=led('26cfff',3.24);right=led('ff4cb4',3.31)
    lilac=led('986bff',2.4);mint=led('80fff4',4.2)
    cold=led('6293fe',1.01)
    lil=mat('4e3baa',.28,.72,.28)
    dark=mat('101937',.38,.55,.23)
    space=mat('151d52',.31,.27,.11,.09)
    floor=mat('111534',.235,.71,.24)
    def arch(t,b,y):
        return ((12.3+b)*sin(t)*sx,7.88+y,1.02+(10.36+b)*cos(t))
    def wall(t,z,d):
        return ((13.62+d)*sin(t)*sx,-4.58+(13.62+d)*cos(t),z)
    def band(t,z,d):return ((11.8+d)*sin(t)*sx,-1.23+(11.8+d)*cos(t),z)
    def arc(fn,a,b,height,depth,c,bev=0,steps=104):
        return shell_strip('Rampe',fn,a,b,height,depth,c,bev,steps)
    # Grand hublot à cinq couronnes et courtes réglettes lumineuses.
    arc(arch,-98,98,(-1.22,1.88),(.2,1.35),shell,.09)
    arc(arch,-97,97,(-1.19,-1.01),(-.21,.35),lil,.033)
    arc(arch,-98,98,(-1.02,-.962),(-.22,.19),lilac)
    arc(arch,-98,98,(-.95,-.74),(-.24,.23),steel,.044)
    arc(arch,-98,98,(-.74,-.45),(-.12,.25),dark)
    arc(arch,-98,98,(-.45,-.04),(-.34,.29),lil,.065)
    arc(arch,-98,98,(-.045,.22),(-.2,.29),steel,.057)
    arc(arch,-98,98,(.22,.97),(-.01,.25),dark,.041)
    arc(arch,-98,98,(.97,1.24),(-.23,.32),steel,.028)
    arc(arch,-98,98,(1.27,1.32),(-.17,.23),cold)
    arc(arch,-98,98,(1.36,1.72),(.01,.37),ink,.09)
    for side,accent in [(-1,left),(1,right)]:
        def curve(a,b,h,d,c,bevel=0,n=52):
            arc(arch,a if side>0 else -b,b if side>0 else -a,h,d,c,bevel,n)
        curve(1.7,95,(-.4,-.115),(-.36,-.31),accent,.018)
        curve(1.2,96,(-1.43,-1.405),(-.01,.078),accent)
        curve(.6,96,(1,1.046),(-.25,-.2),accent)
        for i in range(14):
            angle=1.35+i*6.4
            curve(angle,angle+5.88,(.266,.955),(-.093,.052),space,.034,11)
            curve(angle+.56,angle+5.32,(.561,.782),(-.133,-.09),accent if i%4 else lilac,.022,10)
            if not i%3:curve(angle-.39,angle+.044,(-1.02,1.37),(-.435,.32),steel,.028,2)
            else:curve(angle-1.11,angle-.84,(-.75,-.49),(-.235,.26),cold,.008,2)
    # Gradins et bandeaux LED au-delà du plateau.
    arc(wall,-123,123,(-.19,1.42),(-.28,.16),space)
    for i in range(3):
        h=.27+i*.361
        arc(wall,-115,115,(h,h+.108),(-.34,-.29),steel,.017)
        arc(wall,-115,115,(h+.103,h+.144),(-.35,-.28),lilac if i==2 else cold)
    for side,accent in [(-1,left),(1,right)]:
        def half(fn,a,b,h,d,c,bevel=0,n=81):arc(fn,a if side>0 else -b,b if side>0 else -a,h,d,c,bevel,n)
        half(wall,2,125,(1.36,1.5),(-.42,.01),accent,.033)
        half(wall,46,129,(1.61,11),(.4,1.14),shell)
        for i in range(11):
            a=46+i*7.2
            half(wall,a,a+6.78,(2,11),(.01,.68),dark,.05,12)
            half(wall,a,a+1.6,(1.72,10.95),(-.27,.68),steel,.05,4)
            half(wall,a+.34,a+.61,(2.25,10.55),(-.3,-.24),accent,0,2)
            half(wall,a+4,a+6.24,(2.87,10.4),(-.044,.073),space,.03,4)
        for j in range(5):
            z=2.2+j*1.93
            half(wall,47,124,(z,z+.33),(-.72,.24),dark,.06)
            half(wall,47,124,(z+.17,z+.232),(-.766,-.68),accent,.023)
        # Points lumineux des gradins, en deux tailles et en cinq nuances.
        rng=random.Random(431+side)
        for row in range(6):
            h=1.726+row*.152
            pts=[];fs=[]
            for col in range(472):
                t=side*radians((col+.5)*.221+.058*row)
                if rng.random()<.54 or abs(t)<.41:continue
                rad=.018+rng.random()**4*.027
                start=len(pts)
                for k in range(6):
                    a=tau*k/6
                    pts.append(wall(t+cos(a)*rad/13.6/sx,h+sin(a)*rad,-.62))
                fs.append([start+k for k in range(6)])
            mesh('Voyants des gradins',pts,fs,[lilac,cold,accent][row%3])
    # Piste en verre fumé. Les diodes latérales et les rampes se reflètent
    # dans le sol à travers le vernis légèrement dépoli.
    cube('Sol',(0,-3.5,-.51),(65,46,.8),dark,.03)
    disk=cylinder('Plateau tournant',(0,-1.23,-.098),11.8,.196,floor,.04,n=256)
    disk.scale.x=sx
    for side,accent in [(-1,left),(1,right)]:
        def rim(a,b,dist,w,c,z=.014):
            arc(band,a if side>0 else -b,b if side>0 else -a,(-.02,z),(dist,dist+w),c,.002,132)
        rim(.5,178,0,.2,steel)
        rim(2.6,176,-1.2,.06,accent)
        rim(.5,178,-1.39,.025,cold)
        rim(.5,178,-2.36,.15,dark)
        rim(.5,178,-4.41,.4,steel)
        rim(.5,178,-4.39,.09,accent,.024)
        rim(.5,178,-4.09,.03,lilac,.024)
        rim(.5,178,-5.7,.025,cold)
        rim(.5,178,-8.7,.043,lilac)
        for k in range(24):
            t=side*radians(k*7.5)
            wire('Joint radial',[(r*sin(t)*sx,-1.23+r*cos(t),.007) for r in (3.12,10.38)],.006,lil)
            arc(band,side*(k*7.5+.7),side*(k*7.5+5.9),(-.01,.024),(-2.328,-2.257),accent,0,9)
    light((-7*sx,4,8),1350,7,3,'23abff',target=(-6*sx,0,0))
    light((7*sx,4,8),1100,7,3,'ff278d',target=(6*sx,0,0))
    light((0,5,11),1440,9,2,'703dfe',target=(0,0,0))
    light((0,-5,9),920,11,5,'5067ff',target=(0,6,3))
    light((0,3.8,.5),275,4,.9,'693fff',target=(0,4,6))
    for side,color in [(-1,'2bbfff'),(1,'ee34aa')]:
        light((side*9.7*sx,4.7,4.7),580,1.5,4.8,color,target=(side*5*sx,3,0))
        light((side*6.7*sx,-4,7.5),460,4,1.6,color,target=(side*8*sx,7,3.8))

def fan():
    # Premier rang, vu de dos en contre-jour. Le centre du plateau reste libre.
    tuft=args.part=='fan-b'
    shot(2.9,1)
    sky.inputs[1].default_value=.06
    sc.view_settings.exposure=-1.1
    skin=mat('0d1133',.52,.1,.078)
    outfit=mat('0c0927',.47,.22,.11)
    foam=mat('131538',.32,.16,.12)
    rim=mat('374476',.38,.35,.08)
    lamp=mat('4852b3',.37,.14,.12,.021)
    orb('Blouson',(0,.04,-1.34),(1.2,.73,.68),outfit)
    orb('Col',(0,-.17,-.91),(.736,.61,.189),foam)
    orb('Tête',(0,0,-.34),(1.075,.84,.86) if tuft else (.965,.92,.906),skin)
    if tuft:
        for i in [-1,1]:
            orb('Ouïe',(i,0,-.32),(.39,.29,.26),skin,(0,i*-26,0))
            orb('Oreillette',(i*1.03,-.01,-.32),(.212,.271,.185),foam,(0,i*-26,0))
        for i in range(-1,2):
            orb('Crête',(i*.305,.22,.41),(.2,.37,.382 if i else .54),foam,(25,i*31,0))
        for i in range(3):orb('Écailles',(i*.13-.28,-.85+i*.045,-.16+i*.18),.108,foam)
    else:
        for i in [-1,1]:
            wire('Antenne',[(i*(.25+.46*u*u),.054,.4+.82*u-.11*u*u,1-.375*u) for u in [j/28 for j in range(29)]],.082,skin)
            orb('Pointe',(i*.71,.054,1.108),.146,lamp)
            orb('Écouteur',(i*.915,0,-.34),(.224,.37,.361),foam)
            ring('Arceau',(i*.944,-.014,-.34),.337,.045,rim,(0,90,0))
    light((2,2.4,1.36),230,1.6,3.8,'18c8ff')
    light((-1.4,2.62,1.63),120,2,2.6,'7b4cff')
    light((.64,1.83,2.15),170,2.64,.316,'6ba1ff')
    light((0,-2.61,1.46),8,3.31,1.5,'5247ce')

def render():
    builders={'logo':logo,'cyan':lamp,'pink':lamp,'support':support,'aqua':desk,'rose':desk,'arena':arena,'vertical':arena,'fan-a':fan,'fan-b':fan}
    for shade in ('aqua','rose','green','red'):
        for position in ('up','down'):
            builders[position+'-'+shade]=desk
    animate=builders[args.part]()
    if args.save:
        args.save.parent.mkdir(exist_ok=True,parents=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(args.save.resolve()),compress=True)
    if args.save_only:
        if not args.save:opt.error('--save-only nécessite --save')
        return
    for i in range(args.frames):
        if animate:animate((i/args.frames+args.phase)%1)
        key=args.part if args.frames==1 else f'{args.part}-{i:03}'
        sc.render.filepath=str(folder/(key+('.png' if args.png else '.webp')))
        print('Rendu',key,'objets',len(sc.objects),flush=True)
        bpy.ops.render.render(write_still=True)
render()
