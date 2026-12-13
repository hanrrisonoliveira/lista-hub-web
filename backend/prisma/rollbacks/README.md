# Reversão de migrações

Os scripts são procedimentos manuais de emergência, não são executados no deploy. Nunca reverta um banco em uso pela versão nova da API. A opção preferencial é restaurar a versão anterior da aplicação mantendo o esquema compatível ou publicar uma correção aditiva.

Antes de uma reversão:

1. Identifique o banco, a versão publicada e as migrações aplicadas. Interrompa escritas, API e workers.
2. Faça backup completo e restaure uma cópia em banco isolado. Confirme contagens e dados críticos; um backup não testado não satisfaz este pré-requisito.
3. Exporte dados que o rollback remove. Restrinja o acesso ao backup/exportação e use criptografia: usuários incluem hashes de senha, sessões e tokens incluem hashes de autenticação.
4. Execute o roteiro e a versão anterior da aplicação nessa cópia antes de executar em produção.
5. Reverta as migrações necessárias em ordem inversa. Não use CASCADE para contornar dependências. Use psql com ON_ERROR_STOP e o arquivo exato aprovado para o banco correto.
6. Confirme o esquema e os dados preservados. Só então ajuste o histórico Prisma com `prisma migrate resolve --rolled-back <nome>` para cada migração revertida. O comando não reverte SQL e não deve ser usado antecipadamente.
7. Gere o cliente Prisma da versão anterior, publique essa versão e valide login, leituras e escritas antes de reabrir o tráfego.

| Migração | Efeito da reversão | Recuperação dos dados removidos |
|---|---|---|
| auth | Remove contas e sessões; somente após todas as dependências | Restaurar o backup completo para retornar ao estado anterior à reversão |
| shopping_lists | Remove listas e produtos | Exportar ambos ou restaurar o backup completo |
| planning | Remove catálogos e modelos; preserva listas e produtos | Exportar categorias, marcas, modelos e itens com IDs e relações |
| security | Remove throttle de login e lastSeenAt; sessões já expiradas continuam expiradas | Não reativar sessões antigas; exigir novo login |
| password_recovery | Remove tokens, fila de email e throttles; senhas alteradas permanecem | Solicitar novos links; não restaurar tokens expirados/consumidos |
| purchased_quantity | Remove quantidade comprada; preserva flags de comprado/pendente | Exportar id, quantity, purchasedQuantity, purchased e restaurar quantidades após reaplicação |
| request_rate_limit | Remove contadores temporários por IP; preserva throttles por email | Restaurar a versão anterior da aplicação; os contadores começam novamente ao reaplicar |
| list_lifecycle | Remove datas de finalização e arquivamento; preserva listas e produtos | Exportar id, completedAt e archivedAt; restaurar as datas por ID após reaplicação |
| list_category | Remove a categoria da lista; preserva categorias dos produtos | Exportar id e category; restaurar os nomes por ID após reaplicação |
| list_categories_catalog | Remove o cadastro de categorias de listas; preserva os nomes nas listas | Exportar o catálogo completo, inclusive categorias sem listas; restaurar os registros após reaplicação |
| item_note | Remove o detalhe dos produtos das listas e do modelo mensal; preserva os demais campos | Exportar id e note de ShoppingItem e MonthlyTemplateItem; restaurar por ID após reaplicação |
| category_position | Remove a ordem das categorias no mercado; as listas voltam a agrupar em ordem alfabética | Exportar id e position de Category; restaurar por ID após reaplicação |
| list_types | Remove o tipo das listas, as categorias e os modelos que não são MARKET e os modelos MARKET extras (fica o mais antigo de cada conta); listas SHOPPING/CHECKLIST e seus itens viram listas comuns | Exportar id e type de ShoppingList, e as categorias, os modelos e os itens de modelo que serão removidos (não MARKET e MARKET extras); restaurar por ID após reaplicação |

Ao reverter list_lifecycle, a versão anterior pode voltar a permitir edição de listas
antes finalizadas ou arquivadas. Mantenha as escritas suspensas até restaurar e validar
as datas exportadas. A reaplicação infere apenas listas com todos os produtos comprados;
não recupera finalizações parciais nem arquivamentos. Restaure completedAt e archivedAt
juntos para respeitar a constraint. Reverta list_categories_catalog antes de list_category.

Na reaplicação de purchased_quantity, a migração preenche compras completas com a quantidade planejada. Isso não recupera compras parciais ou excedentes. Com as escritas ainda suspensas, importe a exportação pelo ID do produto, atualizando purchasedQuantity e purchased juntos e respeitando as constraints. Não aplique exportações antigas sobre produtos já editados após reabrir o tráfego.

Os testes `migration-rollbacks.test.ts` executam todas as migrações, cada rollback em ordem inversa e a reaplicação em schema isolado dentro de uma transação, além da restauração das quantidades exportadas. Testam a mecânica SQL; a restauração completa de um backup do provedor e o retorno da aplicação precisam ser ensaiados na infraestrutura de produção.
