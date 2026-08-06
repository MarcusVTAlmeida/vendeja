/**
 * Tela de perfil do usuário: dados da conta e logout.
 */
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ScreenContainer from '../../components/ScreenContainer';
import PrimaryButton from '../../components/PrimaryButton';
import LoadingOverlay from '../../components/LoadingOverlay';
import { useAuth } from '../../context/AuthContext';
import { deleteAllUserData } from '../../services/privacyService';
import { colors, radius, spacing } from '../../theme/colors';
export default function ProfileScreen({ navigation }) {
    const { user, logout } = useAuth();
    const [loading, setLoading] = useState(false);
    const [deleting, setDeleting] = useState(false);
    /** Confirma e encerra a sessão. */
    function confirmLogout() {
        Alert.alert('Sair da conta', 'Deseja realmente sair?', [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Sair',
                style: 'destructive',
                onPress: async () => {
                    setLoading(true);
                    try {
                        await logout();
                    }
                    catch {
                        Alert.alert('Erro', 'Não foi possível sair. Tente novamente.');
                    }
                    finally {
                        setLoading(false);
                    }
                },
            },
        ]);
    }
    /** Exclui todos os anúncios, o perfil do vendedor e o rascunho local. */
    function confirmDeleteData() {
        Alert.alert(
            'Excluir todos os dados',
            'Seus anúncios (com as fotos), o perfil do vendedor e o rascunho local serão apagados permanentemente. Esta ação não pode ser desfeita. Continuar?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Excluir tudo',
                    style: 'destructive',
                    onPress: async () => {
                        setDeleting(true);
                        try {
                            await deleteAllUserData(user.uid);
                            Alert.alert('Concluído', 'Todos os seus dados foram excluídos.');
                        }
                        catch {
                            Alert.alert('Erro', 'Não foi possível excluir todos os dados. Tente novamente.');
                        }
                        finally {
                            setDeleting(false);
                        }
                    },
                },
            ],
        );
    }
    const initials = (user?.displayName ?? user?.email ?? '?')
        .slice(0, 1)
        .toUpperCase();
    return (<ScreenContainer scroll={false}>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name}>{user?.displayName ?? 'Usuário'}</Text>
        <Text style={styles.email}>{user?.email ?? ''}</Text>
      </View>

      <View style={styles.infoRow}>
        <Icon name="verified-user" size={22} color={colors.primary}/>
        <Text style={styles.infoText}>
          Seus dados e anúncios são armazenados com segurança no Firebase.
          Você pode excluí-los a qualquer momento na opção abaixo.
        </Text>
      </View>

      <PrimaryButton title="Identidade do vendedor" variant="secondary" onPress={() => navigation.navigate('SellerProfile')} style={{ marginBottom: spacing.sm }} />

      <PrimaryButton title="Excluir todos os meus dados" variant="outline" onPress={confirmDeleteData} loading={deleting} style={{ marginBottom: spacing.sm }} />

      <PrimaryButton title="Sair da conta" variant="danger" onPress={confirmLogout} loading={loading} style={styles.logout}/>

      <LoadingOverlay visible={loading || deleting} message={deleting ? 'Excluindo seus dados…' : 'Saindo…'}/>
    </ScreenContainer>);
}
const styles = StyleSheet.create({
    card: {
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
        marginBottom: spacing.lg,
        borderWidth: 1,
        borderColor: colors.border,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.md,
    },
    avatarText: {
        fontSize: 32,
        fontWeight: '800',
        color: colors.white,
    },
    name: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.text,
    },
    email: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: spacing.xs,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.primaryLight,
        borderRadius: radius.md,
        padding: spacing.md,
        marginBottom: spacing.lg,
        gap: spacing.sm,
    },
    infoText: {
        flex: 1,
        fontSize: 13,
        color: colors.text,
        lineHeight: 18,
    },
    logout: {
        marginTop: 'auto',
    },
});
