import { useId, useState } from 'react'

import { Input } from '@/components/ui'

import { formatPriceMinor, parsePriceMinor, parseQuantity } from './price'

export interface TicketTypeEditorPatch {
  name?: string
  priceMinor?: number
  quantity?: number
  saleStartAt?: string
  saleEndAt?: string
}

export interface TicketTypeEditorRowProps {
  /** When true (tickets already sold) price and quantity are disabled. */
  locked: boolean
  name: string
  /** Price in minor units (e.g. cents). */
  priceMinor: number
  quantity: number
  /** Sale start in `datetime-local` format: `YYYY-MM-DDTHH:mm` (local time, no zone). */
  saleStartAt?: string
  /** Sale end in `datetime-local` format: `YYYY-MM-DDTHH:mm` (local time, no zone). */
  saleEndAt?: string
  /** Emits only the changed field(s). Invalid price/quantity drafts are never emitted. */
  onChange: (patch: TicketTypeEditorPatch) => void
  nameLabel: string
  priceLabel: string
  quantityLabel: string
  saleStartLabel: string
  saleEndLabel: string
  /** Explains why price and quantity are disabled; shown only when `locked`. */
  lockedHint: string
  /** Error text for an unparsable price draft. */
  priceInvalidLabel: string
  /** Error text for an invalid quantity draft (must be a non-negative integer). */
  quantityInvalidLabel: string
}

/**
 * Editable ticket type row. Price and quantity are kept as local draft strings so the
 * user can type intermediate values ("1.", "") ; they are committed via `onChange` only
 * when valid, and reverted/reformatted to the props on blur. A locked row counts as not
 * focused (a disabled input may never fire blur), so its drafts always resync.
 */
export function TicketTypeEditorRow({
  locked,
  name,
  priceMinor,
  quantity,
  saleStartAt,
  saleEndAt,
  onChange,
  nameLabel,
  priceLabel,
  quantityLabel,
  saleStartLabel,
  saleEndLabel,
  lockedHint,
  priceInvalidLabel,
  quantityInvalidLabel,
}: TicketTypeEditorRowProps) {
  const hintId = useId()
  const [draft, setDraft] = useState(() => formatPriceMinor(priceMinor))
  const [quantityDraft, setQuantityDraft] = useState(() => String(quantity))
  const [priceFocused, setPriceFocused] = useState(false)
  const [quantityFocused, setQuantityFocused] = useState(false)
  const [seenPriceMinor, setSeenPriceMinor] = useState(priceMinor)
  const [seenQuantity, setSeenQuantity] = useState(quantity)
  const [seenLocked, setSeenLocked] = useState(locked)

  const priceEditing = priceFocused && !locked
  const quantityEditing = quantityFocused && !locked
  const justLocked = locked && !seenLocked

  if (seenPriceMinor !== priceMinor || justLocked) {
    setSeenPriceMinor(priceMinor)
    if (!priceEditing) setDraft(formatPriceMinor(priceMinor))
  }
  if (seenQuantity !== quantity || justLocked) {
    setSeenQuantity(quantity)
    if (!quantityEditing) setQuantityDraft(String(quantity))
  }
  if (seenLocked !== locked) setSeenLocked(locked)

  const priceInvalid = parsePriceMinor(draft) === null
  const quantityInvalid = parseQuantity(quantityDraft) === null
  const lockedDescribedBy = locked ? hintId : undefined

  // TODO(track-4.4): RHF fields
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label={nameLabel}
          value={name}
          onChange={(e) => onChange({ name: e.target.value })}
        />
        <Input
          label={priceLabel}
          type="text"
          inputMode="decimal"
          value={draft}
          disabled={locked}
          aria-describedby={lockedDescribedBy}
          error={priceInvalid ? priceInvalidLabel : undefined}
          onFocus={() => setPriceFocused(true)}
          onBlur={() => {
            setPriceFocused(false)
            setDraft(formatPriceMinor(priceMinor))
          }}
          onChange={(e) => {
            const next = e.target.value
            setDraft(next)
            const parsed = parsePriceMinor(next)
            if (parsed !== null) onChange({ priceMinor: parsed })
          }}
        />
        <Input
          label={quantityLabel}
          type="text"
          inputMode="numeric"
          value={quantityDraft}
          disabled={locked}
          aria-describedby={lockedDescribedBy}
          error={quantityInvalid ? quantityInvalidLabel : undefined}
          onFocus={() => setQuantityFocused(true)}
          onBlur={() => {
            setQuantityFocused(false)
            setQuantityDraft(String(quantity))
          }}
          onChange={(e) => {
            const next = e.target.value
            setQuantityDraft(next)
            const parsed = parseQuantity(next)
            if (parsed !== null) onChange({ quantity: parsed })
          }}
        />
        <Input
          label={saleStartLabel}
          type="datetime-local"
          value={saleStartAt ?? ''}
          onChange={(e) => onChange({ saleStartAt: e.target.value })}
        />
        <Input
          label={saleEndLabel}
          type="datetime-local"
          value={saleEndAt ?? ''}
          onChange={(e) => onChange({ saleEndAt: e.target.value })}
        />
      </div>
      {locked && (
        <p id={hintId} className="text-xs text-ink-600">
          {lockedHint}
        </p>
      )}
    </div>
  )
}
