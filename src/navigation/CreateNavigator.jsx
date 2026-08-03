/**
 * Pilha do assistente de criação de anúncio (wizard em etapas).
 */
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AddPhotosScreen from '../screens/create/AddPhotosScreen';
import PhotoEditorScreen from '../screens/create/PhotoEditorScreen';
import ProductInfoScreen from '../screens/create/ProductInfoScreen';
import AIReviewScreen from '../screens/create/AIReviewScreen';
import DesignScreen from '../screens/create/DesignScreen';
import ArtPreviewScreen from '../screens/create/ArtPreviewScreen';
import { headerOptions } from './headerOptions';
const Stack = createNativeStackNavigator();
export default function CreateNavigator() {
    return (<Stack.Navigator initialRouteName="AddPhotos" screenOptions={headerOptions}>
      <Stack.Screen name="AddPhotos" component={AddPhotosScreen} options={{ title: 'Criar anúncio' }}/>
      <Stack.Screen name="PhotoEditor" component={PhotoEditorScreen} options={{ title: 'Editar foto' }}/>
      <Stack.Screen name="ProductInfo" component={ProductInfoScreen} options={{ title: 'Informações' }}/>
      <Stack.Screen name="AIReview" component={AIReviewScreen} options={{ title: 'Revisão' }}/>
      <Stack.Screen name="Design" component={DesignScreen} options={{ title: 'Arte final' }}/>
      <Stack.Screen name="ArtPreview" component={ArtPreviewScreen} options={{ title: 'Prévia e publicar' }}/>
    </Stack.Navigator>);
}
