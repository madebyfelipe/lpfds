"""Generate responsive Design WebPs and album thumbnails from the supplied originals."""
import json
from pathlib import Path

from PIL import Image


def variants(src, width, widths):
    path = Path("public") / src.lstrip("/")
    with Image.open(path) as original:
        assert original.width == width, path
        for target in sorted({min(width, value) for value in widths}):
            image = original.copy()
            image.thumbnail((target, original.height), Image.Resampling.LANCZOS)
            assert image.width == target
            image.save(path.with_name(f"{path.stem}-{target}.webp"), quality=79, method=5)


if __name__ == "__main__":
    projects = json.loads(Path("src/design.json").read_text(encoding="utf-8"))
    for project in projects:
        variants(project["image"], project["w"], (128, 256, 384, 768, 1024, 1600))
        for image in project["gallery"]:
            variants(image["src"], image["w"], (192, 384, 768))
    for image in Path("public/assets/mockups").glob("*.png"):
        if not image.name.startswith("_"):
            with Image.open(image) as original:
                variants(f"/assets/mockups/{image.name}", original.width, (384,))
    print(f"WebP variants for {len(projects)} covers and {sum(len(p['gallery']) for p in projects)} gallery images")
