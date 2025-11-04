# 📡 API Documentation

Base URL: `http://localhost:3000`

---

## 🧾 GET /balance/:address

Returns the current balance for a given wallet address.

### Example

```

GET /balance/addr1

```

### Response

```json
{
  "address": "addr1",
  "amount": 50
}
```

---

## 📦 POST /blocks

Submits a new block to the indexer.

### Validations

- **Height** must be exactly `current_height + 1`.
- **Block ID** must equal `sha256(height + transactionIds)`.
- **Sum(inputs)** = **Sum(outputs)** for every transaction.
- **Inputs** must reference existing, unspent UTXOs.

### Example

```json
{
  "height": 2,
  "id": "bcc72374f6bae75fd466694920670d4bfc3ee8ea0da6ff4ef797567404d10b2a",
  "transactions": [
    {
      "id": "tx6",
      "inputs": [
        { "txId": "tx5", "index": 0 },
        { "txId": "tx5", "index": 1 }
      ],
      "outputs": [
        { "address": "addr1", "value": 1 },
        { "address": "addr3", "value": 29 }
      ]
    }
  ]
}
```

### Success Response

```json
{
  "data": {
    "txs": [...],
    "spentUtxos": [...],
    "createdUtxos": [...]
  }
}
```

### Error Responses

| Code | Reason                          |
| ---- | ------------------------------- |
| 400  | Invalid height                  |
| 400  | Invalid block ID                |
| 400  | Inputs/outputs mismatch         |
| 400  | UTXO already spent or not found |

---

## ⏪ POST /rollback

Rolls back the chain to a specified height.

### Example

```
POST /rollback?height=1
```

### Response

```json
{
  "rolledBackTo": 1,
  "removedTxs": 5
}
```

### Validation Rules

- Height must be **lower** than the current height.
- Height must be **> 0**.
- Rollback distance cannot exceed **2000 blocks**.

---

## 🧠 Notes

- Balances are calculated from the **`core.wallet_balances` materialized view**.
- The view includes addresses even if their balance is 0 (all UTXOs spent).
- Schema and migrations handled by **Drizzle ORM**.
- Tests (`spec/*.e2e.spec.ts`) validate all rules and error cases.
