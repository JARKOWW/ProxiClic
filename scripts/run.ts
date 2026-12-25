// Lance un script : ferme la base à la fin, affiche l'erreur s'il y en a une.
import { client } from '../src/db';

export async function run(main: () => Promise<void>) {
  try {
    await main();
  } catch (error) {
    console.error('✖ Échec :', error instanceof Error ? error.message : error);
    if (error instanceof Error && error.cause) console.error('  Cause :', error.cause);
    process.exitCode = 1;
  } finally {
    client.close();
  }
}
