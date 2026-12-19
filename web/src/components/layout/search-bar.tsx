import type { FormEvent } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui'

export interface SearchBarProps {
  placeholder: string
  value: string
  onChange: (value: string) => void
  onSubmit: (value: string) => void
  className?: string
}

export function SearchBar({ placeholder, value, onChange, onSubmit, className }: SearchBarProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(value)
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={className}>
      <Input
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        leftIcon={<Search size={24} strokeWidth={2} aria-hidden="true" />}
      />
    </form>
  )
}
