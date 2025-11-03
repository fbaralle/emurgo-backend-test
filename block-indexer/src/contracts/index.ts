// src/blocks/ports.ts
export interface ChainStateService {
  /** Returns current chain tip height (0 if no blocks yet). */
  getCurrentHeight(): Promise<number>;
}

export interface UtxoReadRepository {
  /** Returns the UTXO amount and spent flag for a previous output, or null if not found. */
  findByTxIdAndIndex(
    txId: string,
    index: number,
  ): Promise<{ amount: number; spent: boolean } | null>;
}
