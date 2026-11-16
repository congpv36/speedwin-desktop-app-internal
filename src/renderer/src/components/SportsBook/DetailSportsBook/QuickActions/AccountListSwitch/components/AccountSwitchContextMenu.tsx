interface AccountSwitchContextMenuProps {
  x: number
  y: number
  visible: boolean
  onCut: () => void
  onCopy: () => void
  onPaste: () => void
}

export function AccountSwitchContextMenu({
  x,
  y,
  visible,
  onCut,
  onCopy,
  onPaste
}: AccountSwitchContextMenuProps) {
  if (!visible) return null

  return (
    <div
      className="absolute z-[1000] w-32 text-sm bg-layout-color"
      style={{
        top: y - 125,
        left: x - 40,
        transform: 'translate(-7px, -18px)'
      }}
    >
      <div
        className="pl-8 cursor-pointer border-t border-x border-border-default hover:bg-hover-default"
        onClick={onCut}
      >
        Cut
      </div>
      <div
        className="pl-8 cursor-pointer border border-border-default hover:bg-hover-default"
        onClick={onCopy}
      >
        Copy
      </div>
      <div
        className="pl-8 cursor-pointer border-b border-x border-border-default hover:bg-hover-default"
        onClick={onPaste}
      >
        Paste
      </div>
    </div>
  )
}
