import struct
import sys

destino, *pngs = sys.argv[1:]
imagens = [open(caminho, "rb").read() for caminho in pngs]
lados = [struct.unpack(">I", imagem[16:20])[0] for imagem in imagens]

cabecalho = struct.pack("<HHH", 0, 1, len(imagens))
deslocamento = 6 + 16 * len(imagens)
entradas = b""
for lado, imagem in zip(lados, imagens):
    entradas += struct.pack("<BBBBHHII", lado % 256, lado % 256, 0, 0, 1, 32, len(imagem), deslocamento)
    deslocamento += len(imagem)

with open(destino, "wb") as saida:
    saida.write(cabecalho + entradas + b"".join(imagens))
