import { Analytics } from '@vercel/analytics/react';
import { RouterProvider } from 'react-router';

import { router } from '@/routes/router';

/**
 * Application root. Cross-cutting providers (analytics, theme, smooth scroll)
 * compose here, around the router.
 */
export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Analytics />
    </>
  );
}
