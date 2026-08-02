/**
 * Tela de cadastro com nome, e-mail e senha (Firebase Auth).
 */
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import ErrorBanner from '../../components/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing } from '../../theme/colors';
const MIN_PASSWORD_LENGTH = 6;
export default function RegisterScreen({ navigation }) {
    const { signUp } = useAuth();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    /** Validação local antes de criar a conta. */
    function validate() {
        if (!name.trim()) {
            return 'Informe seu nome.';
        }
        if (!email.trim() || !email.includes('@')) {
            return 'Informe um e-mail válido.';
        }
        if (password.length < MIN_PASSWORD_LENGTH) {
            return 'A senha deve ter pelo menos 6 caracteres.';
        }
        if (password !== confirm) {
            return 'As senhas não coincidem.';
        }
        return null;
    }
    async function handleRegister() {
        const validationError = validate();
        if (validationError) {
            setError(validationError);
            return;
        }
        setError(null);
        setLoading(true);
        try {
            await signUp(name, email, password);
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setLoading(false);
        }
    }
    return (<ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Criar conta</Text>
        <Text style={styles.subtitle}>
          Comece a anunciar seus produtos rapidinho.
        </Text>
      </View>

      <ErrorBanner message={error}/>

      <FormInput label="Nome" value={name} onChangeText={setName} placeholder="Seu nome" autoCapitalize="words" textContentType="name"/>
      <FormInput label="E-mail" value={email} onChangeText={setEmail} placeholder="voce@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress"/>
      <FormInput label="Senha" value={password} onChangeText={setPassword} placeholder="Mínimo 6 caracteres" secureTextEntry autoCapitalize="none" textContentType="newPassword"/>
      <FormInput label="Confirmar senha" value={confirm} onChangeText={setConfirm} placeholder="Repita a senha" secureTextEntry autoCapitalize="none" textContentType="newPassword"/>

      <PrimaryButton title="Criar conta" onPress={handleRegister} loading={loading} style={styles.button}/>

      <View style={styles.loginRow}>
        <Text style={styles.muted}>Já tem conta? </Text>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.link}>Entrar</Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>);
}
const styles = StyleSheet.create({
    header: {
        marginBottom: spacing.lg,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        color: colors.text,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: spacing.xs,
    },
    button: {
        marginTop: spacing.sm,
    },
    loginRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: spacing.lg,
    },
    muted: {
        color: colors.textMuted,
        fontSize: 14,
    },
    link: {
        color: colors.primary,
        fontWeight: '700',
        fontSize: 14,
    },
});
