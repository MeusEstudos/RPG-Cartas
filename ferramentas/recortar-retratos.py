"""Recorta os retratos das cartas a partir das 12 artes originais (folhas com 1, 4 ou 5 cartas).

Uso:  python3 ferramentas/recortar-retratos.py <pasta-das-artes> [pasta-de-saida]
      A pasta das artes deve conter 1.jpg ... 12.jpg. A saída padrão é assets/personagens.
      Também gera folha.jpg (miniaturas de todos os recortes) para conferência visual.

Os recortes usam frações da largura/altura de cada arte. Se uma arte nova tiver outro
enquadramento, ajuste as listas L4/L5/L1 ou os casos especiais em `layout()`.
Depende de Pillow (pip install pillow).
"""
import os
import sys
from PIL import Image

# Faixas horizontais (início, fim) em fração da largura, por quantidade de cartas na arte
L4 = [(0.138, 0.312), (0.330, 0.504), (0.523, 0.703), (0.722, 0.898)]
L5 = [(0.140, 0.268), (0.278, 0.428), (0.447, 0.598), (0.621, 0.777), (0.803, 0.955)]
L1 = [(0.385, 0.615)]

# Qual carta (id usado em js/dados/cartas.js) está em cada arte, da esquerda para a direita
MAPA = {
    1: ('python', 'javascript', 'typescript', 'java'),
    2: ('csharp', 'cpp', 'php', 'rust'),
    3: ('go', 'kotlin', 'sql', 'r', 'html'),
    4: ('react', 'angular', 'vue', 'nodejs', 'docker'),
    5: ('swift', 'flutter', 'linux', 'kubernetes', 'git'),
    6: ('css', 'aws', 'ruby', 'mongo', 'cybersec'),
    7: ('svelte', 'terraform', 'unity', 'ai', 'c'),
    8: ('cobol', 'assembly', 'lua', 'elixir', 'zig'),
    9: ('bash', 'graphql', 'haskell', 'julia', 'solidity'),
    10: ('scrum', 'uml', 'api', 'ux'),
    11: ('qa', 'cicd', 'observabilidade', 'seguranca'),
    12: ('codereview',),
}


def layout(n, qtd):
    """Faixas horizontais da arte n (algumas artes têm a primeira carta deslocada)."""
    if n == 9:
        return [(0.096, 0.252), (0.270, 0.428), (0.445, 0.603), (0.620, 0.778), (0.797, 0.955)]
    if n in (6, 8):
        return [(0.126, 0.268)] + L5[1:]
    if n == 7:
        return [(0.130, 0.268)] + L5[1:]
    return {4: L4, 5: L5, 1: L1}[qtd]


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    origem = sys.argv[1]
    destino = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'personagens')
    os.makedirs(destino, exist_ok=True)
    recortes = []
    for n, ids in MAPA.items():
        arte = Image.open(os.path.join(origem, f'{n}.jpg')).convert('RGB')
        largura, altura = arte.size
        y0, y1 = (0.205, 0.62) if len(ids) == 1 else (0.262, 0.555)  # faixa vertical do retrato
        for (a, b), carta in zip(layout(n, len(ids)), ids):
            recortes.append((carta, arte.crop((int(a * largura), int(y0 * altura), int(b * largura), int(y1 * altura)))))
    for carta, img in recortes:
        img = img.resize((400, int(400 * img.size[1] / img.size[0])), Image.LANCZOS)  # 400 px de largura
        img.save(os.path.join(destino, f'{carta}.jpg'), quality=82, optimize=True, progressive=True)
    lado, colunas = 180, 8
    folha = Image.new('RGB', (colunas * lado, ((len(recortes) + colunas - 1) // colunas) * lado))
    for k, (_, img) in enumerate(recortes):
        miniatura = img.copy()
        miniatura.thumbnail((lado, lado))
        folha.paste(miniatura, ((k % colunas) * lado, (k // colunas) * lado))
    folha.save('folha.jpg', quality=80)
    print(f'{len(recortes)} retratos salvos em {destino}; conferência em folha.jpg')


if __name__ == '__main__':
    main()
