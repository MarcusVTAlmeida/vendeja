/**
 * Tela de login com e-mail e senha (Firebase Auth).
 */
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ScreenContainer from '../../components/ScreenContainer';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import ErrorBanner from '../../components/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing } from '../../theme/colors';
export default function LoginScreen({ navigation }) {
    const { signIn } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    /** Valida campos e chama o serviço de login. */
    async function handleLogin() {
        if (!email.trim() || !password) {
            setError('Preencha e-mail e senha para entrar.');
            return;
        }
        setError(null);
        setLoading(true);
        try {
            await signIn(email, password);
            // Após o login, o RootNavigator troca automaticamente para as abas.
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setLoading(false);
        }
    }
    return (<ScreenContainer>
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Icon name="sell" size={40} color={colors.white}/>
        </View>
        <Text style={styles.appName}>VendeJá</Text>
        <Text style={styles.tagline}>
          Anúncios de venda prontos em segundos
        </Text>
      </View>

      <ErrorBanner message={error}/>

      <FormInput label="E-mail" value={email} onChangeText={setEmail} placeholder="voce@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress"/>
      <FormInput label="Senha" value={password} onChangeText={setPassword} placeholder="Sua senha" secureTextEntry autoCapitalize="none" textContentType="password"/>

      <PrimaryButton title="Entrar" onPress={handleLogin} loading={loading} style={styles.button}/>

      <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} style={styles.linkRow}>
        <Text style={styles.link}>Esqueci minha senha</Text>
      </TouchableOpacity>

      <View style={styles.registerRow}>
        <Text style={styles.muted}>Ainda não tem conta? </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={styles.link}>Criar conta</Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>);
}
const styles = StyleSheet.create({
    brand: {
        alignItems: 'center',
        marginVertical: spacing.xl,
    },
    logo: {
        width: 80,
        height: 80,
        borderRadius: 24,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.md,
    },
    appName: {
        fontSize: 32,
        fontWeight: '800',
        color: colors.text,
    },
    tagline: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: spacing.xs,
    },
    button: {
        marginTop: spacing.sm,
    },
    linkRow: {
        alignItems: 'center',
        paddingVertical: spacing.md,
    },
    link: {
        color: colors.primary,
        fontWeight: '700',
        fontSize: 14,
    },
    registerRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: spacing.sm,
    },
    muted: {
        color: colors.textMuted,
        fontSize: 14,
    },
});
