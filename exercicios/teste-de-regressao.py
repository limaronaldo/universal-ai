"""Execute com Python 3. Depois substitua len(itens) por len(itens) - 1 e observe a regressão."""
def pagina(itens, numero, tamanho=10):
    inicio = (numero - 1) * tamanho
    fim = min(inicio + tamanho, len(itens))
    return itens[inicio:fim]


if __name__ == '__main__':
    for total, esperado in [(10, []), (11, [11]), (12, [11, 12])]:
        resultado = pagina(list(range(1, total + 1)), 2)
        print(total, 'itens. Segunda página', resultado)
        assert resultado == esperado, (resultado, esperado)
