"""
Service for processing 3D model files (STL, OBJ, 3MF).
Extracts dimensions, volume, and polygon count.
"""

import trimesh
import numpy as np
import os
import logging

logger = logging.getLogger(__name__)


def analyze_model(filepath: str) -> dict:
    """
    Analyze a 3D model file and return its properties.

    Returns:
        dict with keys: dimension_x, dimension_y, dimension_z, volume, polygon_count
    """
    if not os.path.exists(filepath):
        raise FileNotFoundError(f"File not found: {filepath}")

    ext = os.path.splitext(filepath)[1].lower()

    try:
        if ext == ".3mf":
            # trimesh can handle 3MF
            scene = trimesh.load(filepath)
            if isinstance(scene, trimesh.Scene):
                # Combine all geometries
                meshes = []
                for name, geom in scene.geometry.items():
                    if isinstance(geom, trimesh.Trimesh):
                        meshes.append(geom)
                if meshes:
                    mesh = trimesh.util.concatenate(meshes)
                else:
                    raise ValueError("No valid geometry found in 3MF file")
            else:
                mesh = scene
        else:
            mesh = trimesh.load(filepath)

        if isinstance(mesh, trimesh.Scene):
            meshes = []
            for name, geom in mesh.geometry.items():
                if isinstance(geom, trimesh.Trimesh):
                    meshes.append(geom)
            if meshes:
                mesh = trimesh.util.concatenate(meshes)
            else:
                raise ValueError("No valid geometry found in file")

        if not isinstance(mesh, trimesh.Trimesh):
            raise ValueError(f"Could not load mesh from file: {filepath}")

        # Get bounding box dimensions in mm
        bounds = mesh.bounds  # [[min_x, min_y, min_z], [max_x, max_y, max_z]]
        dimensions = bounds[1] - bounds[0]

        # Volume in mm³ → convert to cm³
        volume_mm3 = abs(mesh.volume)
        volume_cm3 = volume_mm3 / 1000.0  # mm³ to cm³

        # If volume is unreasonably small, estimate from bounding box
        if volume_cm3 < 0.001:
            bbox_volume = dimensions[0] * dimensions[1] * dimensions[2]
            volume_cm3 = bbox_volume / 1000.0 * 0.3  # rough estimate: 30% fill

        polygon_count = len(mesh.faces)

        result = {
            "dimension_x": round(float(dimensions[0]), 2),
            "dimension_y": round(float(dimensions[1]), 2),
            "dimension_z": round(float(dimensions[2]), 2),
            "volume": round(float(volume_cm3), 4),
            "polygon_count": int(polygon_count),
        }

        logger.info(f"Model analysis complete: {result}")
        return result

    except Exception as e:
        logger.error(f"Error analyzing model {filepath}: {str(e)}")
        raise
