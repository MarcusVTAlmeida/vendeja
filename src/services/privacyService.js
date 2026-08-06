/**
 * Exclusão de dados do usuário (privacidade).
 *
 * Remove todos os anúncios do usuário (incluindo fotos no Storage),
 * o perfil do vendedor e o rascunho local salvo neste aparelho.
 * A conta de autenticação do Firebase não é removida aqui (exigiria
 * re-autenticação recente e é opcional para o uso do app).
 */
import { deleteAd, getMyAds } from './adsService';
import { deleteSellerProfile } from './sellerService';
import { clearDraft } from './draftService';

export async function deleteAllUserData(userId) {
    if (!userId) throw new Error('userId missing');
    const ads = await getMyAds(userId);
    await Promise.all(ads.map(ad => deleteAd(ad)));
    await deleteSellerProfile(userId);
    await clearDraft(userId);
}
