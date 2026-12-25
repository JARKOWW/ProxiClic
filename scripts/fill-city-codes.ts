// Avant, la ville était un texte libre (« lyon », « Lyon 4 »…). Ici on retrouve la commune officielle.
// Lancé après chaque migration. Déjà rattaché → pas touché. Ville pas reconnue → laissée telle quelle.
import { and, eq, isNotNull, isNull } from 'drizzle-orm';
import type { db as Database } from '../src/db';
import { requests, users } from '../src/db/schema';
import { findCommune } from '../src/lib/communes';
import { samePlace } from '../src/lib/text';

export async function fillCityCodes(db: typeof Database): Promise<void> {
  await fillMembers(db);
  await fillRequests(db);
}

/** Membres sans code, et leurs demandes écrites avec la même ville. */
async function fillMembers(db: typeof Database) {
  const members = await db
    .select({ id: users.id, city: users.city, postalCode: users.postalCode })
    .from(users)
    .where(isNull(users.cityCode));

  let filled = 0;
  for (const member of members) {
    const found = await findCommune(member);
    if (!found.commune) continue;
    const city = { city: found.commune.name, cityCode: found.commune.code };
    await db.transaction(async (tx) => {
      await tx.update(users).set(city).where(eq(users.id, member.id));
      await tx
        .update(requests)
        .set(city)
        .where(and(eq(requests.clientId, member.id), isNull(requests.cityCode), eq(requests.city, member.city)));
    });
    filled += 1;
  }
  if (members.length) console.log(`✔ Villes reconnues : ${filled} compte(s) sur ${members.length}.`);
}

/** Demandes sans code alors que leur auteur en a un : même ville → on recopie. */
async function fillRequests(db: typeof Database) {
  const rows = await db
    .select({ id: requests.id, city: requests.city, clientCity: users.city, clientCityCode: users.cityCode })
    .from(requests)
    .innerJoin(users, eq(users.id, requests.clientId))
    .where(and(isNull(requests.cityCode), isNotNull(users.cityCode)));

  for (const row of rows) {
    if (!samePlace(row.city, row.clientCity)) continue;
    await db
      .update(requests)
      .set({ city: row.clientCity, cityCode: row.clientCityCode })
      .where(eq(requests.id, row.id));
  }
}
