# VendeJá 📱

Aplicativo mobile em **React Native (CLI puro, sem Expo)** + **JavaScript** para criar anúncios de venda de forma rápida, usando as **fotos e textos do próprio usuário**.

> 🛡️ **Privacidade primeiro:** a IA é usada **apenas para gerar textos** (título, descrição e sugestão de preço). **Nenhuma foto do produto é enviada para serviços de IA generativa de imagem.** A arte final do anúncio é montada e capturada **localmente no dispositivo**.

---

## ✨ Funcionalidades (MVP)

- **Autenticação** com e-mail/senha (Firebase Auth) + redefinição de senha por e-mail.
- **Criação de anúncio em 4 passos:**
  1. Selecionar fotos (câmera ou galeria, múltiplas).
  2. Informações do produto (nome, estado, tempo de uso, cidade, preço, acessórios, defeitos).
  3. IA gera título, descrição e sugestão de preço — **só texto** — com revisão/edição manual.
  4. Arte final com **3 templates**, capturada localmente (`react-native-view-shot`).
- **Compartilhamento:** copiar texto, compartilhar imagem ou enviar imagem + texto ao **WhatsApp**.
- **Gestão de anúncios:** lista em tempo real, status (Disponível/Reservado/Vendido), edição, exclusão e filtro por data.
- Dados persistidos no **Firebase** (Firestore + Storage).

---

## 🛠️ Tecnologias

| Área            | Biblioteca                                                            |
| --------------- | -------------------------------------------------------------------- |
| Framework       | React Native 0.86 (CLI) + React 19                                    |
| Linguagem       | JavaScript (ESM + JSX)                                                 |
| Navegação       | React Navigation (native-stack + bottom-tabs)                         |
| Backend         | Firebase (Auth, Firestore, Storage) — API modular                     |
| IA (texto)      | OpenRouter (API compatível com OpenAI)                                |
| Fotos           | react-native-image-picker (câmera + galeria)                          |
| Arte final      | react-native-view-shot (captura local) + react-native-share           |
| Ícones          | react-native-vector-icons (MaterialIcons)                             |
| Config          | react-native-dotenv (`@env`)                                          |

---

## 📋 Pré-requisitos

1. **Ambiente React Native** configurado: [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment).
2. **Node.js** ≥ 22 (usado neste projeto) e npm.
3. Um projeto no **Firebase** ([console.firebase.google.com](https://console.firebase.google.com)).
4. Uma chave da API na **OpenRouter** ([openrouter.ai/keys](https://openrouter.ai/keys)).

---

## 🚀 Setup do projeto

```bash
# 1. Instalar dependências
npm install

# 2. Criar o arquivo de variáveis
cp .env.example .env   # e preencha os valores (ver abaixo)
```

### Variáveis de ambiente (`.env`)

```dotenv
# --- OpenRouter (IA de texto) ---
OPENROUTER_API_KEY=sk-or-v1-xxxx
OPENROUTER_MODEL=openai/gpt-4o-mini

# --- Firebase (Configurações do projeto → Seus apps → Web app) ---
FIREBASE_API_KEY=AIza...
FIREBASE_AUTH_DOMAIN=seuprojeto.firebaseapp.com
FIREBASE_PROJECT_ID=seuprojeto
FIREBASE_STORAGE_BUCKET=seuprojeto.appspot.com
FIREBASE_MESSAGING_SENDER_ID=1234567890
FIREBASE_APP_ID=1:1234567890:web:xxxx
```

### 1. Criar o app Web no Firebase

1. No console do Firebase, crie um projeto.
2. **Adicione um app** do tipo **Web** (o SDK Web é usado no React Native).
3. Copie os valores de configuração para o `.env`.
4. Em **Build → Authentication → Sign-in method**, ative **E-mail/Senha**.

### 2. Criar o Firestore

1. Em **Build → Firestore Database**, crie o banco em **modo de produção**.
2. Cole as **regras de segurança** abaixo (limita acesso aos dados do próprio usuário):

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /ads/{adId} {
      allow create: if request.auth != null
        && request.resource.data.userId == request.auth.uid;
      allow read, update, delete: if request.auth != null
        && resource.data.userId == request.auth.uid;
    }
  }
}
```

> 🔎 A primeira vez que a lista de anúncios carregar, o Firestore vai solicitar a criação de um **índice composto** (`userId ASC, createdAt DESC`). Basta clicar no link do erro no console do Firebase para criá-lo automaticamente.

### 3. Criar o Storage

1. Em **Build → Storage**, inicialize o bucket.
2. Cole as regras (somente dono acessa/sobrescreve; leitura pública para exibir fotos):

```js
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /ads/{userId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null
        && request.auth.uid == userId;
    }
  }
}
```

> 💡 Para produção, adicione o **Firebase App Check** e restrinja ainda mais as regras.

---

## ▶️ Rodando o app

### Android

```bash
npm run android
```

> Permissões de câmera e galeria já estão no `AndroidManifest.xml`. Em dispositivos **Android 13+**, a permissão `READ_MEDIA_IMAGES` é solicitada em tempo de execução pela biblioteca de imagens.

### iOS

```bash
cd ios && pod install && cd ..
npm run ios
```

> As permissões de câmera/fotos já estão no `Info.plist`.
> Para os ícones aparecerem, adicione `node_modules/react-native-vector-icons/Fonts/MaterialIcons.ttf` ao target **VendeJa** em *Build Phases → Copy Bundle Resources* (o Android aplica via gradle automaticamente).

---

## 🧪 Verificações (lint / testes)

```bash
npm run lint
npm test
```

---

## 🧠 Como funciona a geração com IA (privacidade)

1. O usuário tira/seleciona fotos e preenche as informações do produto.
2. A tela de revisão chama a OpenRouter **somente com o texto** das informações (`src/services/aiService.ts`).
3. A IA retorna um JSON: `{ title, description, priceSuggestion }`.
4. O usuário edita o que quiser.
5. A arte final é montada **localmente** com a foto real + textos (`src/templates/AdArt.tsx`) e capturada via `react-native-view-shot`.
6. Ao salvar, as fotos vão **apenas para o Firebase Storage** do usuário.

> As fotos **nunca** são enviadas para a OpenRouter ou qualquer serviço de IA de imagem.

---

## 🗂️ Estrutura de pastas

```
src/
├── components/    # UI reutilizável (Button, Input, Card, badges…)
├── context/       # AuthContext e CreateAdContext (wizard)
├── navigation/    # AuthNavigator, MainTabs, CreateNavigator, RootNavigator
├── screens/
│   ├── auth/      # Login, Cadastro, Esqueci senha
│   ├── create/    # Fotos → Informações → Revisão IA → Arte final
│   ├── main/      # Meus anúncios, Perfil
│   └── manage/    # Detalhe, Edição
├── services/      # firebase, auth, ads (Firestore), storage, ai (OpenRouter), share
├── templates/     # Templates da arte final
├── theme/         # Cores e espaçamentos
├── types/         # Modelos e constantes do domínio (Ad, ProductInfo…)
└── utils/         # Formatação de moeda/data
```

---

## 🔮 Próximos passos (fora do MVP)

- Feed "Explorar" com anúncios de outros usuários + sistema de **curtidas**.
- Deep links para o WhatsApp com número fixo.
- App Check / Analytics / Crashlytics.
- Suporte offline (cache do Firestore).

---

## 📄 Licença

Projeto de estudo. Uso livre.
