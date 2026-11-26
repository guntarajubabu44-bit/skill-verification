import { apiClient } from '@/lib/apiClient'

type Envelope<T> = { data: T }

export type PaymentBreakdown = {
  fee: number
  platformCut: number
  verifierPay: number
  gst: number
}

export type PaymentRecord = {
  _id: string
  amountPaise: number
  platformFeePaise: number
  verifierSharePaise: number
  currency: string
  status: 'created' | 'paid' | 'held' | 'released' | 'refunded' | 'failed' | string
  breakdown: PaymentBreakdown
  timeline: { status: string; at: string; note: string }[]
  createdAt: string
  updatedAt: string
  submission?: string | { _id: string; attempt?: number; status?: string }
  challenge?: string | { _id: string; title: string }
  learner?: { _id: string; name: string; email?: string }
  verifier?: { _id: string; name: string }
}

export type PaymentOrder = {
  payment: PaymentRecord
  razorpayOrder: { id: string; amount: number; currency: string; key: string }
}

export const paymentApi = apiClient.injectEndpoints({
  endpoints: (builder) => ({
    createPaymentOrder: builder.mutation<PaymentOrder, { submissionId: string }>({
      query: (body) => ({ url: 'payments/orders', method: 'POST', body }),
      transformResponse: (response: Envelope<PaymentOrder>) => response.data,
      invalidatesTags: ['Payment'],
    }),
    verifyPayment: builder.mutation<PaymentRecord, {
      razorpay_order_id: string
      razorpay_payment_id: string
      razorpay_signature: string
    }>({
      query: ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) => ({
        url: 'payments/verify',
        method: 'POST',
        body: {
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
        },
      }),
      transformResponse: (response: Envelope<{ payment: PaymentRecord }>) =>
        response.data.payment,
      invalidatesTags: ['Payment'],
    }),
    getPaymentHistory: builder.query<PaymentRecord[], void>({
      query: () => 'payments/history',
      transformResponse: (response: Envelope<{ payments: PaymentRecord[] }>) =>
        response.data.payments,
      providesTags: ['Payment'],
    }),
  }),
})

export const {
  useCreatePaymentOrderMutation,
  useVerifyPaymentMutation,
  useGetPaymentHistoryQuery,
} = paymentApi