'use client';

import { useEffect } from 'react';
import type { Role } from '@/lib/constants';

/**
 * Tient à jour <html data-role data-view> après une connexion ou une déconnexion, sans recharger la page.
 * La taille du texte en dépend (globals.css). Au premier chargement, app/layout.tsx les a déjà posés.
 */
export function RoleSync({ role, simple = false }: { role: Role | null; simple?: boolean }) {
  useEffect(() => {
    const html = document.documentElement;
    if (role) html.dataset.role = role;
    else delete html.dataset.role;
    if (simple) html.dataset.view = 'simple';
    else delete html.dataset.view;
  }, [role, simple]);

  return null;
}
