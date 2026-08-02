/**
 * Contêiner padrão de tela: SafeArea + KeyboardAvoidingView.
 * Garante layout consistente e que o teclado não cubra os campos.
 */
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '../theme/colors';
export default function ScreenContainer({ children, scroll = true, style, contentContainerStyle, }) {
    const insets = useSafeAreaInsets();
    const content = (<View style={[styles.content, contentContainerStyle]}>{children}</View>);
    return (<KeyboardAvoidingView style={[styles.root, { backgroundColor: colors.background }, style]} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top}>
      {scroll ? (<ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {content}
        </ScrollView>) : (content)}
    </KeyboardAvoidingView>);
}
const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    content: {
        flexGrow: 1,
        padding: spacing.lg,
    },
    scrollContent: {
        flexGrow: 1,
    },
});
