/**
 * Etapa 2 do assistente: informações básicas do produto.
 * Estes campos textuais são a ÚNICA entrada enviada à IA de texto.
 */
import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import ErrorBanner from '../../components/ErrorBanner';
import ChipGroup from '../../components/ChipGroup';
import { useCreateAd } from '../../context/CreateAdContext';
import { CONDITION_LABELS, CONDITION_OPTIONS } from '../../types/domain';
import { colors, spacing } from '../../theme/colors';
import QualityScore from '../../components/QualityScore';
export default function ProductInfoScreen({ navigation }) {
    const { draft, setProductInfo } = useCreateAd();
    const [error, setError] = useState(null);
    // Estado local sincronizado com o contexto.
    const [name, setName] = useState(draft.productInfo.name);
    const [condition, setCondition] = useState(draft.productInfo.condition);
    const [usageTime, setUsageTime] = useState(draft.productInfo.usageTime);
    const [city, setCity] = useState(draft.productInfo.city);
    const [desiredPrice, setDesiredPrice] = useState(draft.productInfo.desiredPrice);
    const [accessories, setAccessories] = useState(draft.productInfo.accessories);
    const [defects, setDefects] = useState(draft.productInfo.defects);
    /** Persiste as informações e segue para a geração com IA. */
    function handleContinue() {
        if (!name.trim()) {
            setError('Informe o nome/modelo do produto para continuar.');
            return;
        }
        setError(null);
        setProductInfo({
            name: name.trim(),
            condition,
            usageTime: usageTime.trim(),
            city: city.trim(),
            desiredPrice: desiredPrice.trim(),
            accessories: accessories.trim(),
            defects: defects.trim(),
        });
        navigation.navigate('AIReview');
    }
    const conditionOptions = CONDITION_OPTIONS.map(value => ({
        value,
        label: CONDITION_LABELS[value],
    }));
    return (<ScreenContainer>
      <Text style={styles.title}>Informações do produto</Text>
      <Text style={styles.subtitle}>
        Preencha o básico e deixe a IA escrever o anúncio por você.
      </Text>

      <ErrorBanner message={error}/>

      {/* Mostra a pontuação recalculada com base nas fotos + campos locais */}
      <QualityScore draft={{ ...draft, productInfo: { ...draft.productInfo, name, condition, usageTime, city, desiredPrice, accessories, defects } }} />

      <FormInput label="Nome / Modelo do produto *" value={name} onChangeText={setName} placeholder="Ex: iPhone 13 128GB" autoCapitalize="sentences"/>

      <ChipGroup label="Estado de conservação" options={conditionOptions} selected={condition} onSelect={setCondition}/>

      <FormInput label="Tempo de uso (opcional)" value={usageTime} onChangeText={setUsageTime} placeholder="Ex: 1 ano e meio"/>

      <FormInput label="Cidade / Região (opcional)" value={city} onChangeText={setCity} placeholder="Ex: São Paulo - SP"/>

      <FormInput label="Preço desejado (opcional)" value={desiredPrice} onChangeText={setDesiredPrice} placeholder="Ex: 3500,00" keyboardType="numeric"/>

      <FormInput label="Acessórios inclusos (opcional)" value={accessories} onChangeText={setAccessories} placeholder="Ex: carregador e capa" multiline/>

      <FormInput label="Defeitos (opcional)" value={defects} onChangeText={setDefects} placeholder="Ex: leve arranhão na tela" multiline/>

      <PrimaryButton title="Gerar anúncio com IA" onPress={handleContinue} style={styles.nextButton}/>
    </ScreenContainer>);
}
const styles = StyleSheet.create({
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: colors.text,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: spacing.xs,
        marginBottom: spacing.lg,
    },
    nextButton: {
        marginTop: spacing.md,
    },
});
