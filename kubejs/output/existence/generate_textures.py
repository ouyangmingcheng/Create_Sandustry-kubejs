"""Generate the 16x16 RGBA item textures using only the Python standard library."""

import itertools
from pathlib import Path
import struct
import zlib


TEMPLATE = (
    "................",
    "......oo........",
    "....ooHHoo......",
    "...oHHMMHHo.....",
    "..oHMMMMMMMo....",
    "..oHMMMMMMMSo...",
    ".oHMMMMMMMMSd...",
    ".oHMMMMMMMMSd...",
    ".oHMMMMMMMMSSd..",
    "..oMMMMMMMMSSd..",
    "..oMMMMMMMMSSd..",
    "...dMMSSSSSSd...",
    "...dSSSSSSdd....",
    "....ddSSdd......",
    "......dd........",
    "................",
)
PALETTE = {
    ".": "00000000",
    "o": "3f354fff",
    "d": "211a31ff",
    "H": "776985ff",
    "M": "554761ff",
    "S": "342b47ff",
    "a": "3c3049ff",
    "b": "2a2237ff",
    "G": "f8d986ff",
    "g": "c78952ff",
}
TARGET = Path(__file__).resolve().parents[2] / "assets/csd/textures/item/existence"


def sprite(positions):
    pixels = [list(row) for row in TEMPLATE]
    for index in range(9):
        y, x = divmod(index, 3)
        y, x = 3 * y + 4, 3 * x + 4
        upper, lower = ("G", "g") if index + 1 in positions else ("a", "b")
        pixels[y][x:x + 2] = [upper, upper]
        pixels[y + 1][x:x + 2] = [lower, lower]
    return pixels


def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


def encode_png(pixels):
    raw = b"".join(b"\0" + bytes.fromhex("".join(PALETTE[pixel] for pixel in row)) for row in pixels)
    header = struct.pack(">IIBBBBB", 16, 16, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


def main():
    TARGET.mkdir(parents=True, exist_ok=True)
    sprites = {
        "nothing": (),
        "existence": tuple(range(1, 10)),
    }
    for positions in itertools.combinations(range(1, 10), 3):
        suffix = "_".join(map(str, positions))
        sprites[f"existence_fragment_{suffix}"] = positions
    for name, positions in sprites.items():
        path = TARGET / f"{name}.png"
        content = encode_png(sprite(positions))
        if not path.exists() or path.read_bytes() != content:
            path.write_bytes(content)


if __name__ == "__main__":
    main()
