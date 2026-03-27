export const printReceipt = (sale, shopName = "Sandvince Retail Shop") => {
  const items = sale.items
    .map(
      (item) => `
    <tr>
      <td>${item.variant_name}</td>
      <td style="text-align:center">${item.quantity}</td>
      <td style="text-align:right">KES ${parseFloat(item.unit_price).toFixed(2)}</td>
      <td style="text-align:right">KES ${parseFloat(item.subtotal).toFixed(2)}</td>
    </tr>
  `,
    )
    .join("");

  const html = `
    <html>
    <head>
      <title>Receipt #${sale.id}</title>
      <style>
        body { font-family: monospace; font-size: 12px; width: 300px; margin: 0 auto; }
        h2, p { text-align: center; margin: 2px 0; }
        table { width: 100%; border-collapse: collapse; margin: 8px 0; }
        td { padding: 2px 4px; }
        .divider { border-top: 1px dashed #000; margin: 6px 0; }
        .total { font-weight: bold; font-size: 14px; }
      </style>
    </head>
    <body>
      <h2>${shopName}</h2>
      <p>Receipt #${sale.id}</p>
      <p>${new Date(sale.created_at).toLocaleString("en-KE")}</p>
      <p>Cashier: ${sale.cashier_name}</p>
      <div class="divider"></div>
      <table>
        <thead>
          <tr>
            <th style="text-align:left">Item</th>
            <th style="text-align:center">Qty</th>
            <th style="text-align:right">Price</th>
            <th style="text-align:right">Total</th>
          </tr>
        </thead>
        <tbody>${items}</tbody>
      </table>
      <div class="divider"></div>
      <table>
        <tr class="total">
          <td>TOTAL</td>
          <td style="text-align:right">KES ${parseFloat(sale.total_amount).toFixed(2)}</td>
        </tr>
        ${
          sale.payment_method === "cash"
            ? `
        <tr>
          <td>Cash Tendered</td>
          <td style="text-align:right">KES ${parseFloat(sale.amount_tendered).toFixed(2)}</td>
        </tr>
        <tr>
          <td>Change</td>
          <td style="text-align:right">KES ${parseFloat(sale.change_given).toFixed(2)}</td>
        </tr>`
            : `
        <tr>
          <td>Payment</td>
          <td style="text-align:right">${sale.payment_method_display}</td>
        </tr>
        <tr>
          <td>Ref</td>
          <td style="text-align:right">${sale.transaction_ref}</td>
        </tr>`
        }
      </table>
      <div class="divider"></div>
      <p>Thank you for shopping with us!</p>
    </body>
    </html>
  `;

  const win = window.open("", "_blank", "width=400,height=600");
  win.document.write(html);
  win.document.close();
  win.print();
};
