export function incrementUnreadCount(count: number | undefined) {
  return (count || 0) + 1
}
