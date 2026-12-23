#!/usr/bin/env python3
"""Build the Lub Dub heart directly from BodyParts3D v4.0 OBJ element files.

Usage: python3 tools/extract_heart.py path/to/partof_BP3D_4.0_obj_99.zip public/heart.glb
The first argument may also be a directory of original FJ*.obj files.

Source: BodyParts3D, Database Center for Life Science (CC BY 4.0).
https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip
Adaptations: coordinate normalization, truncation of peripheral vessels,
illustrative ventricular walls, grouped vessel branches and display materials.
The 4.0 dataset contains ventricular cavities but no separate ventricular wall
meshes, so each ventricular wall is derived by offsetting its cavity surface.
"""
import argparse
from array import array
from collections import defaultdict
import json
import math
from pathlib import Path
import struct
import zipfile

LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/"
SOURCE_URL = "https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip"
COPYRIGHT = "BodyParts3D, © The Database Center for Life Science, CC BY 4.0"
ORIGIN = (24, -120, 1232)
SCALE = 0.018
GROUPS = {
    "Myocardium": (0.40, 0.105, 0.085),
    "Papillary muscle": (0.50, 0.19, 0.14),
    "Semilunar leaflet": (0.84, 0.62, 0.42),
    "Atrioventricular leaflet": (0.80, 0.60, 0.40),
    "Oxygenated vessel": (0.51, 0.13, 0.10),
    "Deoxygenated vessel": (0.24, 0.16, 0.29),
    "Coronary artery": (0.67, 0.19, 0.10),
    "Cardiac vein": (0.31, 0.22, 0.36),
}

# FJ element IDs come from the original part_of element mapping. Each ID is
# assigned to only one mesh so separately addressable substructures do not
# duplicate surfaces already included in parent aggregates.
STRUCTURES = [
    ("Left atrium", "Myocardium", [2438]),
    ("Right atrium", "Myocardium", [2439]),
    ("Left ventricle", "Myocardium", [2422]),
    ("Right ventricle", "Myocardium", [2423]),
    ("Anterolateral papillary muscle of left ventricle", "Papillary muscle", [2418]),
    ("Lateral papillary muscle of left ventricle", "Papillary muscle", [2429]),
    ("Anterior papillary muscle of right ventricle", "Papillary muscle", [2419]),
    ("Posterior papillary muscle of right ventricle", "Papillary muscle", [2430]),
    ("Septal papillary muscle of right ventricle", "Papillary muscle", [2437]),
    ("Left posterior cusp of aortic valve", "Semilunar leaflet", [2426]),
    ("Right posterior cusp of aortic valve", "Semilunar leaflet", [2431]),
    ("Anterior cusp of aortic valve", "Semilunar leaflet", [2435]),
    ("Left anterior cusp of pulmonary valve", "Semilunar leaflet", [2417]),
    ("Right anterior cusp of pulmonary valve", "Semilunar leaflet", [2434]),
    ("Posterior cusp of pulmonary valve", "Semilunar leaflet", [2427]),
    ("Anterior leaflet of mitral valve", "Atrioventricular leaflet", [2420]),
    ("Posterior leaflet of mitral valve", "Atrioventricular leaflet", [2432]),
    ("Anterior leaflet of tricuspid valve", "Atrioventricular leaflet", [2421]),
    ("Posterior leaflet of tricuspid valve", "Atrioventricular leaflet", [2433]),
    ("Septal leaflet of tricuspid valve", "Atrioventricular leaflet", [2436]),
    ("Ascending aorta", "Oxygenated vessel", [3413]),
    ("Aortic arch", "Oxygenated vessel", [3411]),
    ("Thoracic aorta", "Oxygenated vessel", [1931]),
    ("Brachiocephalic trunk", "Oxygenated vessel", [3417]),
    ("Left common carotid artery", "Oxygenated vessel", [3483]),
    ("Left subclavian artery", "Oxygenated vessel", [3479]),
    ("Pulmonary trunk", "Deoxygenated vessel", [2966]),
    ("Right pulmonary artery", "Deoxygenated vessel", [3019]),
    ("Left pulmonary artery", "Deoxygenated vessel", [2924]),
    ("Right superior pulmonary vein", "Oxygenated vessel", [3020]),
    ("Right inferior pulmonary vein", "Oxygenated vessel", [3040]),
    ("Left superior pulmonary vein", "Oxygenated vessel", [2925, 2933]),
    ("Left inferior pulmonary vein", "Oxygenated vessel", [2955]),
    ("Superior vena cava", "Deoxygenated vessel", [3645]),
    ("Inferior vena cava", "Deoxygenated vessel", [3441]),
    ("Left coronary artery", "Coronary artery", [2737]),
    ("Anterior interventricular artery", "Coronary artery", list(range(2631, 2649))),
    ("Circumflex artery of heart", "Coronary artery", list(range(2649, 2655))),
    ("Right coronary artery", "Coronary artery", [2723, *range(2670, 2678)]),
    ("Right marginal artery", "Coronary artery", [2667, 2668]),
    ("Posterior interventricular artery", "Coronary artery", list(range(2692, 2701))),
    ("Posterior ventricular artery", "Coronary artery", list(range(2714, 2723))),
    ("Coronary sinus", "Cardiac vein", [2655]),
    ("Great cardiac vein", "Cardiac vein", [2656]),
    ("Middle cardiac vein", "Cardiac vein", list(range(2678, 2692))),
]
# Source-space clipping planes: axis, threshold, keep the greater coordinate.
CUTS = {
    "Thoracic aorta": [(2, 1255, True)],
    "Brachiocephalic trunk": [(2, 1328, False)],
    "Left common carotid artery": [(2, 1328, False)],
    "Left subclavian artery": [(2, 1328, False), (0, 48, False)],
    "Right pulmonary artery": [(0, -38, True)],
    "Left pulmonary artery": [(0, 59, False)],
    "Right superior pulmonary vein": [(0, -36, True)],
    "Right inferior pulmonary vein": [(0, -36, True)],
    "Left superior pulmonary vein": [(0, 57, False)],
    "Left inferior pulmonary vein": [(0, 57, False)],
    "Inferior vena cava": [(2, 1168, True)],
}
WALL_THICKNESS = {"Left ventricle": 8, "Right ventricle": 4}


def add(a, b):
    return tuple(x + y for x, y in zip(a, b))


def subtract(a, b):
    return tuple(x - y for x, y in zip(a, b))


def scale(a, factor):
    return tuple(x * factor for x in a)


def cross(a, b):
    return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])


def normalize(vector):
    length = math.sqrt(sum(value**2 for value in vector))
    return scale(vector, 1 / length) if length else (0, 0, 1)


def normals(vertices, faces):
    result = [(0, 0, 0) for _ in vertices]
    for i, j, k in faces:
        value = cross(subtract(vertices[j], vertices[i]), subtract(vertices[k], vertices[i]))
        for index in (i, j, k):
            result[index] = add(result[index], value)
    return [normalize(value) for value in result]


def load_obj(data):
    vertices, faces = [], []
    for line in data.decode().splitlines():
        if line.startswith("v "):
            vertices.append(tuple(map(float, line.split()[1:4])))
        elif line.startswith("f "):
            polygon = [int(item.split("/")[0]) - 1 for item in line.split()[1:]]
            faces.extend((polygon[0], polygon[i], polygon[i+1]) for i in range(1, len(polygon)-1))
    return vertices, faces


def signed_volume(vertices, faces):
    origin = vertices[0]
    return sum(sum(x*y for x, y in zip(subtract(vertices[i], origin),
                    cross(subtract(vertices[j], origin), subtract(vertices[k], origin))))
               for i, j, k in faces) / 6


def ventricular_shell(vertices, faces, thickness):
    # The original cavity is the blood-facing surface. Offset along its
    # outward normals to construct a teaching-scale outer wall.
    if signed_volume(vertices, faces) < 0:
        faces = [(i, k, j) for i, j, k in faces]
    outward = normals(vertices, faces)
    outer = [add(v, scale(n, thickness)) for v, n in zip(vertices, outward)]
    count = len(vertices)
    return vertices + outer, [(i, k, j) for i, j, k in faces] + [
        (i+count, j+count, k+count) for i, j, k in faces
    ]


def trim(vertices, faces, planes):
    # Clip triangles against the original-coordinate planes, preserving a
    # shared vertex index for neighboring triangles and leaving open vessel rims.
    for axis, limit, keep_greater in planes:
        points = []
        indices = {}
        clipped = []
        sign = 1 if keep_greater else -1

        def distance(point):
            return sign * (point[axis] - limit)

        def index(point):
            key = tuple(round(value, 7) for value in point)
            if key not in indices:
                indices[key] = len(points)
                points.append(point)
            return indices[key]

        for face in faces:
            polygon = []
            for current_index, next_index in zip(face, (*face[1:], face[0])):
                a, b = vertices[current_index], vertices[next_index]
                da, db = distance(a), distance(b)
                if da >= 0:
                    polygon.append(a)
                if (da < 0 < db) or (db < 0 < da):
                    polygon.append(add(a, scale(subtract(b, a), da / (da - db))))
            if len(polygon) >= 3:
                ids = [index(point) for point in polygon]
                clipped.extend((ids[0], ids[i], ids[i+1]) for i in range(1, len(ids)-1)
                               if len({ids[0], ids[i], ids[i+1]}) == 3)
        vertices, faces = points, clipped
    return vertices, faces


def app_position(point):
    x, y, z = subtract(point, ORIGIN)
    return (x * SCALE, z * SCALE, -y * SCALE)


class Glb:
    def __init__(self):
        self.data = bytearray()
        self.document = {
            "asset": {"version": "2.0", "generator": "Lub Dub BodyParts3D extractor",
                      "copyright": COPYRIGHT,
                      "extras": {"license": LICENSE_URL, "source": SOURCE_URL,
                                 "sourceVersion": "BodyParts3D 4.0",
                                 "coordinateTransform": {"originMm": ORIGIN, "scale": SCALE,
                                                         "axes": ["x", "z", "-y"]}}},
            "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [],
            "materials": [], "buffers": [], "bufferViews": [], "accessors": [],
        }
        for name, color in GROUPS.items():
            self.document["materials"].append({
                "name": name, "doubleSided": True,
                "pbrMetallicRoughness": {"baseColorFactor": [*color, 1],
                                         "roughnessFactor": 0.6, "metallicFactor": 0},
            })

    def accessor(self, values, type_name, fmt, component_type, target, bounds=False):
        while len(self.data) % 4:
            self.data.append(0)
        start = len(self.data)
        flat = values if type_name == "SCALAR" else [v for row in values for v in row]
        packed = array(fmt, flat)
        import sys
        if sys.byteorder != "little":
            packed.byteswap()
        self.data.extend(packed.tobytes())
        view = len(self.document["bufferViews"])
        self.document["bufferViews"].append({"buffer": 0, "byteOffset": start,
                                             "byteLength": len(self.data)-start, "target": target})
        accessor = {"bufferView": view, "componentType": component_type,
                    "count": len(values), "type": type_name}
        if bounds:
            accessor.update(min=[min(row[i] for row in values) for i in range(3)],
                            max=[max(row[i] for row in values) for i in range(3)])
        self.document["accessors"].append(accessor)
        return len(self.document["accessors"]) - 1

    def mesh(self, name, group, ids, vertices, faces):
        vertices = [app_position(vertex) for vertex in vertices]
        center = tuple(sum(vertex[i] for vertex in vertices)/len(vertices) for i in range(3))
        local = [subtract(vertex, center) for vertex in vertices]
        positions = self.accessor(local, "VEC3", "f", 5126, 34962, True)
        normal_accessor = self.accessor(normals(local, faces), "VEC3", "f", 5126, 34962)
        face_accessor = self.accessor([index for face in faces for index in face],
                                      "SCALAR", "I", 5125, 34963)
        index = len(self.document["meshes"])
        extras = {"anatomicalName": name, "anatomicalGroup": group,
                  "sourceElements": [f"FJ{element}" for element in ids]}
        if name in WALL_THICKNESS:
            extras["adaptation"] = "Illustrative wall derived from source cavity surface"
            extras["wallThicknessMm"] = WALL_THICKNESS[name]
        self.document["meshes"].append({"name": name, "primitives": [{
            "attributes": {"POSITION": positions, "NORMAL": normal_accessor},
            "indices": face_accessor, "material": list(GROUPS).index(group),
        }]})
        self.document["nodes"].append({"name": name, "mesh": index,
                                       "translation": center, "extras": extras})
        self.document["scenes"][0]["nodes"].append(index)
        print(f"{name}: {len(vertices)} vertices, {len(faces)} triangles, "
              f"center {tuple(round(v, 3) for v in center)}")

    def write(self, destination):
        self.data.extend(b"\x00" * (-len(self.data) % 4))
        self.document["buffers"] = [{"byteLength": len(self.data)}]
        doc = json.dumps(self.document, separators=(",", ":")).encode()
        doc += b" " * (-len(doc) % 4)
        with destination.open("wb") as stream:
            stream.write(struct.pack("<4sII", b"glTF", 2, 28+len(doc)+len(self.data)))
            stream.write(struct.pack("<I4s", len(doc), b"JSON"))
            stream.write(doc)
            stream.write(struct.pack("<I4s", len(self.data), b"BIN\x00"))
            stream.write(self.data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    archive = zipfile.ZipFile(args.source) if args.source.is_file() else None
    files = {Path(name).name: name for name in archive.namelist()} if archive else {}

    def read(element):
        filename = f"FJ{element}.obj"
        return archive.read(files[filename]) if archive else (args.source / filename).read_bytes()

    model = Glb()
    seen = set()
    for name, group, ids in STRUCTURES:
        vertices, faces = [], []
        for element in ids:
            if element in seen:
                raise ValueError(f"Duplicate source element FJ{element}")
            seen.add(element)
            points, triangles = load_obj(read(element))
            if name in WALL_THICKNESS:
                points, triangles = ventricular_shell(points, triangles, WALL_THICKNESS[name])
            points, triangles = trim(points, triangles, CUTS.get(name, []))
            offset = len(vertices)
            vertices.extend(points)
            faces.extend(tuple(index+offset for index in face) for face in triangles)
        if not vertices or not faces:
            raise ValueError(f"Empty geometry for {name}")
        model.mesh(name, group, ids, vertices, faces)
    model.write(args.destination)
    if archive:
        archive.close()
    print(f"Exported {len(model.document['meshes'])} meshes to {args.destination}")


if __name__ == "__main__":
    main()
