# estoqueML

O estoqueML usa o histórico mensal de vendas para prever a demanda do próximo mês e sugerir quanto comprar de cada produto. O treinamento e a previsão acontecem no navegador com TensorFlow.js. A interface usa TypeScript, HTML, CSS e Chart.js, com Vite para desenvolvimento e build.

## Como executar

Use Node.js 22.12 ou superior e npm. O arquivo `.nvmrc` indica a série 22. Se usar nvm, execute `nvm install` na raiz do projeto.

```bash
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite, normalmente [http://localhost:5173](http://localhost:5173).

1. Aguarde o carregamento do [dataset padrão](public/data/dataset.json) ou selecione um arquivo JSON.
2. Clique em **Iniciar treinamento**. Para a primeira execução, use os valores padrão de 200 épocas, lotes de 16 amostras e taxa de aprendizado de 0,001.
3. Acompanhe o progresso. Ao final, confira os gráficos de treino e validação e a seção **Qualidade da previsão**.
4. Em **Previsão de vendas**, selecione um produto para consultar o histórico, a previsão e a compra sugerida.

O modelo fica na memória do navegador. Ao recarregar a página ou trocar o dataset, treine novamente.

## Histórico e reposição

Escolha **3, 6 ou 12 meses** de histórico. A linha azul mostra as vendas registradas e o trecho verde tracejado liga o último mês à previsão. Ative **Mostrar estoque atual** para comparar as vendas com o saldo disponível. Meses sem registro aparecem como lacunas.

A margem de segurança começa em **20%**. Alterá-la recalcula a sugestão de compra sem exigir outro treinamento.

| Indicador | Cálculo |
| --- | --- |
| Estoque de segurança | Vendas previstas × margem percentual, arredondado para cima |
| Compra sugerida | Previsão + estoque de segurança − estoque atual, arredondado para cima, com mínimo de zero |
| Cobertura estimada | Estoque disponível × 30 ÷ vendas previstas, em dias inteiros. Se a previsão for zero, aparece “Sem demanda” |

Por exemplo, com 106 unidades em estoque, previsão de 150 vendas e margem de 20%, a reserva é de 30 unidades. A compra sugerida é de **74 unidades** e a cobertura atual é de **21 dias**.

- **Risco de ruptura** indica que o estoque está abaixo da demanda prevista.
- **Atenção** indica que o estoque cobre a demanda, mas falta parte da reserva.
- **Estoque suficiente** indica que o saldo cobre a demanda e a reserva.

A estimativa pressupõe vendas uniformes em 30 dias. Considere também o prazo de entrega e os pedidos em trânsito antes de comprar.

## Como preparar um arquivo JSON

Use uma lista de registros mensais, com uma única entrada por produto, ano e mês. O exemplo mostra a estrutura de um registro. Para testar o fluxo completo, use o [arquivo de exemplo](public/data/dataset.json).

```json
[
  {
    "codproduto": 1,
    "descricao": "Água Mineral",
    "subgrupo": "Bebidas",
    "ano": 2024,
    "mes": 1,
    "estoqueInicial": 148,
    "estoqueAtual": 106,
    "vendas": 137,
    "compras": 95
  }
]
```

- Use inteiros positivos para `codproduto` e `ano`, e um inteiro de 1 a 12 para `mes`.
- Preencha `descricao` e `subgrupo` com texto. Informe estoques, vendas e compras como números. Vendas e compras devem ser iguais ou superiores a zero.
- Para um arquivo com um único produto, inclua pelo menos **seis meses consecutivos**. Os três primeiros fornecem o histórico e os demais permitem formar amostras de treino, validação e teste.
- Para prever um produto, ele precisa ter registros nos três últimos meses consecutivos do dataset. Registre zero quando não houver vendas no mês.

## Treinamento e qualidade da previsão

Uma única rede neural aprende com as amostras de todos os produtos. As entradas são o mês a prever e as vendas do produto nos três meses anteriores. O estoque atual entra no cálculo de reposição. A normalização usa apenas os dados de treino.

O dataset padrão contém 180 registros de cinco produtos, de janeiro de 2024 a dezembro de 2026. Os períodos são calculados a partir das amostras disponíveis.

| Etapa | Período no dataset padrão |
| --- | --- |
| Histórico inicial | Janeiro a março de 2024 |
| Treino | Abril de 2024 a outubro de 2026 |
| Validação | Novembro de 2026 |
| Teste | Dezembro de 2026 |
| Previsão | Janeiro de 2027 |

Os gráficos de treinamento usam valores normalizados. A seção **Qualidade da previsão** compara as vendas reais e previstas por produto no mês de teste, separado do treino e da validação. Os indicadores resumem todos os produtos avaliados naquele mês.

| Métrica | Interpretação |
| --- | --- |
| MAE | Erro absoluto médio em unidades |
| RMSE | Raiz do erro quadrático médio em unidades. Dá mais peso aos grandes desvios |
| WAPE | Soma dos erros absolutos dividida pelo total vendido, em percentual. Se o total for zero, aparece “Sem vendas” |

Valores menores indicam erros menores. O desempenho em um único mês pode variar com a sazonalidade e entre produtos.

## Build e verificações

| Comando | Finalidade |
| --- | --- |
| `npm run build` | Verificar o TypeScript e gerar a aplicação em `dist/` |
| `npm run preview` | Servir o build localmente depois de gerá-lo |
| `npm run test:tf` | Verificar o TensorFlow.js |
| `npm run test:preprocess` | Inspecionar as amostras e a divisão temporal |
| `npm run test:normalize` | Conferir a normalização |
| `npm run test:tensors` | Conferir as dimensões dos tensores |
| `npm run test:model` | Exibir a estrutura da rede neural |
| `npx tsx src/ml/test-replenishment.ts` | Testar os cálculos de reposição e as métricas de erro |

## Publicação no GitHub Pages

1. Em [Settings → Pages](https://github.com/trevisandaniel/estoqueML/settings/pages), selecione **GitHub Actions** em **Build and deployment → Source**.
2. Envie o [workflow de publicação](.github/workflows/pages.yml) para a branch `main`.
3. Acompanhe a execução **Publicar no GitHub Pages** na [aba Actions](https://github.com/trevisandaniel/estoqueML/actions). Quando a etapa `deploy` terminar, abra o [estoqueML](https://trevisandaniel.github.io/estoqueML/).

A cada push na `main`, o workflow usa a versão do Node.js indicada em `.nvmrc`, instala as dependências com `npm ci`, executa `npm run build` e publica apenas o conteúdo de `dist/`. Mantenha essa pasta fora do Git. Para repetir a publicação sem um novo commit, abra o workflow na aba **Actions** e escolha **Run workflow** na branch `main`.
