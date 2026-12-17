"""Compatibility entry point for the current Canopy hands.

The editable master is source_assets/Canopy_Hands.blend in the project root.
The older cast/handMotion.blend is preserved as historical reference.
"""
from pathlib import Path
import runpy

if __name__ == "__main__":
    tool = Path(__file__).resolve().parents[2] / "tools" / "blender" / "Canopy_Hands.py"
    runpy.run_path(str(tool), run_name="__main__")
