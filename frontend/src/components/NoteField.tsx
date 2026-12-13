interface NoteFieldProps {
  defaultValue?: string
  placeholder?: string
}

/** Detalhe curto opcional exibido abaixo do nome do produto, como "integral" ou "2 kg". */
export function NoteField({ defaultValue, placeholder = 'Ex.: integral, 2 kg, sem lactose' }: NoteFieldProps) {
  return (
    <label className="block text-sm font-semibold">
      Detalhe <span className="font-normal text-muted">(opcional)</span>
      <input
        className="field mt-2"
        name="note"
        defaultValue={defaultValue ?? ''}
        maxLength={80}
        placeholder={placeholder}
      />
    </label>
  )
}
