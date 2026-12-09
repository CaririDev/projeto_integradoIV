# Empreenda Mais Elas

O **Empreenda Mais Elas** é uma proposta de plataforma de apoio a mulheres empreendedoras. Este repositório reúne a página inicial do projeto e uma API RESTful demonstrativa para divulgar e administrar negócios liderados por mulheres.

## API REST

A API usa o módulo HTTP nativo do Node.js, sem dependências externas. Ela expõe operações de consulta, cadastro, atualização e remoção de negócios. Os dados iniciais são exemplos fictícios; alterações feitas pela API ficam salvas localmente em `.data/negocios.json` e permanecem após reiniciar o servidor.

### Executar localmente

Requisitos: Node.js 20 ou superior e npm.

Na pasta do projeto, execute:

```bash
npm run api
```

O servidor ficará disponível em `http://localhost:3000`. Para escolher outra porta, defina a variável `PORT` antes de iniciar. Pare o servidor com `Ctrl+C`.

### Rotas principais

| Método | Rota | Descrição | Resposta de sucesso |
| --- | --- | --- | --- |
| `GET` | `/api/negocios` | Lista negócios; aceita filtros `categoria` e `municipio` | `200 OK` |
| `GET` | `/api/negocios/:id` | Consulta um negócio pelo identificador | `200 OK` |
| `POST` | `/api/negocios` | Cadastra um negócio | `201 Created` |
| `PUT` | `/api/negocios/:id` | Substitui os dados de um negócio | `200 OK` |
| `DELETE` | `/api/negocios/:id` | Remove um negócio | `204 No Content` |
| `GET` | `/health` | Verifica se o servidor está ativo | `200 OK` |

A documentação completa dos recursos, campos, filtros, códigos HTTP, exemplos e contrato OpenAPI está em [docs/API.md](docs/API.md) e [docs/openapi.yaml](docs/openapi.yaml).

### Exemplos de requisição e resposta

Liste os negócios:

```bash
curl http://localhost:3000/api/negocios
```

Exemplo de resposta:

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

Cadastre um negócio. Os cinco campos do corpo são obrigatórios:

```bash
curl -X POST http://localhost:3000/api/negocios -H "Content-Type: application/json" --data '{"nome":"Costura da Vila","categoria":"Moda","municipio":"Barbalha","descricao":"Roupas e ajustes feitos sob encomenda.","contato":"contato@costura-da-vila.example"}'
```

A API responde com `201 Created`, o objeto criado (incluindo o `id` gerado) e o cabeçalho `Location` com o endereço para consultá-lo. Use esse `id` nas operações `GET`, `PUT` e `DELETE`.

Atualize um negócio enviando todos os campos novamente:

```bash
curl -X PUT http://localhost:3000/api/negocios/negocio-demo-01 -H "Content-Type: application/json" --data '{"nome":"Ateliê Aurora Criativa","categoria":"Artesanato","municipio":"Juazeiro do Norte","descricao":"Peças autorais para decoração e presentes.","contato":"contato@atelie-aurora.example"}'
```

Remova um negócio:

```bash
curl -X DELETE http://localhost:3000/api/negocios/negocio-demo-01
```

Para filtrar por categoria ou município, use parâmetros de consulta, por exemplo `GET /api/negocios?categoria=artesanato&municipio=Juazeiro`.

### Como testar manualmente

1. Em um terminal, execute `npm run api`.
2. Em outro terminal, consulte `http://localhost:3000/health` e depois `http://localhost:3000/api/negocios`.
3. Faça um `POST`, copie o `id` retornado, atualize esse registro com `PUT`, consulte com `GET /api/negocios/:id` e remova com `DELETE`.
4. Consulte a lista novamente. A resposta deve refletir a remoção. Também é possível repetir a consulta após reiniciar o servidor para conferir a persistência local.

Requisições de escrita devem usar `Content-Type: application/json`. Campos obrigatórios ausentes ou inválidos retornam `400 Bad Request`; um identificador inexistente retorna `404 Not Found`; métodos não aceitos retornam `405 Method Not Allowed`. As respostas de erro usam JSON com a chave `erro`.

### Possíveis usos da nossa API

Uma associação de mulheres empreendedoras do Cariri poderia usar esta API para manter um catálogo simples de negócios locais. A equipe cadastraria nome, categoria, município, descrição e contato, enquanto clientes e parceiros consultariam ou filtrariam as iniciativas para encontrar artesanato, alimentação, moda e outros serviços. Em uma etapa futura, o catálogo poderia alimentar um site ou aplicativo e apoiar feiras e redes de compra local. Os dados incluídos neste repositório são fictícios e servem apenas para demonstração.

## Site

Para gerar a versão estática da página inicial, execute:

```bash
npm run build
```

O comando gera `dist/`. O site é publicado pelo GitHub Actions em pushes para `main`, depois da configuração do GitHub Pages com **GitHub Actions** como origem.

## Integração contínua

O workflow está em `.github/workflows/ci.yml`. Ele instala as dependências e executa lint, testes automatizados e build em pushes para `main` e em pull requests direcionados a essa branch. Em pushes para `main`, também publica o conteúdo de `dist/` no GitHub Pages.

## Execução da página e da API

A página estática publicada no GitHub Pages e a API são processos separados. `npm run api` executa a API localmente; o deploy atual do GitHub Pages publica somente o site estático. A API deste EP2 é uma demonstração local, com persistência em arquivo, e não possui autenticação nem hospedagem pública configurada.

## COMPONENTE EXTENSIONISTA
 Possíveis usos da nossa API:
 Escrevemos a seção pensando em pessoas e organizações reais da nossa região: Dona Socorro, doceira em Lavras da Mangabeira, que vende bolos pelo WhatsApp e anota encomendas num caderno. Com um aplicativo que usa a API, ela cadastra os bolos uma vez ( POST /produtos ), muda o preço quando o açúcar sobe ( PUT /produtos/{id} ) e recebe pedidos com o total já calculado ( POST /pedidos ). A trilha inicial ( POST /trilhas ) começa por alfabetização digital e precificação. Um ponto de atendimento do SEBRAE ou uma secretaria municipal, que publica cursos, bolsas e crédito em /parcerias/ofertas e vê pelas métricas o que as empreendedoras da região procuram. Uma cooperativa ou feira de artesãs, que monta uma vitrine única com GET /produtos e GET /anuncios e a mostra no site, num totem no evento ou num bot de WhatsApp, já que a API não depende de uma interface específica. Em todos os casos, a API organiza vendas, aprendizado e oportunidades de quem empreende sozinha e com pouco tempo, sem exigir que ela entenda de tecnologia. 

