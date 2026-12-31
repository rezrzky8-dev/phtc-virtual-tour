"""
Generator model GLB (skala 1:1 meter) dan gambar pratinjau grid As 1-14 x As A-I
langsung dari denah_lantai_1.py, denah_lantai_2.py, denah_lantai_3.py, dan denah_lantai_atap_dak.py.
"""
import json
import os
import struct
import sys
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(__file__))
import denah_lantai_1 as d1
import denah_lantai_2 as d2
import denah_lantai_3 as d3
import denah_lantai_atap_dak as d_roof

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PUBLIC_DIR = os.path.join(BASE_DIR, "public")


def get_grid_coords_m():
    """Hitung koordinat X (As 1-14) dan Z (As A-I) dalam meter, terpusat di (0, 0)."""
    gh = d1.GRID_HORIZONTAL
    gv = d1.GRID_VERTIKAL

    # As 1..14
    x_keys = ["1-2", "2-3", "3-4", "4-5", "5-6", "6-7", "7-8", "8-9", "9-10", "10-11", "11-12", "12-13", "13-14"]
    xs = [0.0]
    for k in x_keys:
        xs.append(xs[-1] + gh[k] / 1000.0)
    total_x = xs[-1]  # 94.40 m
    xs = [x - total_x / 2.0 for x in xs]

    # As A..I (total 54.55 m)
    z_keys = ["A-B", "B-B'", "B'-C", "C-C'", "C'-D", "D-D'", "D'-E", "E-E'", "E-F", "F-G", "G-H", "H-I"]
    zs = [0.0]
    for k in z_keys:
        zs.append(zs[-1] + gv[k] / 1000.0)
    total_z = zs[-1]  # 54.55 m
    zs = [z - total_z / 2.0 for z in zs]

    x_labels = [str(i) for i in range(1, 15)]
    z_labels = ["A", "B", "B'", "C", "C'", "D", "D'", "E", "E'", "F", "G", "H", "I"]
    return xs, zs, x_labels, z_labels, total_x, total_z


def make_box_mesh(cx, cy, cz, sx, sy, sz):
    hx, hy, hz = sx / 2.0, sy / 2.0, sz / 2.0
    faces = [
        ([hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz], [hx, -hy, hz], [1, 0, 0]),
        ([-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz], [-hx, -hy, -hz], [-1, 0, 0]),
        ([-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [0, 1, 0]),
        ([-hx, -hy, hz], [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [0, -1, 0]),
        ([-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz], [0, 0, 1]),
        ([hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz], [0, 0, -1]),
    ]
    pos, nrm, idx = [], [], []
    for f_i, (v0, v1, v2, v3, n) in enumerate(faces):
        base = f_i * 4
        for v in (v0, v1, v2, v3):
            pos.extend([v[0] + cx, v[1] + cy, v[2] + cz])
            nrm.extend(n)
        idx.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return pos, nrm, idx


def write_glb(filepath, parts):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bin_data = bytearray()
    buffer_views, accessors, materials, meshes, nodes = [], [], [], [], []

    for name, boxes, color in parts:
        all_pos, all_nrm, all_idx = [], [], []
        v_offset = 0
        for b in boxes:
            pos, nrm, idx = make_box_mesh(*b)
            all_pos.extend(pos)
            all_nrm.extend(nrm)
            all_idx.extend([i + v_offset for i in idx])
            v_offset += len(pos) // 3

        xs, ys, zs = all_pos[0::3], all_pos[1::3], all_pos[2::3]
        p_min, p_max = [min(xs), min(ys), min(zs)], [max(xs), max(ys), max(zs)]

        def add_buf(data_bytes, target):
            while len(bin_data) % 4 != 0:
                bin_data.append(0)
            off = len(bin_data)
            bin_data.extend(data_bytes)
            bv = len(buffer_views)
            buffer_views.append({"buffer": 0, "byteOffset": off, "byteLength": len(data_bytes), "target": target})
            return bv

        bv_pos = add_buf(struct.pack(f"<{len(all_pos)}f", *all_pos), 34962)
        acc_pos = len(accessors)
        accessors.append({"bufferView": bv_pos, "componentType": 5126, "count": len(all_pos) // 3, "type": "VEC3", "min": p_min, "max": p_max})

        bv_nrm = add_buf(struct.pack(f"<{len(all_nrm)}f", *all_nrm), 34962)
        acc_nrm = len(accessors)
        accessors.append({"bufferView": bv_nrm, "componentType": 5126, "count": len(all_nrm) // 3, "type": "VEC3"})

        bv_idx = add_buf(struct.pack(f"<{len(all_idx)}I", *all_idx), 34963)
        acc_idx = len(accessors)
        accessors.append({"bufferView": bv_idx, "componentType": 5125, "count": len(all_idx), "type": "SCALAR"})

        mat_idx = len(materials)
        mat = {"name": f"mat_{name}", "pbrMetallicRoughness": {"baseColorFactor": color, "metallicFactor": 0.08, "roughnessFactor": 0.65}}
        if color[3] < 1.0:
            mat["alphaMode"] = "BLEND"
        materials.append(mat)

        mesh_idx = len(meshes)
        meshes.append({"name": name, "primitives": [{"attributes": {"POSITION": acc_pos, "NORMAL": acc_nrm}, "indices": acc_idx, "material": mat_idx}]})
        nodes.append({"name": name, "mesh": mesh_idx})

    while len(bin_data) % 4 != 0:
        bin_data.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "phtc-denah-generator"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": meshes,
        "materials": materials,
        "bufferViews": buffer_views,
        "accessors": accessors,
        "buffers": [{"byteLength": len(bin_data)}],
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_data)
    with open(filepath, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_data), 0x004E4942))
        f.write(bin_data)
    print(f"Wrote {filepath} ({total_len} bytes)")


def build_all():
    xs, zs, x_labels, z_labels, W, D = get_grid_coords_m()
    # Map grid labels -> meter coords
    x_map = dict(zip(x_labels, xs))
    z_map = dict(zip(z_labels, zs))

    # 1. Exterior model.glb (94.40m x 54.55m x 13.5m + roof)
    ext_parts = [
        ("plinth", [(0, -0.25, 0, W + 6.0, 0.5, D + 6.0)], [0.80, 0.83, 0.87, 1.0]),
        ("facade_main", [(0, 6.75, 0, W, 13.5, D)], [0.91, 0.93, 0.96, 1.0]),
        ("glass_bands", [
            (0, 2.2, D / 2 + 0.08, W - 4.0, 2.2, 0.14),
            (0, 6.7, D / 2 + 0.08, W - 4.0, 2.2, 0.14),
            (0, 11.2, D / 2 + 0.08, W - 4.0, 2.2, 0.14),
            (0, 2.2, -D / 2 - 0.08, W - 4.0, 2.2, 0.14),
            (0, 6.7, -D / 2 - 0.08, W - 4.0, 2.2, 0.14),
            (0, 11.2, -D / 2 - 0.08, W - 4.0, 2.2, 0.14),
            (W / 2 + 0.08, 2.2, 0, 0.14, 2.2, D - 4.0),
            (W / 2 + 0.08, 6.7, 0, 0.14, 2.2, D - 4.0),
            (W / 2 + 0.08, 11.2, 0, 0.14, 2.2, D - 4.0),
            (-W / 2 - 0.08, 2.2, 0, 0.14, 2.2, D - 4.0),
            (-W / 2 - 0.08, 6.7, 0, 0.14, 2.2, D - 4.0),
            (-W / 2 - 0.08, 11.2, 0, 0.14, 2.2, D - 4.0),
        ], [0.20, 0.48, 0.70, 0.86]),
        ("dropoff_canopy", [
            # Main Lobby & Drop Off Umum (As 8-14, As A)
            ((x_map["8"] + x_map["14"]) / 2, 4.0, z_map["A"] - 3.2, 26.0, 0.4, 6.0),
            (x_map["10"], 2.0, z_map["A"] - 5.8, 0.5, 4.0, 0.5),
            (x_map["13"], 2.0, z_map["A"] - 5.8, 0.5, 4.0, 0.5),
        ], [0.18, 0.24, 0.32, 1.0]),
        ("roof_dak", [
            (0, 13.75, 0, W + 0.6, 0.5, D + 0.6),
            (0, 14.4, D / 2 + 0.1, W + 0.6, 0.8, 0.4),
            (0, 14.4, -D / 2 - 0.1, W + 0.6, 0.8, 0.4),
            (W / 2 + 0.1, 14.4, 0, 0.4, 0.8, D),
            (-W / 2 - 0.1, 14.4, 0, 0.4, 0.8, D),
        ], [0.75, 0.78, 0.82, 1.0]),
    ]
    write_glb(os.path.join(PUBLIC_DIR, "model.glb"), ext_parts)

    # Structural columns at major As intersections
    H = 3.6
    CY = H / 2.0
    T = 0.24
    major_z = [z_map[k] for k in ["A", "B", "C", "D", "E", "F", "G", "H", "I"]]
    cols = [(x, CY, z, 0.6, H, 0.6) for x in xs for z in major_z]

    def make_floor_walls(zone_xs, zone_zs):
        walls = [
            (0, CY, -D / 2, W, H, T),
            (0, CY, D / 2, W, H, T),
            (-W / 2, CY, 0, T, H, D),
            (W / 2, CY, 0, T, H, D),
        ]
        # Corridor / Parsial dividers along major As lines with doorway gaps
        for zx in zone_xs:
            walls.append((zx, CY, -D / 4, T, H, D / 2 - 3.0))
            walls.append((zx, CY, D / 4 + 1.5, T, H, D / 2 - 3.0))
        for zz in zone_zs:
            walls.append((-W / 4, CY, zz, W / 2 - 4.0, H, T))
            walls.append((W / 4 + 2.0, CY, zz, W / 2 - 4.0, H, T))
        return walls

    # Floor 1 (Parsial 1-9 zones: As 2, 5, 8, 11 | As B, C', E)
    write_glb(os.path.join(PUBLIC_DIR, "floors", "floor_1.glb"), [
        ("slab", [(0, -0.1, 0, W, 0.2, D)], [0.87, 0.89, 0.92, 1.0]),
        ("walls", make_floor_walls([x_map["2"], x_map["5"], x_map["8"], x_map["11"]], [z_map["B"], z_map["C'"], z_map["E"]]), [0.95, 0.95, 0.93, 1.0]),
        ("columns", cols, [0.66, 0.71, 0.77, 1.0]),
    ])

    # Floor 2 (As 1, 3, 7, 10 | As B, C', E)
    write_glb(os.path.join(PUBLIC_DIR, "floors", "floor_2.glb"), [
        ("slab", [(0, -0.1, 0, W, 0.2, D)], [0.86, 0.89, 0.92, 1.0]),
        ("walls", make_floor_walls([x_map["3"], x_map["7"], x_map["10"], x_map["12"]], [z_map["B"], z_map["C'"], z_map["E"]]), [0.93, 0.95, 0.96, 1.0]),
        ("columns", cols, [0.66, 0.71, 0.77, 1.0]),
    ])

    # Floor 3 (As 3, 7, 10 | As B, D, E)
    write_glb(os.path.join(PUBLIC_DIR, "floors", "floor_3.glb"), [
        ("slab", [(0, -0.1, 0, W, 0.2, D)], [0.84, 0.88, 0.91, 1.0]),
        ("walls", make_floor_walls([x_map["3"], x_map["7"], x_map["10"]], [z_map["B"], z_map["D"], z_map["E"]]), [0.91, 0.94, 0.96, 1.0]),
        ("columns", cols, [0.66, 0.71, 0.77, 1.0]),
    ])

    # Roof Dak (Atap Dak, R. RO, Ruang Ducting, R. Panel, Tangga Kebakaran)
    write_glb(os.path.join(PUBLIC_DIR, "floors", "floor_roof.glb"), [
        ("roof_slab", [(0, -0.15, 0, W + 0.6, 0.3, D + 0.6)], [0.76, 0.79, 0.83, 1.0]),
        ("parapet", [
            (0, 0.4, D / 2 + 0.1, W + 0.6, 0.8, 0.4),
            (0, 0.4, -D / 2 - 0.1, W + 0.6, 0.8, 0.4),
            (W / 2 + 0.1, 0.4, 0, 0.4, 0.8, D),
            (-W / 2 - 0.1, 0.4, 0, 0.4, 0.8, D),
        ], [0.72, 0.75, 0.80, 1.0]),
        ("utility_rooms", [
            (x_map["8"], 1.5, z_map["C"], 10.0, 3.0, 6.0),
            (x_map["4"], 1.5, z_map["D"], 8.0, 3.0, 5.0),
        ], [0.85, 0.87, 0.90, 1.0]),
    ])

    # 2. Generate 2D grid preview image for user verification
    img_w, img_h = 1600, 1000
    pad_l, pad_t, pad_r, pad_b = 90, 90, 50, 70
    scale = min((img_w - pad_l - pad_r) / W, (img_h - pad_t - pad_b) / D)
    img = Image.new("RGB", (img_w, img_h), (15, 23, 42))
    draw = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 16)
        font_sm = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 13)
    except Exception:
        font = ImageFont.load_default()
        font_sm = ImageFont.load_default()

    def to_px(xm, zm):
        return pad_l + (xm + W / 2.0) * scale, pad_t + (zm + D / 2.0) * scale

    draw.text((pad_l, 24), f"PRATINJAU GRID DENAH PHTC ({W:.2f} m x {D:.2f} m) — As 1–14 / As A–I", fill=(248, 250, 252), font=font)

    # Grid lines
    for lbl, xm in zip(x_labels, xs):
        px, py0 = to_px(xm, -D / 2)
        _, py1 = to_px(xm, D / 2)
        draw.line([(px, py0), (px, py1)], fill=(51, 65, 85), width=1)
        draw.text((px - 6, py0 - 26), lbl, fill=(56, 189, 248), font=font_sm)

    for lbl, zm in zip(z_labels, zs):
        px0, py = to_px(-W / 2, zm)
        px1, _ = to_px(W / 2, zm)
        draw.line([(px0, py), (px1, py)], fill=(51, 65, 85), width=1)
        draw.text((px0 - 30, py - 8), lbl, fill=(56, 189, 248), font=font_sm)

    # Building outline
    x0, y0 = to_px(-W / 2, -D / 2)
    x1, y1 = to_px(W / 2, D / 2)
    draw.rectangle([x0, y0, x1, y1], outline=(14, 165, 233), width=3)

    # Sample Parsial Labels on L1
    zones = [
        ("PARSIAL 1-2: IGD Umum & Infeksius", (x_map["2"] + x_map["5"]) / 2, (z_map["A"] + z_map["E"]) / 2),
        ("PARSIAL 3-4: Radiologi & Cathlab", (x_map["5"] + x_map["8"]) / 2, (z_map["A"] + z_map["E"]) / 2),
        ("PARSIAL 5-6: Main Lobby & Hall Lift", (x_map["8"] + x_map["11"]) / 2, (z_map["A"] + z_map["E"]) / 2),
        ("PARSIAL 7-9: Drop Off, Farmasi & Klinik", (x_map["11"] + x_map["14"]) / 2, (z_map["A"] + z_map["I"]) / 2),
    ]
    for title, zx, zz in zones:
        px, py = to_px(zx, zz)
        draw.rectangle([px - 130, py - 18, px + 130, py + 18], fill=(30, 41, 59), outline=(56, 189, 248), width=1)
        draw.text((px - 120, py - 8), title, fill=(226, 232, 240), font=font_sm)

    preview_path = os.path.join(PUBLIC_DIR, "data", "denah_grid_preview.png")
    os.makedirs(os.path.dirname(preview_path), exist_ok=True)
    img.save(preview_path)
    print(f"Wrote {preview_path}")


if __name__ == "__main__":
    build_all()
