// Mots de passe : chiffrement et vérification (bcrypt).
import bcrypt from 'bcryptjs';

// Plus c'est haut, plus c'est lent à deviner. 12 = bon compromis.
const BCRYPT_COST = 12;

export const hashPassword = (plain: string) => bcrypt.hash(plain, BCRYPT_COST);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);
