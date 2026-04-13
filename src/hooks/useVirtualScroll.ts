import { useVirtualizer, type VirtualizerOptions } from '@tanstack/react-virtual'

export function useVirtualScroll<TScrollElement extends Element, TItemElement extends Element>(
  options: VirtualizerOptions<TScrollElement, TItemElement>,
) {
  return useVirtualizer(options)
}

export type { VirtualItem } from '@tanstack/react-virtual'
