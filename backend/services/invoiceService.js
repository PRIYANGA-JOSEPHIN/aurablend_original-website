const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");

const INVOICE_DIR = path.join(__dirname, "../invoices");

function money(n) {
  return `Rs ${Number(n).toFixed(2)}`;
}

/**
 * Generates a tax-invoice style PDF for a paid order and saves it to
 * backend/invoices/<orderNumber>.pdf
 * Returns { invoiceNumber, invoicePath } where invoicePath is the file name
 * (relative to backend/invoices).
 */
async function generateInvoice(order) {
  fs.mkdirSync(INVOICE_DIR, { recursive: true });

  const invoiceNumber = `INV-${order.orderNumber}`;
  const fileName = `${order.orderNumber}.pdf`;
  const filePath = path.join(INVOICE_DIR, fileName);

  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    doc.fontSize(18).font("Helvetica-Bold").text("TAX INVOICE / BILL OF SUPPLY", { align: "center" });
    doc.fontSize(10).font("Helvetica").text("(Original for Recipient)", { align: "center" });
    doc.moveDown(1);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.5);

    doc.fontSize(11).font("Helvetica-Bold").text("Sold By: AuraBlend");
    doc.font("Helvetica").text("Coimbatore, Tamil Nadu, India");
    doc.moveDown(0.5);

    doc.font("Helvetica-Bold").text("Invoice Number: ", { continued: true }).font("Helvetica").text(invoiceNumber);
    doc.font("Helvetica-Bold").text("Invoice Date: ", { continued: true }).font("Helvetica").text(new Date().toLocaleDateString("en-IN"));
    doc.font("Helvetica-Bold").text("Order Number: ", { continued: true }).font("Helvetica").text(order.orderNumber);
    doc.moveDown(0.5);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.5);

    doc.font("Helvetica-Bold").text("Bill To / Ship To:");
    doc.font("Helvetica").text(order.customerName);
    doc.text(`Phone: ${order.phone}`);
    doc.text(`${order.deliveryAddress}, ${order.city}, ${order.state} - ${order.pincode}`);
    doc.moveDown(0.8);

    const top = doc.y;
    doc.font("Helvetica-Bold");
    doc.text("Description", 40, top, { width: 220 });
    doc.text("Qty", 270, top, { width: 50, align: "right" });
    doc.text("Unit Price", 330, top, { width: 90, align: "right" });
    doc.text("Total", 440, top, { width: 100, align: "right" });
    doc.moveDown(0.3);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.font("Helvetica");

    (order.items || []).forEach((it) => {
      const y = doc.y + 4;
      const lineTotal = Number(it.unitPrice) * it.quantity;
      doc.text(it.productName, 40, y, { width: 220 });
      doc.text(String(it.quantity), 270, y, { width: 50, align: "right" });
      doc.text(money(it.unitPrice), 330, y, { width: 90, align: "right" });
      doc.text(money(lineTotal), 440, y, { width: 100, align: "right" });
    });

    doc.moveDown(1);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.4);
    doc.font("Helvetica-Bold").fontSize(13).text(`Grand Total: ${money(order.totalAmount)}`, { align: "right" });

    doc.moveDown(1.2);
    doc.fontSize(10).font("Helvetica-Bold").text("Payment Details");
    doc.font("Helvetica").text(`Status: ${order.paymentStatus}`);
    if (order.payments && order.payments[0]) {
      doc.text(`Transaction ID: ${order.payments[0].razorpayPaymentId || "DEMO-TRANSACTION"}`);
      doc.text(`Method: ${order.payments[0].method || "Demo Gateway"}`);
    }

    doc.moveDown(1.5);
    doc.fontSize(9).fillColor("#777").text("This is a system-generated invoice.", { align: "center" });

    doc.end();
    stream.on("finish", resolve);
    stream.on("error", reject);
  });

  return { invoiceNumber, invoicePath: fileName };
}

function invoiceFilePath(fileName) {
  return path.join(INVOICE_DIR, fileName);
}

module.exports = { generateInvoice, invoiceFilePath };
