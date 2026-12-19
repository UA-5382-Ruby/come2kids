import { FooterColumn } from './footer-column'
import type { FooterSection } from './footer-column'
import { Logo } from './logo'

export interface AppFooterProps {
  logoAriaLabel: string
  logoInkText: string
  logoVioletText: string
  brandDescription: string
  sections: FooterSection[]
  copyright: string
}

export function AppFooter({
  logoAriaLabel,
  logoInkText,
  logoVioletText,
  brandDescription,
  sections,
  copyright,
}: AppFooterProps) {
  return (
    <footer className="bg-surface">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-12 px-[120px] py-16">
        <div className="grid grid-cols-[350px_20px_repeat(3,1fr)] gap-16">
          <div>
            <Logo
              ariaLabel={logoAriaLabel}
              inkText={logoInkText}
              violetText={logoVioletText}
              className="text-[28px]"
            />
            <p className="mt-4 text-xs leading-[1.4] text-ink-400">{brandDescription}</p>
          </div>
          <div />
          {sections.map((section) => (
            <FooterColumn key={section.title} title={section.title} links={section.links} />
          ))}
        </div>
        <div className="border-t border-ink-200" />
        <p className="text-xs leading-[1.4] text-ink-400">{copyright}</p>
      </div>
    </footer>
  )
}
