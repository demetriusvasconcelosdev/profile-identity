# Profile Identity

Facebook sign-in and profile images in TypeScript with scoped sessions, image decoding and transactional SQLite storage.

## Run locally

Requires Node.js 26 and npm.

```sh
npm ci
npm test
# After configuring the environment
npm start
```

The tests run offline using fake responses, an ephemeral database and generated image bytes. To start the real adapter set `META_APP_ID`, `META_APP_TOKEN` and `META_VERSION` in your shell. Select a supported Graph API version for your app. Keep tokens out of logs and source control. The server refuses to start with missing settings.

## HTTP contract

1. POST `/login/facebook` on `http://127.0.0.1:4102` with a JSON `accessToken` from a Facebook login with email permission.
2. Send the returned local token as `Authorization: Bearer <token>` to GET `/me`. A new login replaces it. Sessions last 30 minutes.
3. PUT raw PNG or JPEG bytes to `/me/picture` with the matching content type, up to 2 MiB. GET retrieves the picture and DELETE restores initials.

## Boundaries

The provider adapter checks the application, expiry and subject. Email collisions across different subjects require separate account recovery. The application owns session and profile policy. The image adapter strips metadata and limits pixel count. A single database write couples the picture and revision, so a failed change leaves no orphan files.

This service targets local development. Live provider verification requires a configured Meta app. Use TLS and review operational limits before deployment.

<!-- fluxo -->
## Perfil e imagem de conta

A execução usou respostas simuladas da Meta para validar o fluxo local. Após o login, consulte o perfil, envie um PNG e remova a foto para restaurar as iniciais.

### Regras de negócio

- A integração exige token de usuário válido para o aplicativo, dentro do prazo, com ID consistente e perfil com nome e e-mail. A sessão local dura 30 minutos.
- O envio aceita JPEG ou PNG de até 2 MB. O tipo declarado deve conferir com o arquivo. A imagem é ajustada para caber em 1024 × 1024 sem ampliação.
- O perfil usa as iniciais quando não há foto e inclui uma versão na URL quando existe uma imagem.

### Fluxo HTTP verificado

| Etapa | Ação | Requisição | HTTP |
| ---: | --- | --- | ---: |
| 1 | Validar identidade | `POST /login/facebook` | 200 |
| 2 | Consultar perfil | `GET /me` | 200 |
| 3 | Enviar foto | `PUT /me/picture` | 200 |
| 4 | Restaurar iniciais | `DELETE /me/picture` | 200 |

### Swagger e exemplos

O [contrato OpenAPI](docs/fluxo/openapi.json) reúne as operações do exemplo e as respostas da execução local em `http://127.0.0.1:4102`. Use credenciais de teste próprias e os valores de sessão devolvidos pela sua instância.

<details>
<summary>Abrir o contrato no Swagger UI local</summary>

Na raiz do repositório, execute o comando abaixo e abra [o Swagger UI](http://127.0.0.1:8091). O contêiner serve a documentação. Inicie a aplicação separadamente para consultar as rotas. As chamadas pelo navegador dependem das permissões de origem da API.

```sh
docker run --rm -p 127.0.0.1:8091:8080 \
  -v "$PWD/docs/fluxo:/exemplos:ro" \
  -e SWAGGER_JSON=/exemplos/openapi.json swaggerapi/swagger-ui
```

</details>

**1. Swagger UI com as operações de perfil e imagem de conta**

![Swagger UI com as operações de perfil e imagem de conta](docs/fluxo/1.png)

**2. Validar identidade no Swagger UI**

![Validar identidade no Swagger UI](docs/fluxo/2.png)
<!-- /fluxo -->
