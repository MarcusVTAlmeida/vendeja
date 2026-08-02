/**
 * Tela exibida quando o Firebase não está configurado.
 * Evita que o app quebre com erros de inicialização e orienta
 * o desenvolvedor a preencher as variáveis no arquivo `.env`.
 */
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { colors, radius, spacing } from '../theme/colors';
export default function ConfigScreen() {
    return (<ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Icon name="construction" size={56} color={colors.warning}/>
      <Text style={styles.title}>Configuração pendente</Text>
      <Text style={styles.text}>
        O Firebase ainda não foi configurado neste projeto. Sem ele, o VendeJá não
        consegue autenticar usuários nem salvar anúncios.
      </Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Como resolver</Text>
        <Text style={styles.step}>1. Crie um projeto no Console do Firebase (console.firebase.google.com).</Text>
        <Text style={styles.step}>2. Ative Authentication, Firestore e Storage.</Text>
        <Text style={styles.step}>3. Copie o arquivo {`\`google-services.json\``} para a pasta {`\`android/app/\``}.</Text>
        <Text style={styles.step}>4. Preencha as variáveis {`\`FIREBASE_*\``} no arquivo {`\`.env\``} (use o {`\`.env.example\``} como modelo).</Text>
        <Text style={styles.step}>5. Reinicie o Metro com {`\`npm start -- --reset-cache\``} e recarregue o app.</Text>
      </View>
      <Text style={styles.hint}>
        Este aviso é exibido apenas em desenvolvimento e quando as credenciais
        estão ausentes ou incompletas.
      </Text>
    </ScrollView>);
}
const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.background,
    },
    content: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.lg,
    },
    title: {
        marginTop: spacing.md,
        fontSize: 22,
        fontWeight: '700',
        color: colors.text,
        textAlign: 'center',
    },
    text: {
        marginTop: spacing.md,
        fontSize: 15,
        lineHeight: 22,
        color: colors.textMuted,
        textAlign: 'center',
    },
    card: {
        marginTop: spacing.lg,
        alignSelf: 'stretch',
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.md,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text,
        marginBottom: spacing.sm,
    },
    step: {
        fontSize: 14,
        lineHeight: 22,
        color: colors.textMuted,
        marginTop: spacing.xs,
    },
    hint: {
        marginTop: spacing.lg,
        fontSize: 12,
        color: colors.placeholder,
        textAlign: 'center',
    },
});
