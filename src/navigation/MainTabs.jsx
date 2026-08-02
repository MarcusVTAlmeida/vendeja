/**
 * Abas principais do app autenticado.
 * - "Anúncios": lista dos anúncios do usuário.
 * - "Criar": assistente de criação (pilha aninhada).
 * - "Perfil": dados da conta e saída.
 */
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialIcons';
import MyAdsScreen from '../screens/main/MyAdsScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import CreateNavigator from './CreateNavigator';
import { headerOptions } from './headerOptions';
import { colors } from '../theme/colors';
const Tab = createBottomTabNavigator();
/** Ícone de cada aba conforme estado de foco. */
function tabIcon(name) {
    return ({ focused, color }) => (<Icon name={focused ? name : `${name}-outline`} size={26} color={color}/>);
}
export default function MainTabs() {
    return (<Tab.Navigator screenOptions={{
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textMuted,
            tabBarHideOnKeyboard: true,
        }}>
      <Tab.Screen name="MyAds" component={MyAdsScreen} options={{
            title: 'Meus Anúncios',
            tabBarLabel: 'Anúncios',
            tabBarIcon: tabIcon('sell'),
            ...headerOptions,
        }}/>
      <Tab.Screen name="Create" component={CreateNavigator} options={{
            title: 'Criar',
            tabBarLabel: 'Criar',
            tabBarIcon: tabIcon('add-circle'),
            headerShown: false,
        }}/>
      <Tab.Screen name="Profile" component={ProfileScreen} options={{
            title: 'Perfil',
            tabBarLabel: 'Perfil',
            tabBarIcon: tabIcon('person'),
            ...headerOptions,
        }}/>
    </Tab.Navigator>);
}
