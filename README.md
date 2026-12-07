# Solicitação de locação de equipamentos

Na Etapa 1, o backend Express inicializa o banco MongoDB e disponibiliza o endpoint `GET /health`. O frontend Next.js com TypeScript está preparado para receber as telas na Etapa 2.

## Preparar o projeto

Use Node.js 24 com npm. No PowerShell, a partir da raiz do projeto, execute os comandos abaixo. Se já existir um `.env`, ele será preservado.

```powershell
npm.cmd ci
npm.cmd --prefix frontend ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

A configuração local usa `mongodb://127.0.0.1:27017/escoramento`, a porta `3001` no backend e a pasta privada `./uploads`. Se usar outro servidor MongoDB, ajuste `MONGODB_URI` no `.env`.

## Iniciar o MongoDB

Confira se o MongoDB já está ouvindo na porta local.

```powershell
Test-NetConnection 127.0.0.1 -Port 27017 -InformationLevel Quiet
```

Se o resultado for `True`, prossiga para o backend. Se for `False`, use a opção que corresponde à sua instalação.

- **Instância local já configurada neste computador.** Rode os comandos abaixo e mantenha esse terminal aberto. Os dados ficam em `%LOCALAPPDATA%\EscoramentoMongoDB\data`.

  ```powershell
  $mongoLocal = Join-Path $env:LOCALAPPDATA 'EscoramentoMongoDB'
  & (Join-Path $mongoLocal 'mongod.exe') --bind_ip 127.0.0.1 --port 27017 --dbpath (Join-Path $mongoLocal 'data')
  ```

- **MongoDB instalado como serviço do Windows.** Em um PowerShell como administrador, rode `Start-Service MongoDB`. Em uma máquina nova, instale o MongoDB Community Server com a opção **Install MongoD as a Service**. O Compass pode ser instalado à parte. [Guia de instalação do MongoDB no Windows](https://www.mongodb.com/docs/manual/administration/install-community-windows/)

## Rodar e testar o backend

Em outro terminal, na raiz do projeto, execute:

```powershell
npm.cmd start
```

Use `npm.cmd run dev` para reiniciar o backend automaticamente ao editar os arquivos. Na inicialização, ele conecta ao MongoDB e cria o banco `escoramento`, a coleção `requests` e o índice único de `code` conforme necessário.

Em outro terminal, teste o endpoint:

```powershell
curl.exe -i http://127.0.0.1:3001/health
```

Com o banco acessível, a resposta é HTTP `200`.

```json
{"status":"ok","database":"connected"}
```

Se aparecer `ECONNREFUSED 127.0.0.1:27017` ao iniciar, confira se a instância do MongoDB está ativa e se o endereço corresponde a `MONGODB_URI` no `.env`. Depois, rode novamente `npm.cmd start`.

Para visualizar a coleção, abra o Compass, clique em **Add new connection** e conecte a `mongodb://127.0.0.1:27017`. Abra **escoramento** e selecione **requests**.

## Rodar o frontend

Na raiz, execute `npm.cmd --prefix frontend run dev`. O Next.js usa a porta `3000` por padrão. A rota inicial ainda não existe nesta etapa, então a página de entrada retorna `404`.

Para validar a compilação, execute `npm.cmd --prefix frontend run build`.
