"""Extract Z-Anatomy's cardiac anatomy into a lightweight glTF model.

Run with Blender Python (bpy >= 4.2), for example:
    python tools/extract_heart.py /path/to/heart.blend public/heart.glb

Source mesh: BodyParts3D (DBCLS, CC BY-SA 2.1 Japan in the source revision), Z-Anatomy (CC BY-SA 4.0).
This adapted heart geometry is distributed under CC BY-SA 4.0.
Source transforms, surface geometry and anatomical names are preserved.
"""
from pathlib import Path
import sys
import bpy
import bmesh
from mathutils import Vector

source, destination = map(lambda x: str(Path(x).resolve()), sys.argv[-2:])
bpy.ops.wm.open_mainfile(filepath=source, use_scripts=False)
depsgraph = bpy.context.evaluated_depsgraph_get()

# Names from the Z-Anatomy English-language object tree.
chambers = ["Left atrium", "Left ventricle", "Right atrium", "Right ventricle"]
papillary = [
    "Inferior papillary muscle of left ventricle",
    "Anterior papillary muscle of right ventricle",
    "Inferior papillary muscle of right ventricle",
    "Septal papillary muscle of right ventricle",
]
aortic_leaves = [
    "Left coronary leaflet", "Right coronary leaflet", "Non-coronary leaflet"
]
pulmonary_leaves = [
    "Anterior semilunar leaflet of pulmonary valve",
    "Left semilunar leaflet of pulmonary valve",
    "Right semilunar leaflet of pulmonary valve",
]
av_leaves = [
    "Inferior leaflet of right atrioventricular valve",
    "Septal leaflet of right atrioventricular valve",
    "Posterior leaflet of left atrioventricular valve",
]
aortic_vessels = [
    "Ascending aorta", "Aortic arch", "Thoracic aorta", "Brachiocephalic trunk",
    "Left common carotid artery", "Left subclavian artery",
]
pulmonary_arteries = [
    "Pulmonary trunk", "Bifurcation of pulmonary trunk",
    "Left pulmonary artery", "Right pulmonary artery"
]
pulmonary_veins = [
    "Left inferior pulmonary vein", "Left superior pulmonary vein",
    "Right inferior pulmonary vein", "Right superior pulmonary vein"
]
caval = ["Superior vena cava", "Inferior vena cava (thoracic part)"]
coronary = [
    "Left coronary artery", "Anterior interventricular artery",
    "Circumflex artery of heart", "Right coronary artery",
    "Right inferolateral branch of right coronary artery",
]
cardiac_veins = ["Great cardiac vein", "Coronary sinus", "Middle cardiac vein"]
groups = [
    (chambers, "Myocardium", (0.40, 0.105, 0.085)),
    (papillary, "Papillary muscle", (0.50, 0.19, 0.14)),
    (aortic_leaves + pulmonary_leaves, "Semilunar leaflet", (0.84, 0.62, 0.42)),
    (av_leaves, "Atrioventricular leaflet", (0.8, 0.60, 0.40)),
    (aortic_vessels + pulmonary_veins, "Oxygenated vessel", (0.51, 0.13, 0.10)),
    (pulmonary_arteries + caval, "Deoxygenated vessel", (0.24, 0.16, 0.29)),
    (coronary, "Coronary artery", (0.67, 0.19, 0.10)),
    (cardiac_veins, "Cardiac vein", (0.31, 0.22, 0.36)),
]

# Truncate distant branches with defined source-space section planes.
# plane normal points towards the part to be removed.
cuts = {
    "Thoracic aorta": [((0, 0, 1.329), (0, 0, -1))],
    "Brachiocephalic trunk": [((-.012, -.014, 1.405), (-.7, -.35, 1))],
    "Left common carotid artery": [((0, 0, 1.410), (0, -.15, 1))],
    "Left subclavian artery": [((.025, .004, 1.404), (.42, -.15, 1))],
    "Inferior vena cava (thoracic part)": [((0, 0, 1.232), (0, 0, -1))],
    "Left pulmonary artery": [((0.057, 0.015, 1.32), (1, .5, -.5))],
    "Right pulmonary artery": [((-0.034, 0, 0), (-1, 0, 0))],
}
origin = Vector((.023, -.027, 1.300))
scale = 15
output_scene = bpy.data.scenes.new("Lub Dub cardiac anatomy")

def color_material(name, color):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = (*color, 1)
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = 0.60
    return material

def trim_mesh(mesh, planes):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    for point, normal in planes:
        bmesh.ops.bisect_plane(
            bm, geom=list(bm.verts)+list(bm.edges)+list(bm.faces),
            dist=1e-6, plane_co=point, plane_no=normal, clear_outer=True,
        )
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

objects = []
for names, group, color in groups:
    material = color_material(group, color)
    for name in names:
        original = bpy.data.objects[name]
        evaluated = original.evaluated_get(depsgraph)
        mesh = bpy.data.meshes.new_from_object(evaluated)
        mesh.transform(evaluated.matrix_world)
        if name in cuts:
            trim_mesh(mesh, cuts[name])
        if not mesh.vertices:
            raise ValueError(f"Empty mesh: {name}")
        # Keep the leaflets and chambers individually addressable in the browser.
        # Blender Z-up becomes glTF Y-up. Source anterior is -Y.
        centroid = sum((v.co for v in mesh.vertices), Vector()) / len(mesh.vertices)
        for vertex in mesh.vertices:
            vertex.co = scale * (vertex.co - centroid)
        mesh.materials.clear()
        mesh.materials.append(material)
        for face in mesh.polygons:
            face.material_index = 0
            face.use_smooth = True
        # Free English name in the output scene while retaining the source object.
        original.name = "Source " + name
        obj = bpy.data.objects.new(name, mesh)
        obj.location = scale * (centroid - origin)
        obj["anatomicalName"] = name
        obj["anatomicalGroup"] = group
        output_scene.collection.objects.link(obj)
        objects.append(obj)

bpy.context.window.scene = output_scene
for obj in objects:
    if obj.get("anatomicalGroup") in ["Oxygenated vessel", "Deoxygenated vessel"]:
        # The source vessel curves are open, one-sided surfaces.
        # Give them a visible lumen rim without altering their exterior.
        solid = obj.modifiers.new("Vessel wall", "SOLIDIFY")
        solid.thickness = .012
        solid.offset = -1
        solid.use_even_offset = True
    # Preserve the delicate cusp geometry and wall silhouettes; collapse
    # redundant triangles primarily along the small coronary vessels.
    group = obj.get("anatomicalGroup")
    ratio = {
        "Coronary artery": .26,
        "Cardiac vein": .26,
        "Atrioventricular leaflet": .55,
        "Myocardium": .78,
    }.get(group)
    if ratio and len(obj.data.polygons) > 1500:
        decimate = obj.modifiers.new("Browser mesh simplification", "DECIMATE")
        decimate.ratio = ratio
        decimate.use_collapse_triangulate = True
    obj.select_set(True)

bpy.context.view_layer.objects.active = objects[0]
bpy.ops.export_scene.gltf(
    filepath=destination, export_format="GLB", use_selection=True,
    export_apply=True, export_extras=True,
    export_materials="EXPORT", export_yup=True,
)
print(f"Exported {len(objects)} anatomical structures to {destination}")
for obj in objects:
    print(obj.name, tuple(round(c,4) for c in (obj.location.x,obj.location.z,-obj.location.y)), len(obj.data.vertices))
