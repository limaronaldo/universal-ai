"""A regra original aceita até dez itens, inclusive."""
original = lambda n: n <= 10
mutantes = {'limite aberto': lambda n: n < 10, 'limite maior': lambda n: n <= 11}
for entradas in [(9, 11), (9, 10, 11)]:
    for nome, mutante in mutantes.items():
        diferencas = [n for n in entradas if original(n) != mutante(n)]
        print(entradas, nome, 'detectado por' if diferencas else 'escapou', diferencas)
