/**
 * Camada de serviço de autenticação do Firebase (API modular).
 * Encapsula as chamadas de auth para manter as telas limpas.
 */
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile, } from 'firebase/auth';
import { auth } from './firebase';
/**
 * Cria uma nova conta com e-mail e senha e registra o nome do usuário.
 * Lança um erro amigável caso o cadastro falhe.
 */
export async function signUp(name, credentials) {
    const { email, password } = credentials;
    const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(userCredential.user, { displayName: name.trim() });
    return userCredential.user;
}
/** Realiza login com e-mail e senha. */
export async function signIn(credentials) {
    const { email, password } = credentials;
    const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
    return userCredential.user;
}
/** Envia e-mail de redefinição de senha. */
export async function resetPassword(email) {
    await sendPasswordResetEmail(auth, email.trim());
}
/** Encerra a sessão do usuário atual. */
export async function logout() {
    await signOut(auth);
}
/**
 * Traduz códigos de erro comuns do Firebase Auth para mensagens
 * em português que podem ser exibidas diretamente na interface.
 */
export function authErrorMessage(errorCode) {
    switch (errorCode) {
        case 'auth/invalid-email':
            return 'E-mail inválido. Verifique e tente novamente.';
        case 'auth/user-not-found':
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
            return 'E-mail ou senha incorretos.';
        case 'auth/email-already-in-use':
            return 'Este e-mail já está cadastrado.';
        case 'auth/weak-password':
            return 'A senha deve ter pelo menos 6 caracteres.';
        case 'auth/too-many-requests':
            return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
        case 'auth/network-request-failed':
            return 'Sem conexão com a internet. Tente novamente.';
        default:
            return 'Ocorreu um erro inesperado. Tente novamente.';
    }
}
