import { ResumeScene, ResumeSceneMobile } from '@/components/ResumeScene';
import { PAGE_META, SITE } from '@/data/meta';
import { useCompactViewport } from '@/hooks';
import { usePageMeta } from '@/hooks/usePageMeta';

/**
 * `/resume` — the scroll-driven CV.
 *
 * The page is one continuous scene: a pinned screen whose whole composition —
 * the film of Angela's face included — is driven by how far the visitor has
 * scrolled. See `components/ResumeScene` for how, and `data/resumeScene.ts` for
 * the score.
 *
 * ⚠️ Every word and every card is a placeholder. The mechanics are real; the
 * content is not, and nothing about her experience has been invented. The
 * earlier static draft of this page — headline, experience cards, client strip
 * — is still in `components/Resume`, unused, for the parts of it that will be
 * folded into the scene once the real content arrives.
 *
 * ---------------------------------------------------------------------------
 * TWO COMPOSITIONS, CHOSEN BY WIDTH
 * ---------------------------------------------------------------------------
 * Below the breakpoint the scene is replaced wholesale rather than restyled —
 * see the note at the top of {@link ResumeSceneMobile} for why a scrub track of
 * left/right pairs placed around a face has no small-screen form. The branch is
 * here, at the page, so that the scene itself never has to know: on a desktop
 * viewport `ResumeSceneMobile` is not mounted, and on a phone `ResumeScene` is
 * not — neither can affect the other.
 */
export default function ResumePage() {
  const compact = useCompactViewport();
  usePageMeta({ ...PAGE_META.resume, image: SITE.image });

  return compact ? <ResumeSceneMobile /> : <ResumeScene />;
}
