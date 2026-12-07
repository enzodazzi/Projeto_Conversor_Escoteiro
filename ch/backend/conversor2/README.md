# Conversor 2.0 experimental

Esta pasta contém o conversor principal, seus adaptadores de dados e as rotas de coleta de avaliações humanas.

## Como usar

1. Inicie o servidor como de costume com `npm.cmd start` e confirme que a conexão do MongoDB está ativa.
2. Use a seleção manual de especialidades e requisitos em `especialidades.html` e avance para o resultado. O relatório principal é gerado pelo Conversor 2.0.
3. Na página de resultado, abra **Treinar Conversor 2.0** para revisar e classificar candidatos.
4. Confira as marcações antigas, ajuste a seleção se necessário e clique em **Gerar sugestões**.
5. Para cada destino novo, escolha quais requisitos antigos servem como evidência e classifique a combinação como pertinente, parcial ou não pertinente. As avaliações compatíveis já salvas são priorizadas na próxima conversão.

As avaliações ficam na coleção `especialidades.conversor2_feedback`. Cada documento registra o grupo de evidências antigas, o requisito novo, a classificação e datas. Uma avaliação repetida para o mesmo conjunto substitui a anterior.

O classificador local usa regressão logística softmax em JavaScript. Antes de haver exemplos suficientes, ele ordena sugestões com uma busca lexical inicial. O treinamento geral é ativado após pelo menos 12 avaliações e pelo menos duas em cada categoria. Avaliações humanas compatíveis são recuperadas diretamente e priorizadas mesmo antes desse mínimo. Pontuações ordenam sugestões; não são probabilidades calibradas nem validam cumprimento.

## Verificação local

```powershell
npm.cmd run test:conversor2
```
