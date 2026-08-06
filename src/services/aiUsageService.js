/**
 * Limite de uso da IA por usuário (anti-abuso / controle de custo).
 *
 * Cada geração (texto principal ou variante) consome 1 crédito. O contador
 * fica em `aiUsage/{userId}` no Firestore com o mês (YYYY-MM) vigente.
 * O limite é mensal e reinicia sozinho quando muda o mês. A contagem é
 * atômica (transaction), evitando que duas telas estourem o limite ao
 * mesmo tempo.
 */
import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

const COLLECTION = 'aiUsage';
/** Limite mensal padrão de gerações de IA por usuário. */
export const DEFAULT_MONTHLY_LIMIT = 20;

/** Mês corrente no formato YYYY-MM. */
export function currentMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Leitura do uso atual (usado para exibir créditos restantes). */
export async function getUsageStatus(userId) {
    const month = currentMonth();
    if (!userId) {
        return { used: 0, limit: DEFAULT_MONTHLY_LIMIT, month };
    }
    const snap = await getDoc(doc(db, COLLECTION, userId));
    if (!snap.exists()) {
        return { used: 0, limit: DEFAULT_MONTHLY_LIMIT, month };
    }
    const data = snap.data();
    const used = data.month === month ? Number(data.count ?? 0) : 0;
    return { used, limit: DEFAULT_MONTHLY_LIMIT, month };
}

/**
 * Consome 1 crédito de IA do usuário (atômico).
 * Retorna `{ allowed, used, limit, month }`:
 * - `allowed: true` quando o crédito foi consumido e a geração pode seguir.
 * - `allowed: false` quando o limite mensal já foi atingido.
 */
export async function consumeAiCredit(userId) {
    const month = currentMonth();
    if (!userId) {
        return { allowed: true, used: 0, limit: DEFAULT_MONTHLY_LIMIT, month };
    }
    const ref = doc(db, COLLECTION, userId);
    return runTransaction(db, async tx => {
        const snap = await tx.get(ref);
        const data = snap.exists() ? snap.data() : {};
        const used = data.month === month ? Number(data.count ?? 0) : 0;
        if (used >= DEFAULT_MONTHLY_LIMIT) {
            return { allowed: false, used, limit: DEFAULT_MONTHLY_LIMIT, month };
        }
        await tx.set(ref, { count: used + 1, month, updatedAt: serverTimestamp() }, { merge: true });
        return { allowed: true, used: used + 1, limit: DEFAULT_MONTHLY_LIMIT, month };
    });
}
