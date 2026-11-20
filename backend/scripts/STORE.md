# Medical stock workbook import

Run from `backend` with the configured MongoDB environment:

```powershell
npm run seed:store -- --input 'C:\path\medical_stock_management_v2.xlsx'
npm run seed:store -- --input 'C:\path\medical_stock_management_v2.xlsx' --apply
```

The first command validates and previews the workbook without writing to MongoDB.
The second inserts into `storeitems` and archives the complete original workbook,
all parsed sheets and the import summary in `storeimports`, keyed by file SHA-256.

- Items, Purchase and Sales sheets contribute to the SKU list. Only identical
  duplicate item definitions are merged; conflicting definitions abort validation.
- Purchase and sale quantities form historical IN/OUT entries with source row,
  date, supplier/customer and transaction rate. Zero-quantity rows remain in the
  source archive. Cached formula totals are not used for stock balances.
- Latest dated purchase supplies the preferred supplier and purchase cost.
  Source minimum stock is retained. The normal store target default applies.
- No opening stock, serials, batches, physical locations or packaging conversions
  are assumed. Negative closing balances retain their original ledger and show a
  reconciliation warning; available stock is held at zero. An administrator can
  reconcile using a revision-protected physical count with a recorded reason.
- Repeating an import never overwrites item data, stock changes or movement history.
  A matching SKU belonging to another source requires manual matching and aborts
  before any import writes. A later workbook does not update previously imported
  SKUs automatically.
- Product Master and quotation sale prices are not changed by this import.

Validation:

```powershell
node --env-file=.env --test --test-isolation=none src/storeWorkbook.test.js src/storeInventory.test.js
```
