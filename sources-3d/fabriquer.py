# Fabrique dans Blender les matières de la scène d'accueil (« Une offre, ce sont des exigences. Touchez-les. »).
# Sans interface :
#   blender -b --factory-startup -P sources-3d/fabriquer.py
# Sorties dans assets/3d/ : perle-ombre.webp, perle-lumiere.webp (256 x 256, quelques kilo-octets chacune)
#
# Ce que la scène raconte : chaque exigence de l'offre est une sphère ; plus elle pèse dans le score, plus elle est
# grande. Le CV est la lumière : il éclaire ce qu'il prouve. Une sphère peut donc être dans l'ombre (rien dans le CV),
# à moitié éclairée (prouvée en partie) ou en pleine lumière (prouvée).
#
# Méthode : on rend ici, avec le moteur de rendu de Blender (Cycles), la même sphère dans ses deux états, vue de face.
# Ces deux images servent de « matière capturée » : le site (sources-3d/jeu3d.mjs) les relit selon l'orientation de
# chaque point de la sphère, et passe de l'une à l'autre là où la lumière du CV arrive. Le reflet doux, le bord qui
# s'éclaircit et le cœur lumineux viennent donc d'un vrai rendu, pas d'un dégradé dessiné à la main.
import bpy, math, os

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, "..", "assets", "3d")
os.makedirs(SORTIE, exist_ok=True)


def hexa(h, a=1.0):
    """Couleur #rrggbb (sRGB) -> linéaire, comme Blender l'attend."""
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], a)


def perle(nom, paliers, corps, rugo, reflet, contre):
    """Une sphère vue de face. paliers : la couleur émise du centre (0) vers le bord (1).
    corps : la couleur de la matière sous la lumière ; reflet / contre : force de la lumière douce et du contre-jour."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 320; sc.cycles.use_denoising = False
    sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"   # les couleurs sortent telles qu'on les écrit
    sc.render.resolution_x = sc.render.resolution_y = 512; sc.render.resolution_percentage = 50   # rendu fin, image légère
    sc.render.image_settings.file_format = "WEBP"; sc.render.image_settings.color_mode = "RGB"; sc.render.image_settings.quality = 92
    monde = bpy.data.worlds.new("noir"); monde.use_nodes = True; sc.world = monde
    monde.node_tree.nodes["Background"].inputs["Color"].default_value = (0, 0, 0, 1)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=96, radius=1)
    s = bpy.context.active_object
    for p in s.data.polygons:
        p.use_smooth = True
    m = bpy.data.materials.new(nom); m.use_nodes = True; s.data.materials.append(m)
    nt = m.node_tree; N, L = nt.nodes.new, nt.links.new
    bsdf = nt.nodes["Principled BSDF"]; sortie = nt.nodes["Material Output"]
    bsdf.inputs["Base Color"].default_value = hexa(corps); bsdf.inputs["Roughness"].default_value = rugo
    bsdf.inputs["Coat Weight"].default_value = 0.6; bsdf.inputs["Coat Roughness"].default_value = 0.22
    # la lumière propre de la sphère : elle change du centre vers le bord (0 = face à nous, 1 = au bord)
    face = N("ShaderNodeLayerWeight"); face.inputs["Blend"].default_value = 0.5
    rampe = N("ShaderNodeValToRGB"); cr = rampe.color_ramp; cr.interpolation = "EASE"
    cr.elements[0].position, cr.elements[0].color = paliers[0][0], hexa(paliers[0][1])
    cr.elements[1].position, cr.elements[1].color = paliers[-1][0], hexa(paliers[-1][1])
    for pos, c in paliers[1:-1]:
        cr.elements.new(pos).color = hexa(c)
    L(face.outputs["Facing"], rampe.inputs["Fac"])
    emis = N("ShaderNodeEmission"); L(rampe.outputs["Color"], emis.inputs["Color"]); emis.inputs["Strength"].default_value = 1.0
    somme = N("ShaderNodeAddShader"); L(emis.outputs["Emission"], somme.inputs[0]); L(bsdf.outputs["BSDF"], somme.inputs[1])
    L(somme.outputs["Shader"], sortie.inputs["Surface"])

    def lampe(lieu, taille, couleur, force):
        d = bpy.data.lights.new("lampe", "AREA"); d.shape = "DISK"; d.size = taille; d.color = hexa(couleur)[:3]; d.energy = force
        o = bpy.data.objects.new("lampe", d); sc.collection.objects.link(o); o.location = lieu
        o.rotation_euler = (-o.location).to_track_quat("-Z", "Y").to_euler()                         # tournée vers la sphère

    lampe((-2.6, -4.2, 3.4), 3.2, "#ffffff", reflet)       # grande lumière douce, en haut à gauche : le reflet
    lampe((3.0, 2.2, -1.6), 6.0, "#b9a8ff", contre)         # contre-jour lilas, large et doux : il dessine le bord opposé

    cam = bpy.data.cameras.new("face"); cam.type = "ORTHO"; cam.ortho_scale = 2.0     # la sphère remplit exactement l'image
    oc = bpy.data.objects.new("face", cam); sc.collection.objects.link(oc); sc.camera = oc
    oc.location = (0, -10, 0); oc.rotation_euler = (math.radians(90), 0, 0)
    sc.render.filepath = os.path.join(SORTIE, nom + ".webp")
    bpy.ops.render.render(write_still=True)
    print("écrit", nom + ".webp", os.path.getsize(sc.render.filepath), "octets")


# Dans l'ombre : une perle de nuit, indigo profond, dont seul le bord accroche un peu de lilas.
perle("perle-ombre", [(0.0, "#14163f"), (0.45, "#1e1f5a"), (0.80, "#403894"), (1.0, "#9a89e6")], "#0c0e2c", 0.36, 170, 110)
# En pleine lumière : le cœur clair de l'étoile de l'accueil, puis corail, rose, et violet tout au bord.
perle("perle-lumiere", [(0.0, "#fff3dc"), (0.26, "#ffd7a6"), (0.52, "#ff9a6c"), (0.78, "#e9609f"), (1.0, "#8e52d4")], "#3a1c2c", 0.32, 90, 40)
