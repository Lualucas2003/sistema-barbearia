# Banco de dados — Sistema de Barbearia

Esquema em [schema.sql](schema.sql) (PostgreSQL). Cobre tudo que o sistema usa hoje.

## Como criar
```bash
createdb barbearia
psql barbearia -f db/schema.sql
```

## Estrutura (nomes em PT-BR)

**Plataforma (sistema pai)**
| Tabela | Guarda |
|---|---|
| `modulos` | Catálogo fixo de módulos (já vem populado pelo seed) |
| `automacoes` | Automações contratáveis (nome, descrição, preço) |
| `unidades` | **Cada unidade** (id próprio + slug). Nome, logo, Instagram, localização, **login do admin**, **cobrança** (mensalidade/implementação/desconto) e **aparência** (tema, modo, cor/imagem de fundo, opacidade, desfoque — barbeiros e cliente) |
| `unidade_modulos` | Módulos liberados por unidade (N:N) |
| `unidade_automacoes` | Automações contratadas por unidade (N:N) |
| `pagamentos_mensalidade` | Pagamentos da mensalidade via PIX (com comprovante) |

**Por unidade (operacional)**
| Tabela | Tipo em `src/types.ts` |
|---|---|
| `barbeiros` | `Barber` (com email/senha de login) |
| `servicos` | `Service` |
| `agendamentos` + `agendamento_servicos` | `Appointment` (serviços em N:N) |
| `fila_espera` + `fila_servicos` | `QueueEntry` (lista de espera, com `codigo`) |
| `estoque` | `StockItem` |
| `dias_fechados` | `ShopConfig.closedDaysOfWeek` |
| `datas_especiais` | `DayConfig` |

> Os **valores** dos enums (status, tipo de desconto, durabilidade) seguem o que o
> app usa em `src/types.ts` (ex.: `'scheduled'`, `'waiting'`, `'percent'`), para
> mapear direto sem conversão.

## Integração com o app
Hoje os dados ficam no `localStorage` através de **uma única camada**:
- [src/data/store.ts](../src/data/store.ts) — leitura/escrita
- [src/data/central.ts](../src/data/central.ts) — agregações do painel pai

Para plugar o banco, troque essas funções por chamadas à sua API/SQL (o id da
unidade já é gerado por `gen_random_uuid()` no banco). O restante do sistema
(componentes, contextos, módulos) não precisa mudar.

## Observações
- `logo_url`, `bg_image_url`, `receipt_url` aceitam data URL; em produção, o
  ideal é guardar o arquivo em storage de objetos e salvar só a URL.
- Filhos da unidade têm `ON DELETE CASCADE`: excluir a unidade limpa tudo.
- `slug` é único — use-o nas URLs públicas (`#/empresa/<slug>` e `#/barbearia/<slug>`).
