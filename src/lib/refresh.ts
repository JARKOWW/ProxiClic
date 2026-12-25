import { revalidatePath } from 'next/cache';

/** Recalcule toutes les pages. À appeler après chaque modification en base. */
export const refreshPages = () => revalidatePath('/', 'layout');
