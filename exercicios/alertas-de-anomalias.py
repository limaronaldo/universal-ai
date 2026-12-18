"""Execute com Python 3. A saída padrão é uma tabela CSV, com gráfico no terminal."""
import sys
import csv

# Latências fictícias em milissegundos. Cada observação tem um rótulo conhecido.
normais = [120] * 95 + [240] * 4 + [350]
falhas = [180, 250, 270] + [400] * 7
cortes = (200, 300)


def avaliar(corte):
    falsos = sum(ms > corte for ms in normais)
    detectadas = sum(ms > corte for ms in falhas)
    return corte, detectadas, falsos, len(falhas) - detectadas, falsos / len(normais)


if __name__ == '__main__':
    tabela = csv.writer(sys.stdout)
    tabela.writerow(['limiar_ms', 'verdadeiros', 'falsos', 'perdidas', 'taxa_falsos'])
    for corte in cortes:
        tabela.writerow(avaliar(corte))

    # As barras ficam separadas da tabela ao redirecionar a saída para um arquivo.
    print('Latência simulada | cada bloco representa 10 ms. A barra vertical marca o limiar.', file=sys.stderr)
    for corte in cortes:
        print(f'\nLimiar de {corte} ms', file=sys.stderr)
        for grupo, dados in [('Normal', normais), ('Falha', falhas)]:
            for ms in sorted(set(dados)):
                largura = corte // 10
                barra = ('█' * (ms // 10)).ljust(largura)
                grafico = barra[:largura] + '│' + barra[largura:]
                print(f'{grupo:6} {dados.count(ms):2} × {ms} ms  {grafico}', file=sys.stderr)
