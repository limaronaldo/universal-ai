"""Erros de reconstrução simulados. Substitua pelos erros no seu teste."""
normais, picos = [.02, .04], [.08, .17]
for inicio in range(0, 20, 5):
    a, b = inicio/100, (inicio+5)/100
    print(f'[{a:.2f}, {b:.2f})', 'N'*sum(a <= x < b for x in normais),
          'P'*sum(a <= x < b for x in picos))
for corte in [.03, .10]:
    print(corte, 'picos detectados', sum(x > corte for x in picos),
          'falsos alertas', sum(x > corte for x in normais),
          'picos perdidos', sum(x <= corte for x in picos))
