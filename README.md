# Controle financeiro (front-end)

Protótipo de um sistema de controle de gastos para empresas e para uso pessoal.

**Demonstração:** https://joaomoraes01.github.io/controle-financeiro-frontend/

## Duas versões

| Versão | Para quem | Código | Site |
|---|---|---|---|
| V1 | Empresas e demonstração | `index.html` desta branch | [abrir](https://joaomoraes01.github.io/controle-financeiro-frontend/) |
| V2 | Uso pessoal, com login, banco de dados, avisos e uso sem internet | branch [`v2-uso-pessoal`](https://github.com/JoaoMoraes01/controle-financeiro-frontend/tree/v2-uso-pessoal) | [abrir](https://joaomoraes01.github.io/controle-financeiro-frontend/v2/) |

Há dois `index.html` porque cada um é de uma versão. A pasta `v2/` é a cópia publicada da V2: não edite nela, edite na branch `v2-uso-pessoal`. A descrição completa da V2 está no README daquela branch.

**O restante deste arquivo descreve a V1.**

## Funcionalidades

- Criação de conta e login (somente demonstração)
- Painel personalizável: caixas que podem ser movidas, redimensionadas e ocultadas
- Lucro, entradas, gastos, gráfico por categoria e histórico por mês
- Cadastro, edição e exclusão de gastos e entradas
- Categorias de gasto e orçamentos definidos pelo usuário
- Campos próprios por tipo: Clientes, Produtos, Alunos, Pedidos e Outros
- Modo de uso pessoal com metas para guardar dinheiro
- Relatórios em PDF, Excel e Word
- Modo claro e escuro, menu recolhível e foto de perfil
- Layout para celular (navegação inferior e tabelas em cartões), tablet e computador

## Como usar

Abra a demonstração, ou o arquivo `index.html` no navegador, e clique em **Criar conta**.
A opção de dados de exemplo já vem marcada.

A exportação de relatórios precisa de internet.

## Tecnologias

HTML, CSS e JavaScript em um único arquivo, sem etapa de build.
[ExcelJS](https://github.com/exceljs/exceljs), [jsPDF](https://github.com/parallax/jsPDF) e [docx](https://github.com/dolanmiu/docx) são carregadas na hora de exportar.

## Limitações

Não há servidor nem banco de dados. Contas e lançamentos ficam no armazenamento do próprio
navegador, sem segurança real. **Não use senhas verdadeiras nem dados sigilosos.**

## Próximos passos

- Equipe, administrador e permissões
- Contas a pagar e a receber, e gastos recorrentes
- Estoque (opcional)
- Back-end com banco de dados
