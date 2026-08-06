/**
 * VendeJá — aplicativo de criação rápida de anúncios de venda.
 *
 * Privacidade em primeiro lugar:
 * - A IA é usada SOMENTE para gerar textos (título, descrição, preço).
 * - Nenhuma foto do produto é enviada para serviços de IA.
 * - A arte final é montada e capturada localmente no dispositivo.
 */
import React from 'react';
import { StatusBar, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { DefaultTheme, NavigationContainer, } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { CreateAdProvider } from './src/context/CreateAdContext';
import RootNavigator from './src/navigation/RootNavigator';
import AuthNavigator from './src/navigation/AuthNavigator';
import LoadingOverlay from './src/components/LoadingOverlay';
import ConfigScreen from './src/components/ConfigScreen';
import OfflineBanner from './src/components/OfflineBanner';
import { colors } from './src/theme/colors';
/** Tema claro do React Navigation alinhado à identidade do app. */
const navigationTheme = {
    ...DefaultTheme,
    colors: {
        ...DefaultTheme.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
    },
};
/** Decide qual pilha mostrar com base no estado de autenticação. */
function AppContent() {
    const { isAuthenticated, initializing, isFirebaseConfigured } = useAuth();
    if (!isFirebaseConfigured) {
        // Firebase sem credenciais: orienta o desenvolvedor a configurar.
        return <ConfigScreen />;
    }
    if (initializing) {
        // Aguarda o Firebase restaurar a sessão antes de renderizar.
        return <LoadingOverlay visible message="Carregando…"/>;
    }
    return (
        <View style={{ flex: 1 }}>
            {/* Faixa de aviso quando offline (sobreposição no topo). */}
            <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100 }}>
                <OfflineBanner />
            </View>
            {isAuthenticated ? <RootNavigator /> : <AuthNavigator />}
        </View>
    );
}
function App() {
    return (<GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer theme={navigationTheme}>
          <StatusBar barStyle="dark-content" backgroundColor={colors.background}/>
          <AuthProvider>
            <CreateAdProvider>
              <AppContent />
            </CreateAdProvider>
          </AuthProvider>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>);
}
export default App;
