/**
 * Contexto global de autenticação.
 * Mantém o usuário atual e expõe ações de login/cadastro/saída,
 * evitando que cada tela importe o Firebase diretamente.
 */
import React, { createContext, useContext, useEffect, useMemo, useState, } from 'react';
import { onAuthStateChanged, } from 'firebase/auth';
import { auth } from '../services/firebase';
import { authErrorMessage, logout as firebaseLogout, resetPassword as firebaseResetPassword, signIn as firebaseSignIn, signUp as firebaseSignUp, } from '../services/authService';
const AuthContext = createContext(undefined);
/** Componente provedor que observa mudanças no estado do usuário. */
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [initializing, setInitializing] = useState(true);
    useEffect(() => {
        // Sem Firebase configurado, não há o que observar.
        if (!auth) {
            setInitializing(false);
            return undefined;
        }
        // Observa login/logout em tempo real.
        const unsubscribe = onAuthStateChanged(auth, currentUser => {
            setUser(currentUser);
            setInitializing(false);
        });
        return unsubscribe;
    }, []);
    const value = useMemo(() => {
        async function handleSignIn(email, password) {
            try {
                await firebaseSignIn({ email, password });
            }
            catch (error) {
                const code = error.code ?? '';
                throw new Error(authErrorMessage(code));
            }
        }
        async function handleSignUp(name, email, password) {
            try {
                await firebaseSignUp(name, { email, password });
            }
            catch (error) {
                const code = error.code ?? '';
                throw new Error(authErrorMessage(code));
            }
        }
        async function handleLogout() {
            await firebaseLogout();
        }
        async function handleResetPassword(email) {
            try {
                await firebaseResetPassword(email);
            }
            catch (error) {
                const code = error.code ?? '';
                throw new Error(authErrorMessage(code));
            }
        }
        return {
            user,
            initializing,
            isAuthenticated: user != null,
            isFirebaseConfigured: auth != null,
            signIn: handleSignIn,
            signUp: handleSignUp,
            logout: handleLogout,
            resetPassword: handleResetPassword,
        };
    }, [user, initializing]);
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
/** Hook que dá acesso ao contexto de autenticação. */
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth deve ser usado dentro de <AuthProvider>.');
    }
    return context;
}
