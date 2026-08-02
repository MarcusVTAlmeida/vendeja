/**
 * Etapa 3 do assistente: revisão e edição do conteúdo gerado pela IA.
 *
 * A IA recebe APENAS texto (informações do produto). As fotos nunca
 * saem do dispositivo nesta etapa.
 *
 * O usuário pode editar manualmente título, descrição e sugestão de
 * preço antes de finalizar o anúncio.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ScreenContainer from '../../components/ScreenContainer';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import LoadingOverlay from '../../components/LoadingOverlay';
import ErrorBanner from '../../components/ErrorBanner';
import { useCreateAd } from '../../context/CreateAdContext';
import { generateAdContent } from '../../services/aiService';
import { colors, spacing } from '../../theme/colors';
export default function AIReviewScreen({ navigation }) {
    const { draft, setGenerated } = useCreateAd();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    // Valores editáveis locais, preenchidos após a geração.
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [priceSuggestion, setPriceSuggestion] = useState('');
    const hasGenerated = draft.generated != null;
    /** Chama a API da IA (somente texto) e preenche os campos editáveis. */
    async function runGeneration() {
        setLoading(true);
        setError(null);
        try {
            const content = await generateAdContent(draft.productInfo);
            setGenerated(content);
            setTitle(content.title);
            setDescription(content.description);
            setPriceSuggestion(content.priceSuggestion);
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setLoading(false);
        }
    }
    // Gera automaticamente na primeira vez que a tela abre.
    useEffect(() => {
        if (!hasGenerated) {
            runGeneration();
        }
        else {
            const content = draft.generated;
            if (content) {
                setTitle(content.title);
                setDescription(content.description);
                setPriceSuggestion(content.priceSuggestion);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    /** Salva as edições no contexto e vai para a arte final. */
    function handleContinue() {
        if (!title.trim()) {
            setError('O título não pode ficar vazio.');
            return;
        }
        setGenerated({
            title: title.trim(),
            description: description.trim(),
            priceSuggestion: priceSuggestion.trim(),
        });
        navigation.navigate('ArtPreview');
    }
    const canContinue = title.trim().length > 0;
    return (<ScreenContainer>
      <View style={styles.header}>
        <View style={styles.iconBox}>
          <Icon name="auto-awesome" size={22} color={colors.primary}/>
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>Seu anúncio está pronto!</Text>
          <Text style={styles.subtitle}>
            Edite o que quiser e depois monte a arte final.
          </Text>
        </View>
      </View>

      <ErrorBanner message={error}/>

      <FormInput label="Título" value={title} onChangeText={setTitle} placeholder="Título do anúncio" editable={hasGenerated && !loading}/>

      <FormInput label="Descrição" value={description} onChangeText={setDescription} placeholder="Descrição gerada pela IA" multiline editable={hasGenerated && !loading}/>

      <FormInput label="Sugestão de preço" value={priceSuggestion} onChangeText={setPriceSuggestion} placeholder="Ex: R$ 250,00 a R$ 320,00" editable={hasGenerated && !loading}/>

      <PrimaryButton title={hasGenerated ? 'Gerar novamente' : 'Gerando…'} onPress={runGeneration} variant="secondary" loading={loading && !hasGenerated} disabled={loading} style={styles.regenerate}/>

      <PrimaryButton title="Montar arte final" onPress={handleContinue} disabled={!canContinue} style={styles.continue}/>

      <LoadingOverlay visible={loading} message="A IA está escrevendo seu anúncio…"/>
    </ScreenContainer>);
}
const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    iconBox: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    headerText: {
        flex: 1,
    },
    title: {
        fontSize: 20,
        fontWeight: '800',
        color: colors.text,
    },
    subtitle: {
        fontSize: 13,
        color: colors.textMuted,
        marginTop: 2,
    },
    regenerate: {
        marginTop: spacing.sm,
    },
    continue: {
        marginTop: spacing.md,
    },
});
