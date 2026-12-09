# Solicitação de locação de equipamentos

## Pré-requisitos

- Node.js 24
- npm
- MongoDB Community Server

## Configuração e Variáveis de Ambiente

No PowerShell, na raiz do projeto, instale as dependências e crie os arquivos `.env` que ainda não existirem.

```powershell
npm ci
npm --prefix frontend ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
if (-not (Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
```

| Arquivo | Variável | Valor padrão |
| --- | --- | --- |
| `.env` | `MONGODB_URI` | `mongodb://127.0.0.1:27017/escoramento` |
| `.env` | `PORT` | `3001` |
| `.env` | `CORS_ORIGIN` | `http://localhost:3000` |
| `.env` | `UPLOAD_DIR` | `./uploads` |
| `.env` | `ADMIN_API_KEY` | Vazio |
| `frontend/.env` | `NEXT_PUBLIC_API_URL` | `http://localhost:3001` |

Para testar as rotas administrativas, defina `ADMIN_API_KEY` no `.env` da raiz.

## Como Rodar o Projeto

1. Se o MongoDB estiver parado, execute esta linha para iniciar a instalação local em `$env:LOCALAPPDATA\EscoramentoMongoDB`. Mantenha o terminal aberto.

   ```powershell
   & "$env:LOCALAPPDATA\EscoramentoMongoDB\mongod.exe" --bind_ip 127.0.0.1 --port 27017 --dbpath "$env:LOCALAPPDATA\EscoramentoMongoDB\data"
   ```

   Se o MongoDB estiver instalado como serviço do Windows com o nome `MongoDB`, execute `Start-Service MongoDB` em um PowerShell como administrador.

2. Em outro terminal, na raiz do projeto, inicie o backend. Para recarregar ao editar arquivos, use `npm run dev`.

   ```powershell
   npm start
   ```

   Em outro terminal, faça um `GET /health` e confirme que a resposta é HTTP 200.

   ```powershell
   curl.exe -i http://localhost:3001/health
   ```

3. Na raiz do projeto, inicie o frontend em outro terminal.

   ```powershell
   npm --prefix frontend run dev
   ```

   Acesse [http://localhost:3000](http://localhost:3000).

Para rodar os testes automatizados do backend, execute na raiz do projeto após instalar as dependências. A suíte sobe o servidor de teste automaticamente e dispensa uma instância do MongoDB.

```powershell
npm test
```

Para compilar o frontend, execute na raiz do projeto.

```powershell
npm --prefix frontend run build
```

## Rotas da API

### Rotas do Cliente

| Método | Rota | Descrição |
| --- | --- | --- |
| POST | `/api/requests` | Cria uma solicitação. |
| POST | `/api/requests/lookup` | Consulta uma solicitação por código e token. |
| GET | `/api/requests/:code/attachments/:attachmentId` | Baixa um anexo da solicitação. |

### Rotas Administrativas

Envie o header `x-admin-key` com o valor de `ADMIN_API_KEY`.

| Método | Rota | Descrição |
| --- | --- | --- |
| POST | `/api/admin/auth/verify` | Valida a chave administrativa. |
| GET | `/api/admin/requests` | Lista solicitações. |
| GET | `/api/admin/requests/:code` | Consulta uma solicitação. |
| PATCH | `/api/admin/requests/:code` | Edita uma solicitação. |
| PATCH | `/api/admin/requests/:code/status` | Atualiza o status da solicitação. |
| GET | `/api/admin/requests/:code/attachments/:attachmentId` | Baixa um anexo. |
| POST | `/api/admin/requests/:code/attachments` | Adiciona anexos. |
| PUT | `/api/admin/requests/:code/attachments/:attachmentId` | Substitui um anexo. |
| DELETE | `/api/admin/requests/:code/attachments/:attachmentId` | Remove um anexo. |

## Decisões

1. **Uso de hash SHA-256 para o token da solicitação.** O MongoDB armazena apenas o hash do token. Em caso de vazamento do banco, o valor original do token fica fora dos dados expostos.
2. **Exibição única do token de acesso.** O token é exibido a quem criou a solicitação, no momento do cadastro [1]. Terceiros que tenham apenas o código da solicitação não conseguem recuperar o token.
3. **Uso de modais no lugar de telas separadas.** A interface foi concentrada em duas rotas principais (`/` e `/admin`), resolvendo confirmação, consulta, autenticação e gerenciamento de pedidos em modais para manter o fluxo enxuto dentro do prazo sugerido.

## Limitações conhecidas e o que faria diferente com mais tempo

### Limitações conhecidas
- **Armazenamento local em vez de AWS S3:** Por não ter vivência prévia com o AWS S3 e para respeitar o tempo sugerido para o desafio, priorizei entregar os fluxos essenciais com armazenamento privado em disco (`./uploads`), mantendo a lógica isolada no `storageService.js`. Embora funcione para execução e testes locais, isso impede o escalonamento horizontal do backend (múltiplas instâncias não compartilhariam os mesmos arquivos).
- **Autenticação administrativa simplificada:** O acesso à área administrativa utiliza uma única `ADMIN_API_KEY` compartilhada. Não há cadastro individual de operadores, controle de permissões por perfil nem registro de auditoria indicando qual usuário realizou cada edição ou mudança de status.
- **Consulta sem recuperação de token e sem histórico do cliente:** Como não há login para clientes, o token de acesso é exibido apenas uma vez na criação. Caso o cliente perca o código ou o token, não existe fluxo automático de recuperação, nem uma listagem agrupando todas as solicitações abertas de um mesmo solicitante.
- **Reconciliação de arquivos pendentes:** Ao remover um anexo, eventuais falhas de exclusão física no disco são registradas para nova tentativa, mas ainda não há um processo agendado em segundo plano para limpar automaticamente esses arquivos órfãos.
- **Ambiente local e ausência de notificações:** A aplicação está preparada apenas para execução local (sem deploy em nuvem) e não envia notificações por e-mail quando o status da solicitação é atualizado.

### O que faria diferente com mais tempo
- **Integração completa com AWS S3:** Estudaria e implementaria o envio dos arquivos via SDK da AWS para um bucket privado no S3, controlando os downloads por URLs pré-assinadas com tempo de expiração curto ou stream autenticado pelo backend.
- **Autenticação por usuário e trilha de auditoria:** Substituiria a chave única por autenticação com contas individuais de operadores (JWT ou sessão segura) e registraria o histórico de alterações de status com autor e data.
- **Experiência do cliente e notificações:** Implementaria envio de e-mail transacional com o código/token na criação da solicitação e a cada mudança de status, além de uma opção de acesso por *magic link* para o cliente visualizar todas as suas solicitações.
- **Worker de limpeza e infraestrutura:** Adicionaria uma rotina em segundo plano para reprocessar exclusões de arquivos que falharam e configuraria containers (Docker/Docker Compose) junto com pipeline de CI para rodar os testes automaticamente.

## Uso de IA

- **Ferramentas utilizadas:** [Codex - OpenAi].
- **Atividades em que a IA ajudou:**
  1. **Criação do frontend e estilização das telas:** Aceleração da montagem da interface e dos modais em Next.js, permitindo poupar tempo de desenvolvimento visual e focar na lógica principal da aplicação.
  2. **Estruturação das rotas:** Apoio na organização do roteamento no frontend e no backend para garantir que as chamadas apontassem corretamente entre as telas e a API.
  3. **Criação dos endpoints:** Auxílio na escrita inicial das rotas e controladores da API para criação, consulta, listagem, edição, transição de status e manipulação de anexos.
  4. **Criação dos testes automatizados:** Apoio na escrita dos testes unitários e de fluxo da API para validar regras de transição de status, verificação de arquivos e autenticação administrativa.
  5. **Criação e revisão do `README.md`:** Auxílio na organização do passo a passo para rodar o projeto do zero, além da revisão ortográfica e clareza das instruções.
- **Como as respostas e o código foram validados:** Todo o código gerado foi revisado antes de ser integrado ao projeto e validado na prática por meio da execução da suíte de testes (`npm test`), do build do frontend e da verificação manual dos endpoints (`/health`, rotas do cliente e rotas administrativas com `ADMIN_API_KEY`).