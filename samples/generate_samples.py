"""
Generate sample STL files for testing the 3D calculator.
Creates a simple cube and a cylinder.
"""
import struct
import math
import os


def write_stl_binary(filename, triangles):
    """Write triangles to a binary STL file."""
    with open(filename, 'wb') as f:
        # Header (80 bytes)
        f.write(b'\0' * 80)
        # Number of triangles
        f.write(struct.pack('<I', len(triangles)))
        # Triangles
        for normal, v1, v2, v3 in triangles:
            f.write(struct.pack('<fff', *normal))
            f.write(struct.pack('<fff', *v1))
            f.write(struct.pack('<fff', *v2))
            f.write(struct.pack('<fff', *v3))
            f.write(struct.pack('<H', 0))  # attribute byte count


def create_cube(size=30.0):
    """Create a cube STL."""
    s = size / 2
    triangles = []

    # 6 faces, 2 triangles each = 12 triangles
    faces = [
        # Front (z+)
        ((0, 0, 1), (-s, -s, s), (s, -s, s), (s, s, s)),
        ((0, 0, 1), (-s, -s, s), (s, s, s), (-s, s, s)),
        # Back (z-)
        ((0, 0, -1), (s, -s, -s), (-s, -s, -s), (-s, s, -s)),
        ((0, 0, -1), (s, -s, -s), (-s, s, -s), (s, s, -s)),
        # Right (x+)
        ((1, 0, 0), (s, -s, -s), (s, s, -s), (s, s, s)),
        ((1, 0, 0), (s, -s, -s), (s, s, s), (s, -s, s)),
        # Left (x-)
        ((-1, 0, 0), (-s, s, -s), (-s, -s, -s), (-s, -s, s)),
        ((-1, 0, 0), (-s, s, -s), (-s, -s, s), (-s, s, s)),
        # Top (y+)
        ((0, 1, 0), (-s, s, -s), (-s, s, s), (s, s, s)),
        ((0, 1, 0), (-s, s, -s), (s, s, s), (s, s, -s)),
        # Bottom (y-)
        ((0, -1, 0), (-s, -s, s), (-s, -s, -s), (s, -s, -s)),
        ((0, -1, 0), (-s, -s, s), (s, -s, -s), (s, -s, s)),
    ]
    return faces


def create_cylinder(radius=15.0, height=40.0, segments=32):
    """Create a cylinder STL."""
    triangles = []
    half_h = height / 2

    for i in range(segments):
        a1 = 2 * math.pi * i / segments
        a2 = 2 * math.pi * (i + 1) / segments

        x1 = radius * math.cos(a1)
        y1 = radius * math.sin(a1)
        x2 = radius * math.cos(a2)
        y2 = radius * math.sin(a2)

        # Top face
        n_top = (0, 0, 1)
        triangles.append((n_top, (0, 0, half_h), (x1, y1, half_h), (x2, y2, half_h)))

        # Bottom face
        n_bot = (0, 0, -1)
        triangles.append((n_bot, (0, 0, -half_h), (x2, y2, -half_h), (x1, y1, -half_h)))

        # Side face (2 triangles)
        nx = (math.cos(a1) + math.cos(a2)) / 2
        ny = (math.sin(a1) + math.sin(a2)) / 2
        length = math.sqrt(nx * nx + ny * ny)
        if length > 0:
            nx /= length
            ny /= length
        n_side = (nx, ny, 0)

        triangles.append((n_side, (x1, y1, -half_h), (x2, y2, -half_h), (x2, y2, half_h)))
        triangles.append((n_side, (x1, y1, -half_h), (x2, y2, half_h), (x1, y1, half_h)))

    return triangles


if __name__ == '__main__':
    os.makedirs('samples', exist_ok=True)

    # Create cube
    cube_tris = create_cube(30.0)
    write_stl_binary('samples/cube_30mm.stl', cube_tris)
    print("Created samples/cube_30mm.stl")

    # Create cylinder
    cyl_tris = create_cylinder(15.0, 40.0, 32)
    write_stl_binary('samples/cylinder_30x40mm.stl', cyl_tris)
    print("Created samples/cylinder_30x40mm.stl")

    print("Done! Sample files created in samples/ directory.")
