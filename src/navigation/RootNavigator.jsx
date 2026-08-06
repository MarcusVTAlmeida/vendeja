/**
 * Navegação raiz do app autenticado:
 * contém as abas e as telas de detalhe/edição por cima delas.
 */
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MainTabs from './MainTabs';
import AdDetailScreen from '../screens/manage/AdDetailScreen';
import EditAdScreen from '../screens/manage/EditAdScreen';
import ArtRegenScreen from '../screens/manage/ArtRegenScreen';
import SellerProfileScreen from '../screens/main/SellerProfileScreen';
import BatchShareScreen from '../screens/manage/BatchShareScreen';
import CatalogScreen from '../screens/manage/CatalogScreen';
import { headerOptions } from './headerOptions';
const Stack = createNativeStackNavigator();
export default function RootNavigator() {
    return (<Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }}/>
      <Stack.Screen name="AdDetail" component={AdDetailScreen} options={{ title: 'Anúncio' }}/>
      <Stack.Screen name="EditAd" component={EditAdScreen} options={{ title: 'Editar anúncio' }}/>
      <Stack.Screen name="ArtRegen" component={ArtRegenScreen} options={{ title: 'Regerar arte' }}/>
      <Stack.Screen name="SellerProfile" component={SellerProfileScreen} options={{ title: 'Identidade do vendedor' }} />
      <Stack.Screen name="BatchShare" component={BatchShareScreen} options={{ title: 'Compartilhar em lote' }} />
      <Stack.Screen name="Catalog" component={CatalogScreen} options={{ title: 'Catálogo' }} />
    </Stack.Navigator>);
}
