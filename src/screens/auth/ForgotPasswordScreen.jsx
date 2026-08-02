/**
 * Tela "Esqueci minha senha".
 * O Firebase envia um e-mail de redefinição para o endereço informado.
 */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ScreenContainer from '../../components/ScreenContainer';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import ErrorBanner from '../../components/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing } from '../../theme/colors';
export default function ForgotPasswordScreen({ navigation }) {
    const { resetPassword } = useAuth();
    const [email, setEmail] = useState('');
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    async function handleSend() {
        if (!email.trim() || !email.includes('@')) {
            setError('Informe um e-mail válido.');
            return;
        }
        setError(null);
        setLoading(true);
        try {
            await resetPassword(email);
            setSent(true);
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
        <Icon name="lock-reset" size={48} color={colors.primary}/>
        <Text style={styles.title}>Recuperar senha</Text>
        <Text style={styles.subtitle}>
          Enviaremos um link para o seu e-mail redefinir a senha.
        </Text>
      </View>

      <ErrorBanner message={error}/>

      {sent ? (<View style={styles.successBox}>
          <Icon name="check-circle" size={40} color={colors.success}/>
          <Text style={styles.successText}>
            E-mail enviado! Verifique sua caixa de entrada e siga as
            instruções para redefinir sua senha.
          </Text>
          <PrimaryButton title="Voltar para o login" onPress={() => navigation.goBack()} style={styles.button}/>
        </View>) : (<>
          <FormInput label="E-mail cadastrado" value={email} onChangeText={setEmail} placeholder="voce@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress"/>
          <PrimaryButton title="Enviar link de redefinição" onPress={handleSend} loading={loading} style={styles.button}/>
          <PrimaryButton title="Voltar para o login" onPress={() => navigation.goBack()} variant="outline" style={styles.button}/>
        </>)}
    </ScreenContainer>);
}
const styles = StyleSheet.create({
    header: {
        alignItems: 'center',
        marginVertical: spacing.xl,
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: colors.text,
        marginTop: spacing.md,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: spacing.xs,
        textAlign: 'center',
        lineHeight: 20,
    },
    button: {
        marginTop: spacing.md,
    },
    successBox: {
        alignItems: 'center',
    },
    successText: {
        fontSize: 14,
        color: colors.text,
        textAlign: 'center',
        lineHeight: 20,
        marginTop: spacing.md,
    },
});
