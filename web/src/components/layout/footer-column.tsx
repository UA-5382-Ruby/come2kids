import { NavLink } from 'react-router-dom'

export interface FooterLink {
  label: string
  href: string
}

export interface FooterSection {
  title: string
  links: FooterLink[]
}

export interface FooterColumnProps {
  title: string
  links: FooterLink[]
}

export function FooterColumn({ title, links }: FooterColumnProps) {
  return (
    <div>
      <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.06em] leading-[1.4] text-ink-400">
        {title}
      </h3>
      <ul className="flex flex-col gap-3">
        {links.map((link) => (
          <li key={link.href}>
            <NavLink
              to={link.href}
              className="text-base font-semibold leading-[1.4] text-brand hover:text-brand-hover focus-visible:shadow-focus-ring focus-visible:rounded-sm"
            >
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
