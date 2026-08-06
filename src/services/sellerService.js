import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { uploadSellerLogo, deletePhotoByPath } from './storageService';

const COLLECTION = 'sellerProfiles';

export async function getSellerProfile(userId) {
  if (!userId) return null;
  const ref = doc(db, COLLECTION, userId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

/** Snapshot leve do perfil para artes/catálogo (sem campos internos). */
export async function getSellerProfileSnapshot(userId) {
  const p = await getSellerProfile(userId);
  if (!p) return null;
  return {
    displayName: p.displayName ?? null,
    logoUrl: p.logoUrl ?? null,
    whatsapp: p.whatsapp ?? null,
    instagram: p.instagram ?? null,
    city: p.city ?? null,
    primaryColor: p.primaryColor ?? null,
    tagline: p.tagline ?? null,
    paymentMethods: p.paymentMethods ?? null,
    deliveryInfo: p.deliveryInfo ?? null,
  };
}

export async function setSellerProfile(userId, data) {
  if (!userId) throw new Error('userId missing');
  const ref = doc(db, COLLECTION, userId);
  await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

export async function uploadAndSetLogo(userId, localUri) {
  // Uploads logo and updates the seller profile with logoUrl and logoPath
  if (!userId || !localUri) throw new Error('Missing params');
  const { path, url } = await uploadSellerLogo(localUri, userId);
  await setSellerProfile(userId, { logoUrl: url, logoPath: path });
  return { path, url };
}

export async function removeSellerLogo(userId, logoPath) {
  if (logoPath) {
    try {
      await deletePhotoByPath(logoPath);
    } catch (err) {
      // ignore
    }
  }
  // remove fields from profile
  await setSellerProfile(userId, { logoUrl: null, logoPath: null });
}

export async function deleteSellerProfile(userId) {
  if (!userId) throw new Error('userId missing');
  const profile = await getSellerProfile(userId);
  if (profile?.logoPath) {
    try {
      await deletePhotoByPath(profile.logoPath);
    } catch (err) {
      // ignore
    }
  }
  await deleteDoc(doc(db, COLLECTION, userId));
}

/** Quick replies (respostas prontas) helpers. Stored inside sellerProfiles/{userId}.quickReplies */
export async function getSellerQuickReplies(userId) {
  if (!userId) return null;
  const p = await getSellerProfile(userId);
  const defaults = {
    still_available: 'Olá! Sim, o produto está disponível. Está em bom estado e segue conforme descrito no anúncio. \nPosso responder outras dúvidas.',
    accepts_trade: 'Olá! No momento não estou aceitando trocas. Caso tenha uma proposta, descreva que eu avalio.',
    lowest_price: 'Olá! O menor preço que posso oferecer no momento é {price}. Posso negociar dependendo da forma de pagamento.',
    delivery: 'Sim, faço entrega dependendo da região. Posso confirmar o custo da entrega se você informar o CEP.',
    pickup: 'Você pode retirar em {city}. Combine o horário por WhatsApp: {whatsapp}.',
    invoice: 'O produto {title} {has_invoice}.' ,
    reason_for_sale: 'Estou vendendo porque {reason}.',
  };
  return p?.quickReplies ? p.quickReplies : defaults;
}

export async function setSellerQuickReplies(userId, replies) {
  if (!userId) throw new Error('userId missing');
  // Merge into profile
  await setSellerProfile(userId, { quickReplies: replies });
}
