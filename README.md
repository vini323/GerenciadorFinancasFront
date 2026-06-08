# Gerenciador de Finanças — App Mobile

Aplicativo mobile para gerenciamento de vendas, clientes, produtos e vendedores, construído com **React Native + Expo** e **Appwrite** como backend.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Framework | React Native 0.76 + Expo 52 |
| Linguagem | TypeScript (strict mode) |
| Navegação | Expo Router (file-based) |
| Backend | Appwrite (BaaS) |
| Fontes | Google Fonts — Poppins + Inter |

## Funcionalidades

- **Vendas** — Registre vendas associando cliente, vendedor e produtos
- **Clientes** — Cadastro completo com nome e telefone
- **Produtos** — Catálogo com nome e preço
- **Vendedores** — Gestão da equipe de vendas
- CRUD completo em todas as telas (criar, editar, excluir)
- Pull-to-refresh em todas as listagens

## Pré-requisitos

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- Conta no [Appwrite Cloud](https://cloud.appwrite.io) com banco e coleções configuradas

## Como rodar

```bash
# 1. Clone o repositório
git clone https://github.com/vini323/GerenciadorFinancasFront.git
cd GerenciadorFinancasFront

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example .env
# Edite o .env com suas credenciais do Appwrite

# 4. Inicie o projeto
npx expo start
```

Escaneie o QR Code com o app **Expo Go** (iOS/Android) ou rode no emulador.

## Estrutura do projeto

```
app/
  _layout.tsx          # Layout raiz (fontes, tema)
  (tabs)/
    _layout.tsx        # Navegação por abas
    vendas.tsx         # Tela de vendas
    clientes.tsx       # Tela de clientes
    produtos.tsx       # Tela de produtos
    vendedores.tsx     # Tela de vendedores
src/
  constants/
    theme.ts           # Paleta de cores centralizada
  lib/
    appwrite.ts        # Configuração do cliente Appwrite
  services/
    appwriteCrud.ts    # Funções CRUD para todas as entidades
  types/
    entities.ts        # Tipos TypeScript das entidades
styles/
  font.ts              # Tipografia
```

## Variáveis de ambiente

Copie `.env.example` para `.env` e preencha:

```env
EXPO_PUBLIC_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
EXPO_PUBLIC_APPWRITE_PROJECT_ID=...
EXPO_PUBLIC_APPWRITE_DATABASE_ID=...
EXPO_PUBLIC_APPWRITE_COLLECTION_CLIENTES=...
EXPO_PUBLIC_APPWRITE_COLLECTION_PRODUTOS=...
EXPO_PUBLIC_APPWRITE_COLLECTION_VENDEDORES=...
EXPO_PUBLIC_APPWRITE_COLLECTION_VENDAS=...
```

> **Nunca** suba o arquivo `.env` com credenciais reais para o repositório.

## Build de produção

Utilize o [Expo Application Services (EAS)](https://expo.dev/eas):

```bash
npm install -g eas-cli
eas build --platform android   # ou ios
```

## Licença

MIT
