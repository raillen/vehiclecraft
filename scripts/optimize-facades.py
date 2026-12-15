import sys, glob, os
from PIL import Image
source_dir, output_dir = sys.argv[1], sys.argv[2]
for path in sorted(glob.glob(os.path.join(source_dir, "facade-*.png"))):
    image = Image.open(path).convert("RGB")
    image = image.resize((1536, round(1536 * image.height / image.width)), Image.LANCZOS)
    target = os.path.join(output_dir, os.path.basename(path).replace(".png", ".jpg"))
    image.save(target, "JPEG", quality=85, optimize=True)
    print(os.path.basename(target), image.size, os.path.getsize(target))
