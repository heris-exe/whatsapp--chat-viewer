const PALETTE = [
  '#E91E63',
  '#9C27B0',
  '#673AB7',
  '#2196F3',
  '#009688',
  '#4CAF50',
  '#FF9800',
  '#FF5722',
]

export function authorColor(name: string): string {
  let h = 0
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) | 0
  }
  return PALETTE[Math.abs(h) % PALETTE.length]
}
