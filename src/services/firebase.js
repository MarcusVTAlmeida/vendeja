/**
 * Inicialização do Firebase (API modular).
 *
 * IMPORTANTE:
 * - As chaves vêm do arquivo `.env` (ver `.env.example`).
 * - A sessão é persistida localmente via AsyncStorage
 *   (`initializeAuth` + `getReactNativePersistence`).
 * - Se o Firebase não estiver configurado, `auth`/`db`/`storage`
 *   ficam `null` e o app exibe uma tela de configuração em vez de
 *   quebrar com erros confusos de inicialização.
 */
import { initializeApp } from 'firebase/app';
import { getReactNativePersistence, initializeAuth, } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { createAsyncStorage } from '@react-native-async-storage/async-storage';
import { FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID, FIREBASE_STORAGE_BUCKET, FIREBASE_MESSAGING_SENDER_ID, FIREBASE_APP_ID, } from '@env';
const firebaseConfig = {
    apiKey: FIREBASE_API_KEY,
    authDomain: FIREBASE_AUTH_DOMAIN,
    projectId: FIREBASE_PROJECT_ID,
    storageBucket: FIREBASE_STORAGE_BUCKET,
    messagingSenderId: FIREBASE_MESSAGING_SENDER_ID,
    appId: FIREBASE_APP_ID,
};
/**
 * Valida se as variáveis obrigatórias do Firebase foram preenchidas
 * no `.env`. Evita inicializar o SDK com credenciais vazias.
 */
function validateConfig() {
    const required = [
        ['FIREBASE_API_KEY', firebaseConfig.apiKey],
        ['FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
        ['FIREBASE_PROJECT_ID', firebaseConfig.projectId],
        ['FIREBASE_STORAGE_BUCKET', firebaseConfig.storageBucket],
        ['FIREBASE_APP_ID', firebaseConfig.appId],
    ];
    return required.every(([, value]) => Boolean(value));
}
/** True quando o `.env` tem as credenciais do Firebase preenchidas. */
export const isFirebaseConfigured = validateConfig();
if (!isFirebaseConfigured) {
    console.warn('[VendeJa] Firebase não configurado: preencha as variáveis ' +
        'FIREBASE_* no arquivo .env (copie de .env.example).');
}
/**
 * Instância do app Firebase, ou `null` quando não configurado.
 * Os consumidores devem checar `isFirebaseConfigured` antes de usar.
 */
export const firebaseApp = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
/** Autenticação com sessão persistida localmente. */
export const auth = isFirebaseConfigured
    ? initializeAuth(firebaseApp, {
        persistence: getReactNativePersistence(createAsyncStorage('vendeja-auth')),
    })
    : null;
/** Instância do Firestore. */
export const db = isFirebaseConfigured ? getFirestore(firebaseApp) : null;
/** Instância do Firebase Storage. */
export const storage = isFirebaseConfigured ? getStorage(firebaseApp) : null;
