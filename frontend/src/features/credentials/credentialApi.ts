import { apiClient } from '@/lib/apiClient'
type Envelope<T> = { data: T }
export type Credential = {
  _id: string; credentialId: string; learner: { _id: string; name: string }; skill: { _id?: string; name: string; category?: string } | string
  challenge: { title: string; difficulty?: string } | string; verifier?: { name: string } | string; verifierName?: string; verifierCompany?: string
  score: number; level: string; status: string; issuedAt: string; expiresAt?: string; revokedAt?: string; revokedReason?: string
  evidence: { _id?: string; type: string; url: string; name: string; notes?: string }[]
  review?: { rubricScores?: { criterion: string; score: number; maxScore: number; comments?: string }[]; feedback?: string }
  rubricScores?: { criterion: string; score: number; maxScore: number; comments?: string }[]
  hash?: string
}
export type Verification = {
  status: 'valid' | 'revoked' | 'expired' | 'tampered' | 'not_found'
  checks: { hashMatch: boolean; signatureValid: boolean; notRevoked: boolean; notExpired?: boolean }
  safePublicData: Credential | null
}
export type Proof = { algorithm: string; anchorTxHash?: string | null; canonicalPayload: string; credentialId: string; hash: string; issuedAt: string; publicKey: string; signature: string; signingKeyId: string; status: string }
export const credentialApi = apiClient.injectEndpoints({ endpoints: (builder) => ({
  getMyCredentials: builder.query<Credential[], void>({ query: () => 'credentials', transformResponse: (r: Envelope<{ credentials: Credential[] }>) => r.data.credentials, providesTags: ['Credential'] }),
  getCredential: builder.query<Credential, string>({ query: (id) => `credentials/${encodeURIComponent(id)}`, transformResponse: (r: Envelope<{ credential: Credential }>) => r.data.credential, providesTags: (_r,_e,id) => [{ type: 'Credential', id }] }),
  verifyCredential: builder.query<Verification, string>({ query: (id) => `verify/${encodeURIComponent(id)}`, transformResponse: (r: Envelope<Verification>) => r.data, async onQueryStarted(_id, { dispatch, queryFulfilled }) { try { await queryFulfilled } catch { /* not found is rendered from the query error */ } }, providesTags: (_r,_e,id) => [{ type: 'Credential', id }], keepUnusedDataFor: 0 }),
  getCredentialProof: builder.query<Proof, string>({ query: (id) => `credentials/${encodeURIComponent(id)}/proof`, transformResponse: (r: Envelope<{ proof: Proof }>) => r.data.proof }),
  revokeCredential: builder.mutation<Credential, { id: string; reason: string }>({ query: ({ id, reason }) => ({ url: `credentials/${encodeURIComponent(id)}/revoke`, method: 'POST', body: { reason } }), transformResponse: (r: Envelope<{ credential: Credential }>) => r.data.credential, invalidatesTags: (_r,_e,arg) => [{ type: 'Credential', id: arg.id }, 'Credential'] }),
}) })
export const { useGetMyCredentialsQuery, useGetCredentialQuery, useVerifyCredentialQuery, useGetCredentialProofQuery, useRevokeCredentialMutation } = credentialApi
