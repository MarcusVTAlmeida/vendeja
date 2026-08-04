import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import ScreenContainer from '../../components/ScreenContainer';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import LoadingOverlay from '../../components/LoadingOverlay';
import ErrorBanner from '../../components/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { getSellerProfile, setSellerProfile, uploadAndSetLogo, removeSellerLogo, deleteSellerProfile } from '../../services/sellerService';
import { colors, spacing, radius } from '../../theme/colors';

export default function SellerProfileScreen({ navigation }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [profile, setProfile] = useState({
    displayName: '',
    logoUrl: null,
    whatsapp: '',
    instagram: '',
    city: '',
    primaryColor: '',
    tagline: '',
    paymentMethods: '',
    deliveryInfo: '',
    quickReplies: null,
  });

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        const p = await getSellerProfile(user.uid);
        if (mounted) {
          if (p) setProfile({ ...profile, ...p });
          if (p?.quickReplies) setProfile(prev => ({ ...prev, quickReplies: p.quickReplies }));
        }
      } catch (err) {
        setError('Não foi possível carregar seu perfil.');
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handlePickLogo() {
    try {
      const res = await launchImageLibrary({ mediaType: 'photo', quality: 0.8, includeBase64: false });
      if (!res.didCancel && res.assets && res.assets[0]) {
        const uri = res.assets[0].uri;
        setSaving(true);
        await uploadAndSetLogo(user.uid, uri);
        const updated = await getSellerProfile(user.uid);
        setProfile(prev => ({ ...prev, ...updated }));
      }
    } catch (err) {
      Alert.alert('Erro', 'Não foi possível enviar a logo.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveLogo() {
    try {
      setSaving(true);
      await removeSellerLogo(user.uid, profile.logoPath);
      const updated = await getSellerProfile(user.uid);
      setProfile(prev => ({ ...prev, logoUrl: null, logoPath: null }));
    } catch {
      Alert.alert('Erro', 'Não foi possível remover a logo.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const data = {
        displayName: profile.displayName || null,
        whatsapp: profile.whatsapp || null,
        instagram: profile.instagram || null,
        city: profile.city || null,
        primaryColor: profile.primaryColor || null,
        tagline: profile.tagline || null,
        paymentMethods: profile.paymentMethods || null,
        deliveryInfo: profile.deliveryInfo || null,
        quickReplies: profile.quickReplies || null,
      };
      await setSellerProfile(user.uid, data);
      Alert.alert('Salvo', 'Identidade do vendedor salva com sucesso.');
    } catch (err) {
      setError('Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDeleteProfile() {
    Alert.alert('Excluir identidade', 'Deseja excluir seus dados de identidade? Esta ação removerá a logo e as informações.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => {
        try {
          setSaving(true);
          await deleteSellerProfile(user.uid);
          setProfile({ displayName: '', logoUrl: null, whatsapp: '', instagram: '', city: '', primaryColor: '', tagline: '', paymentMethods: '', deliveryInfo: '' });
          Alert.alert('Removido', 'Seus dados foram removidos.');
        } catch (err) {
          Alert.alert('Erro', 'Não foi possível excluir seus dados.');
        } finally {
          setSaving(false);
        }
      } }
    ]);
  }

  if (loading) return <LoadingOverlay visible message="Carregando…" />;

  return (
    <ScreenContainer>
      <Text style={styles.title}>Identidade do vendedor</Text>
      <Text style={styles.subtitle}>Dados que aparecerão nas artes e anúncios.</Text>

      <ErrorBanner message={error} />

      <View style={styles.logoRow}>
        {profile.logoUrl ? (
          <Image source={{ uri: profile.logoUrl }} style={styles.logo} />
        ) : (
          <View style={styles.logoPlaceholder}><Text style={styles.logoText}>Logo</Text></View>
        )}
        <View style={styles.logoButtons}>
          <PrimaryButton title={profile.logoUrl ? 'Alterar logo' : 'Enviar logo'} onPress={handlePickLogo} style={styles.smallButton} />
          {profile.logoUrl ? <PrimaryButton title="Remover logo" variant="danger" onPress={handleRemoveLogo} style={styles.smallButton} /> : null}
        </View>
      </View>

      <FormInput label="Nome da loja / Vendedor" value={profile.displayName} onChangeText={text => setProfile(prev => ({ ...prev, displayName: text }))} />
      <FormInput label="WhatsApp" value={profile.whatsapp} onChangeText={text => setProfile(prev => ({ ...prev, whatsapp: text }))} />
      <FormInput label="Instagram" value={profile.instagram} onChangeText={text => setProfile(prev => ({ ...prev, instagram: text }))} />
      <FormInput label="Cidade" value={profile.city} onChangeText={text => setProfile(prev => ({ ...prev, city: text }))} />
      <FormInput label="Cor principal (hex)" value={profile.primaryColor} onChangeText={text => setProfile(prev => ({ ...prev, primaryColor: text }))} placeholder="#FF6600" />
      <FormInput label="Frase padrão" value={profile.tagline} onChangeText={text => setProfile(prev => ({ ...prev, tagline: text }))} />
      <FormInput label="Formas de pagamento" value={profile.paymentMethods} onChangeText={text => setProfile(prev => ({ ...prev, paymentMethods: text }))} />
      <FormInput label="Informação de entrega" value={profile.deliveryInfo} onChangeText={text => setProfile(prev => ({ ...prev, deliveryInfo: text }))} />

      <Text style={{ fontWeight: '700', marginTop: spacing.md, marginBottom: spacing.xs }}>Respostas rápidas (padrão)</Text>
      <FormInput label="Ainda está disponível?" value={profile.quickReplies?.still_available ?? ''} onChangeText={text => setProfile(prev => ({ ...prev, quickReplies: { ...(prev.quickReplies || {}), still_available: text } }))} />
      <FormInput label="Aceita troca?" value={profile.quickReplies?.accepts_trade ?? ''} onChangeText={text => setProfile(prev => ({ ...prev, quickReplies: { ...(prev.quickReplies || {}), accepts_trade: text } }))} />
      <FormInput label="Qual o menor preço?" value={profile.quickReplies?.lowest_price ?? ''} onChangeText={text => setProfile(prev => ({ ...prev, quickReplies: { ...(prev.quickReplies || {}), lowest_price: text } }))} />
      <FormInput label="Faz entrega?" value={profile.quickReplies?.delivery ?? ''} onChangeText={text => setProfile(prev => ({ ...prev, quickReplies: { ...(prev.quickReplies || {}), delivery: text } }))} />
      <FormInput label="Onde retirar?" value={profile.quickReplies?.pickup ?? ''} onChangeText={text => setProfile(prev => ({ ...prev, quickReplies: { ...(prev.quickReplies || {}), pickup: text } }))} />
      <FormInput label="Tem nota fiscal?" value={profile.quickReplies?.invoice ?? ''} onChangeText={text => setProfile(prev => ({ ...prev, quickReplies: { ...(prev.quickReplies || {}), invoice: text } }))} />
      <FormInput label="Qual o motivo da venda?" value={profile.quickReplies?.reason_for_sale ?? ''} onChangeText={text => setProfile(prev => ({ ...prev, quickReplies: { ...(prev.quickReplies || {}), reason_for_sale: text } }))} />

      <PrimaryButton title="Salvar identidade" onPress={handleSave} loading={saving} style={{ marginTop: spacing.md }} />

      <PrimaryButton title="Excluir identidade" variant="danger" onPress={confirmDeleteProfile} style={{ marginTop: spacing.sm }} />

      <LoadingOverlay visible={saving} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 14, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.md },
  logoRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', marginBottom: spacing.md },
  logo: { width: 80, height: 80, borderRadius: 12, resizeMode: 'cover' },
  logoPlaceholder: { width: 80, height: 80, borderRadius: 12, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: colors.textMuted },
  logoButtons: { flex: 1 },
  smallButton: { marginBottom: spacing.xs },
});
