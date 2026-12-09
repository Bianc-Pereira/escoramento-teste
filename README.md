# Solicitação de locação de equipamentos

O Portal do Cliente permite enviar solicitações de locação com anexos, consultar o status com código e token de acesso e baixar os arquivos enviados.

## Preparar o projeto

Use Node.js 24 com npm. No PowerShell, a partir da raiz do projeto, execute os comandos abaixo. Se já existir um `.env`, ele será preservado.

```powershell
npm.cmd ci
npm.cmd --prefix frontend ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
if (-not (Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
```

A configuração local usa `mongodb://127.0.0.1:27017/escoramento`, a porta `3001` no backend e a pasta privada `./uploads`. Se usar outro servidor MongoDB, ajuste `MONGODB_URI` no `.env`. Se mudar o endereço do backend, ajuste `NEXT_PUBLIC_API_URL` em `frontend/.env`. Se mudar o endereço do frontend, ajuste `CORS_ORIGIN` no `.env` da raiz. Reinicie os processos após alterar as variáveis.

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

Com o backend rodando, abra outro terminal na raiz do projeto e execute:

```powershell
npm.cmd --prefix frontend run dev
```

Abra [o portal em localhost:3000](http://localhost:3000). Se a porta local estiver ocupada, libere-a ou ajuste `CORS_ORIGIN` para a porta usada pelo Next.js.

## Testar envio, consulta e download

1. Preencha os quatro campos obrigatórios. Para testar o download, selecione um PDF, PNG ou JPEG de até 10 MB. É possível enviar até cinco arquivos.
2. Clique em **Enviar Solicitação**. Copie o **Código** e o **Token de Acesso** do modal antes de fechá-lo. O token é exibido uma vez.
3. Clique em **Consultar Solicitação**, cole o código e o token, e clique em **Consultar**. O resultado deve mostrar o status **Pendente**, as datas, os dados informados e os anexos.
4. Ao lado de um anexo, clique em **Baixar** para testar o download autenticado.

Para validar a compilação do frontend, execute `npm.cmd --prefix frontend run build`.
