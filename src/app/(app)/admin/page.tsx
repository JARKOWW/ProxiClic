import type { Metadata } from 'next';
import { RequestsSection, ReviewsSection } from '@/components/admin/ContentSections';
import { MembersSection } from '@/components/admin/MembersSection';
import { ReportsSection } from '@/components/admin/ReportsSection';
import { Flash } from '@/components/layout/Flash';
import { latestReviewsForAdmin, memberCounts, openRequestsForAdmin, reportsForAdmin, searchMembers } from '@/lib/admin';
import { requireAdmin } from '@/lib/auth';

export const metadata: Metadata = { title: 'Administration', robots: { index: false } };

type Search = { q?: string; vue?: string; ok?: string };

/** Modération. Réservée aux e-mails de ADMIN_EMAILS ; les autres voient « page introuvable ». */
export default async function AdminPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin();
  const { q = '', vue, ok } = await searchParams;
  const search = q.trim().slice(0, 100);
  const onlyBlocked = vue === 'suspendus';

  const [counts, reports, members, reviews, openRequests] = await Promise.all([
    memberCounts(),
    reportsForAdmin(),
    searchMembers(search, onlyBlocked),
    latestReviewsForAdmin(),
    openRequestsForAdmin(),
  ]);

  return (
    <>
      <Flash code={ok} />
      <h1 className="page-title">Administration</h1>
      <p className="page-lead">
        {counts.total} membres, dont {counts.blocked} suspendus et {counts.unverified} sans adresse e-mail confirmée.
        Chaque action est enregistrée dans les journaux du serveur.
      </p>
      <ReportsSection reports={reports} />
      <MembersSection members={members} search={search} onlyBlocked={onlyBlocked} />
      <ReviewsSection reviews={reviews} />
      <RequestsSection requests={openRequests} />
    </>
  );
}
