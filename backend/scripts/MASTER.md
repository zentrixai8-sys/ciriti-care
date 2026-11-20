Product master import
=====================

Run from `backend` with its MongoDB environment configured:

```powershell
npm run seed:master -- --input "C:\path\PRODUCTS DETAILS.xlsx"
npm run seed:master -- --input "C:\path\PRODUCTS DETAILS.xlsx" --apply
```

The first command validates and reports the workbook without writing. `--apply` inserts products into `master` (`MONGODB_MASTER_COLLECTION` can override the collection name). Repeating the import keeps existing records and their manually edited rates. Add `--update-existing` explicitly to replace imported fields from a newer workbook.

Expected columns are S NO, PRODUCT NAME, SPECIFICATION, HSN NO, GST %, PURCHASE PRICE and SALE PRICE. Specification-only rows belong to the preceding product. Source rows, sheet, workbook SHA-256 and original serial are retained. Product codes and import keys have unique indexes; no products are deleted by import.

Administrators manage prices and full specifications under **Inventory → Product Master**. Quotation selection uses the sale price and excludes purchase costs. New quotations save a product and rate snapshot, so subsequent master changes leave previously saved quotations intact. Custom quotation prices remain supported.
