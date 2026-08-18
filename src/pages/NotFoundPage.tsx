import { Link } from 'react-router';

import { PAGE_META } from '@/data/meta';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ROUTES } from '@/routes/paths';

export default function NotFoundPage() {
  usePageMeta(PAGE_META.notFound);

  return (
    <section className="layout-prose flex min-h-dvh flex-col justify-center gap-4">
      <h1 className="text-2xl">Page not found</h1>
      <Link to={ROUTES.home} className="w-fit text-content-muted hover:text-content">
        Return home
      </Link>
    </section>
  );
}
