// src/blocks/block.schema.ts
import { z } from 'zod';

export const OutputSchema = z.object({
  address: z.string().min(1, 'address is required'),
  value: z.number().int().nonnegative(),
});

export const InputSchema = z.object({
  txId: z.string().min(1, 'txId is required'),
  index: z.number().int().min(0),
});

export const TransactionSchema = z.object({
  id: z.string().min(1, 'transaction id is required'),
  inputs: z.array(InputSchema),
  outputs: z
    .array(OutputSchema)
    .min(1, 'transaction must have at least one output'),
});

export const BlockSchema = z.object({
  id: z.string().min(1, 'block id is required'),
  height: z.number().int().min(1),
  transactions: z
    .array(TransactionSchema)
    .min(1, 'block must have at least one transaction'),
});

export type Output = z.infer<typeof OutputSchema>;
export type Input = z.infer<typeof InputSchema>;
export type Transaction = z.infer<typeof TransactionSchema>;
export type Block = z.infer<typeof BlockSchema>;
