# Documentação da API

## Visão geral

A API REST do Empreenda Mais Elas disponibiliza o recurso `negocios`, representado por objetos JSON. O servidor usa HTTP nativo do Node.js 20 ou superior, sem bibliotecas adicionais. A URL base local é `http://localhost:3000`.

Inicie o servidor com `npm run api`. A implementação está em `src/server.js`. O arquivo OpenAPI 3.1 com o contrato das rotas está em [openapi.yaml](openapi.yaml).

## Recurso `negocio`

| Campo | Tipo | Obrigatório no POST/PUT | Descrição |
| --- | --- | --- | --- |
| `id` | string | Não | Identificador gerado pela API no cadastro. Deve ser usado na URL das operações individuais. |
| `nome` | string | Sim | Nome do negócio. |
| `categoria` | string | Sim | Área de atuação, como artesanato ou alimentação. |
| `municipio` | string | Sim | Município onde o negócio atua. |
| `descricao` | string | Sim | Breve apresentação do negócio. |
| `contato` | string | Sim | E-mail, perfil ou outro meio de contato. |

Os cinco campos enviados devem ser textos não vazios com até 300 caracteres. `PUT` substitui integralmente os campos editáveis, portanto deve receber o objeto completo. O `id` do corpo é ignorado; a URL determina qual registro é atualizado.

## Rotas

### `GET /health`

Verifica a disponibilidade do processo.

Resposta `200 OK`:

```json
{"status":"ok"}
```

### `GET /api/negocios`

Retorna uma lista JSON. Sem parâmetros, lista todos os registros. Os parâmetros opcionais `categoria` e `municipio` filtram por correspondência parcial, sem diferenciar maiúsculas de minúsculas.

Exemplo: `GET /api/negocios?categoria=artesanato&municipio=Juazeiro`.

Resposta `200 OK`:

```json
[
  {
    "id": "negocio-demo-01",
    "nome": "Ateliê Aurora",
    "categoria": "Artesanato",
    "municipio": "Juazeiro do Norte",
    "descricao": "Peças artesanais feitas à mão para decoração e presentes.",
    "contato": "contato@atelie-aurora.example"
  }
]
```

### `GET /api/negocios/{id}`

Retorna o objeto correspondente ao identificador. Responde `404 Not Found` quando o registro não existe.

Exemplo: `GET /api/negocios/negocio-demo-01`.

### `POST /api/negocios`

Cria um registro. Envie `Content-Type: application/json` e um corpo com `nome`, `categoria`, `municipio`, `descricao` e `contato`.

```json
{
  "nome": "Costura da Vila",
  "categoria": "Moda",
  "municipio": "Barbalha",
  "descricao": "Roupas e ajustes feitos sob encomenda.",
  "contato": "contato@costura-da-vila.example"
}
```

Resposta `201 Created`: objeto criado com identificador gerado. A resposta inclui o cabeçalho `Location` com a rota individual do novo negócio. Corpo inválido retorna `400 Bad Request`; corpo acima de 16 KB retorna `413 Payload Too Large`; tipo de conteúdo ausente ou incompatível retorna `415 Unsupported Media Type`.

### `PUT /api/negocios/{id}`

Substitui os dados editáveis do registro. O corpo JSON tem a mesma estrutura obrigatória do `POST`. Retorna `200 OK` com o objeto atualizado ou `404 Not Found` caso o identificador não exista.

### `DELETE /api/negocios/{id}`

Remove o registro. Retorna `204 No Content` sem corpo ou `404 Not Found` caso o identificador não exista.

## Erros e códigos HTTP

Erros são JSON. Exemplo de validação:

```json
{
  "erro": "Dados inválidos.",
  "detalhes": {
    "nome": "Informe um texto não vazio."
  }
}
```

| Código | Significado |
| --- | --- |
| `200` | Consulta ou atualização concluída. |
| `201` | Cadastro concluído; resposta informa a rota do recurso. |
| `204` | Remoção concluída, sem corpo de resposta. |
| `400` | JSON malformado ou dados obrigatórios inválidos. |
| `404` | Rota ou identificador não encontrado. |
| `405` | Método HTTP não permitido para a rota; o cabeçalho `Allow` informa os métodos aceitos. |
| `413` | Corpo da requisição maior que 16 KB. |
| `415` | Requisição de escrita não enviada como JSON. |
| `500` | Erro inesperado no servidor ou no arquivo local de dados. |

## Persistência dos dados

Os registros fictícios iniciais são lidos de `src/data/negocios.json`. A primeira alteração cria `.data/negocios.json`; a partir daí esse arquivo local é a fonte dos dados e preserva os cadastros entre reinicializações. O diretório `.data/` está no `.gitignore` para não versionar dados de execução local.
