"""Execute com Python 3. Compare a página 2 antes e depois da correção."""
def pagina(itens, numero, tamanho=10):
    inicio = (numero - 1) * tamanho
    # O limite superior da fatia já é exclusivo.
    return itens[inicio:inicio + tamanho]


def pagina_com_erro(itens, numero, tamanho=10):
    inicio = (numero - 1) * tamanho
    fim = min(inicio + tamanho, len(itens) - 1)
    return itens[inicio:fim]


if __name__ == '__main__':
    for total, esperado in [(10, []), (11, [11]), (12, [11, 12])]:
        itens = list(range(1, total + 1))
        antes = pagina_com_erro(itens, 2)
        depois = pagina(itens, 2)
        print(total, 'itens | antes', antes, '| depois', depois, '| esperado', esperado)
        assert depois == esperado, (depois, esperado)
        assert (antes != esperado) == (total > 10)
