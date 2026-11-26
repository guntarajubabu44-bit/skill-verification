export function isPolitePeer(localUserId: string, remoteUserId: string) {
  return localUserId.localeCompare(remoteUserId) > 0
}

export function shouldIgnoreOffer({ polite, collision }: { polite: boolean; collision: boolean }) {
  return !polite && collision
}
