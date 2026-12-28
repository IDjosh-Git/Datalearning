# Retail sales and refunds reconciliation

These three related files contain fictional Nigerian retail transactions. Import the IDs as text, the dates as dates, and the amounts and quantities as numbers. Use SQL, Python, a spreadsheet, or a BI tool.

| File | One row per | Key | Rows |
| --- | --- | --- | ---: |
| orders.csv | checkout | order_id | 144 |
| order_lines.csv | item line within a checkout | line_id | 360 |
| refunds.csv | refund event for an item line | refund_id | 52 |

## Exercises

1. Verify each primary key is unique. Check that each line has an order and each refund has a line. Separate cancelled orders from completed orders.
2. Calculate discounted sales on each completed order line using quantity × unit price × (1 − discount_pct / 100). A discount_pct of 20 means 20%.
3. Calculate net sales by order month and region. First total refunds by line_id, then left-join that result to the order lines. Attribute refunds to the original order month for this question, and treat absent refunds as zero.
4. Rebuild the refund report by refund month. Explain why it differs from the view based on the original order month.
5. For each sales channel, calculate refunded units divided by completed units. Explain why joining individual refund events to order lines before summing can overstate the denominator.

## Reconciliation totals

- Completed orders — 133
- Completed discounted sales before refunds — ₦13,353,295
- Refunds — ₦542,810
- Net sales for the full dataset — ₦12,810,485
