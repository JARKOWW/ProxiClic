import { and, eq, isNotNull, isNull } from 'drizzle-orm';
import type { db as Database } from '../src/db';
import { requests, users } from '../src/db/schema';
import { findCommune } from '../src/lib/communes';
import { samePlace } from '../src/lib/text';

/**
 * Rattache à leur commune officielle les comptes et les demandes créés quand la ville était un texte libre
 * (« lyon », « Lyon 4 »…). Lancé après les migrations, à chaque déploiement : ce qui est déjà rattaché n'est
 * pas touché, et une ville non reconnue est laissée telle quelle (elle sera choisie dans la liste au prochain
 * enregistrement du profil).
 */
export async function fillCityCodes(db: typeof Database): Promise<void> {
  const members = await db
    .select({ id: users.id, city: users.city, postalCode: users.postalCode })
    .from(users)
    .where(isNull(users.cityCode));

  let filled = 0;
  for (const member of members) {
    const found = await findCommune(member);
    if (!('commune' in found)) continue;
    const { code, name } = found.commune;
    await db.transaction(async (tx) => {
      await tx.update(users).set({ city: name, cityCode: code }).where(eq(users.id, member.id));
      // Les demandes portent la ville écrite dans le profil au moment de leur publication.
      await tx
        .update(requests)
        .set({ city: name, cityCode: code })
        .where(and(eq(requests.clientId, member.id), isNull(requests.cityCode), eq(requests.city, member.city)));
    });
    filled += 1;
  }

  // Demandes publiées pendant un déploiement par l'ancienne version du site, qui ne connaissait pas ce code.
  const orphans = await db
    .select({ id: requests.id, city: requests.city, clientCity: users.city, clientCityCode: users.cityCode })
    .from(requests)
    .innerJoin(users, eq(users.id, requests.clientId))
    .where(and(isNull(requests.cityCode), isNotNull(users.cityCode)));
  for (const request of orphans) {
    if (!samePlace(request.city, request.clientCity)) continue;
    await db
      .update(requests)
      .set({ city: request.clientCity, cityCode: request.clientCityCode })
      .where(eq(requests.id, request.id));
  }

  if (members.length) console.log(`✔ Villes reconnues : ${filled} compte(s) sur ${members.length}.`);
}
