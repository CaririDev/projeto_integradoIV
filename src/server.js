import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error('PORT deve ser um número inteiro entre 1 e 65535.');
}
const SEED_FILE = fileURLToPath(new URL('./data/negocios.json', import.meta.url));
const DATA_FILE = fileURLToPath(new URL('../.data/negocios.json', import.meta.url));
const MAX_BODY_BYTES = 16 * 1024;
const REQUIRED_FIELDS = ['nome', 'categoria', 'municipio', 'descricao', 'contato'];
let writeQueue = Promise.resolve();

async function loadBusinesses() {
  let content;
  try {
    content = await readFile(DATA_FILE, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    content = await readFile(SEED_FILE, 'utf8');
  }
  const records = JSON.parse(content);
  if (!Array.isArray(records)) {
    throw new Error('O arquivo de dados deve conter uma lista de negócios.');
  }
  return records;
}

async function saveBusinesses(records) {
  await mkdir(new URL('../.data/', import.meta.url), { recursive: true });
  const temporaryFile = `${DATA_FILE}.${randomUUID()}.tmp`;
  await writeFile(temporaryFile, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
  await rename(temporaryFile, DATA_FILE);
}

function queueWrite(operation) {
  const result = writeQueue.then(operation);
  writeQueue = result.catch(() => {});
  return result;
}

function sendJson(response, status, body, extraHeaders = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  response.end(JSON.stringify(body));
}

function sendError(response, status, error, details) {
  const body = { erro: error };
  if (details) body.detalhes = details;
  sendJson(response, status, body);
}

async function readJsonBody(request) {
  const contentType = request.headers['content-type'] ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    const error = new Error('Envie o corpo com Content-Type: application/json.');
    error.status = 415;
    throw error;
  }

  const chunks = [];
  let byteCount = 0;
  for await (const chunk of request) {
    byteCount += chunk.length;
    if (byteCount > MAX_BODY_BYTES) {
      const error = new Error('O corpo da requisição excede 16 KB.');
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    const error = new Error('O corpo da requisição não contém JSON válido.');
    error.status = 400;
    throw error;
  }
}

function validateBusiness(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { mensagem: 'O corpo deve ser um objeto JSON.' };
  }

  const errors = {};
  for (const field of REQUIRED_FIELDS) {
    const value = input[field];
    if (typeof value !== 'string' || value.trim() === '') {
      errors[field] = 'Informe um texto não vazio.';
    } else if (value.trim().length > 300) {
      errors[field] = 'Use no máximo 300 caracteres.';
    }
  }
  return Object.keys(errors).length ? errors : null;
}

function normalizeBusiness(input, id) {
  return {
    id,
    nome: input.nome.trim(),
    categoria: input.categoria.trim(),
    municipio: input.municipio.trim(),
    descricao: input.descricao.trim(),
    contato: input.contato.trim()
  };
}

function includesIgnoreCase(value, search) {
  return value.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR'));
}

async function handleRequest(request, response) {
  const url = new URL(request.url, `http://${request.headers.host ?? 'localhost'}`);
  const pathname = url.pathname.replace(/\/$/, '') || '/';

  if (pathname === '/health' && request.method === 'GET') {
    return sendJson(response, 200, { status: 'ok' });
  }

  if (pathname === '/api/negocios' && request.method === 'GET') {
    const records = await loadBusinesses();
    const categoria = url.searchParams.get('categoria');
    const municipio = url.searchParams.get('municipio');
    const filtered = records.filter((record) =>
      (!categoria || includesIgnoreCase(record.categoria, categoria)) &&
      (!municipio || includesIgnoreCase(record.municipio, municipio))
    );
    return sendJson(response, 200, filtered);
  }

  const match = pathname.match(/^\/api\/negocios\/([^/]+)$/);
  if (match) {
    let id;
    try {
      id = decodeURIComponent(match[1]);
    } catch {
      return sendError(response, 400, 'Identificador de rota inválido.');
    }

    if (request.method === 'GET') {
      const records = await loadBusinesses();
      const business = records.find((record) => record.id === id);
      return business
        ? sendJson(response, 200, business)
        : sendError(response, 404, 'Negócio não encontrado.');
    }

    if (request.method === 'PUT') {
      const input = await readJsonBody(request);
      const errors = validateBusiness(input);
      if (errors) return sendError(response, 400, 'Dados inválidos.', errors);

      const updated = await queueWrite(async () => {
        const records = await loadBusinesses();
        const index = records.findIndex((record) => record.id === id);
        if (index < 0) return null;
        records[index] = normalizeBusiness(input, id);
        await saveBusinesses(records);
        return records[index];
      });
      return updated
        ? sendJson(response, 200, updated)
        : sendError(response, 404, 'Negócio não encontrado.');
    }

    if (request.method === 'DELETE') {
      const deleted = await queueWrite(async () => {
        const records = await loadBusinesses();
        const index = records.findIndex((record) => record.id === id);
        if (index < 0) return false;
        records.splice(index, 1);
        await saveBusinesses(records);
        return true;
      });
      if (!deleted) return sendError(response, 404, 'Negócio não encontrado.');
      response.writeHead(204, { 'Cache-Control': 'no-store' });
      return response.end();
    }

    response.setHeader('Allow', 'GET, PUT, DELETE');
    return sendError(response, 405, 'Método não permitido para esta rota.');
  }

  if (pathname === '/api/negocios' && request.method === 'POST') {
    const input = await readJsonBody(request);
    const errors = validateBusiness(input);
    if (errors) return sendError(response, 400, 'Dados inválidos.', errors);

    const created = await queueWrite(async () => {
      const records = await loadBusinesses();
      const business = normalizeBusiness(input, randomUUID());
      records.push(business);
      await saveBusinesses(records);
      return business;
    });
    return sendJson(response, 201, created, {
      Location: `/api/negocios/${encodeURIComponent(created.id)}`
    });
  }

  if (pathname === '/api/negocios' && !['GET', 'POST'].includes(request.method)) {
    response.setHeader('Allow', 'GET, POST');
    return sendError(response, 405, 'Método não permitido para esta rota.');
  }

  return sendError(response, 404, 'Rota não encontrada.');
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    if (response.headersSent) {
      response.destroy(error);
      return;
    }
    const status = error.status ?? 500;
    if (status >= 500) console.error(error);
    sendError(response, status, status >= 500 ? 'Erro interno do servidor.' : error.message);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`API Empreenda Mais Elas disponível em http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
