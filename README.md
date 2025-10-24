# StreamZ Backend

Backend da plataforma de vídeos StreamZ.

## Configuração

1. Clone o repositório
2. Instale as dependências: `npm install`
3. Copie `.env.example` para `.env` e configure as variáveis
4. Inicie o servidor: `npm start`

## Variáveis de Ambiente

- `PORT`: Porta do servidor (padrão: 5000)
- `UPLOAD_DIR`: Diretório para uploads (padrão: uploads)
- `CORS_ORIGIN`: Origem permitida para CORS

## API

### Vídeos
- `POST /api/upload`: Upload de vídeo
- `GET /api/videos`: Listar vídeos
- `GET /api/videos/:id`: Obter vídeo
- `PUT /api/videos/:id`: Atualizar vídeo
- `DELETE /api/videos/:id`: Excluir vídeo

### Perfis
- `POST /api/profiles`: Criar perfil
- `GET /api/profiles/:id`: Obter perfil
- `PUT /api/profiles/:id`: Atualizar perfil
- `DELETE /api/profiles/:id`: Excluir perfil
- `POST /api/profiles/:id/avatar`: Upload de avatar
- `POST /api/profiles/:id/banner`: Upload de banner

### Outros
- `POST /api/founder/verify`: Verificar código de fundador
- `POST /api/logs`: Salvar log
- `GET /api/health`: Status da API