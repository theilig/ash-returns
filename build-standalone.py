"""Build the playable and editor HTML files with their assets embedded."""

from base64 import b64encode
from pathlib import Path

root = Path(__file__).resolve().parent


def read(name):
    return (root / name).read_text(encoding="utf-8")


def inline_page(template, output, scripts):
    page = read(template)
    page = page.replace(
        '<link rel="stylesheet" href="style.css">', f"<style>\n{read('style.css')}</style>"
    )
    for name, source in scripts:
        page = page.replace(f'  <script defer src="{name}"></script>\n', "")
        page = page.replace(f'  <script src="{name}"></script>\n', "")
        if "</script" in source.lower():
            raise ValueError(f"Cannot safely inline {name}")
    script = "\n".join(source for _, source in scripts)
    page = page.replace("</body>", f"  <script>\n{script}\n</script>\n</body>")
    (root / output).write_text(page, encoding="utf-8")


cover = b64encode((root / "assets/laundry-room.jpg").read_bytes()).decode("ascii")
game = read("game.js").replace("assets/laundry-room.jpg", "${coverImage}")
game = f"const coverImage = 'data:image/jpeg;base64,{cover}'\n{game}"
physics = ("bridge-physics.js", read("bridge-physics.js"))
inline_page("index.html", "Ash Returns.html", [physics, ("recovery-door.js", read("recovery-door.js")), ("foo-council.js", read("foo-council.js")), ("box-room.js", read("box-room.js")), ("game.js", game)])
inline_page(
    "bridge-editor.html",
    "Bridge Level Editor.html",
    [physics, ("bridge-editor.js", read("bridge-editor.js"))],
)
