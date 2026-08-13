// Simple PDF generation using print-to-PDF approach via a new window.
// This avoids external dependencies and uses the browser's native print capability.

export function printDocument(htmlContent: string, title: string) {
  const printWindow = window.open('', '_blank', 'width=800,height=900');
  if (!printWindow) {
    alert('Por favor, permite las ventanas emergentes para generar el PDF.');
    return;
  }
  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>${title}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Inter', Arial, sans-serif;
          padding: 40px;
          color: #1e293b;
          font-size: 14px;
          line-height: 1.6;
        }
        .header {
          text-align: center;
          border-bottom: 3px solid #2563eb;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }
        .header h1 {
          color: #1e3a8a;
          font-size: 22px;
          margin-bottom: 5px;
        }
        .header p {
          color: #64748b;
          font-size: 13px;
        }
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px 30px;
          margin-bottom: 25px;
        }
        .info-item label {
          font-size: 11px;
          text-transform: uppercase;
          color: #94a3b8;
          font-weight: 600;
          display: block;
          margin-bottom: 2px;
        }
        .info-item span {
          font-size: 14px;
          font-weight: 500;
          color: #1e293b;
        }
        .section-title {
          background: #eff6ff;
          padding: 10px 15px;
          border-left: 4px solid #2563eb;
          font-weight: 600;
          color: #1e40af;
          margin: 25px 0 15px;
          font-size: 14px;
        }
        .description-box {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 15px;
          min-height: 100px;
          white-space: pre-wrap;
        }
        .signature-area {
          margin-top: 60px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 60px;
        }
        .signature-line {
          border-top: 1px solid #475569;
          padding-top: 8px;
          text-align: center;
          font-size: 12px;
          color: #64748b;
        }
        .footer {
          margin-top: 40px;
          text-align: center;
          font-size: 11px;
          color: #94a3b8;
          border-top: 1px solid #e2e8f0;
          padding-top: 15px;
        }
        .badge {
          display: inline-block;
          padding: 2px 10px;
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 600;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 10px;
        }
        th, td {
          border: 1px solid #e2e8f0;
          padding: 8px 12px;
          text-align: left;
          font-size: 13px;
        }
        th {
          background: #f1f5f9;
          font-weight: 600;
          color: #475569;
        }
        .stat-box {
          display: inline-block;
          background: #f1f5f9;
          border-radius: 8px;
          padding: 15px 25px;
          text-align: center;
          margin: 5px;
        }
        .stat-box .number {
          font-size: 28px;
          font-weight: 700;
          color: #2563eb;
        }
        .stat-box .label {
          font-size: 12px;
          color: #64748b;
        }
        @media print {
          body { padding: 20px; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      ${htmlContent}
      <div class="footer">
        Documento generado por el Sistema de Coordinación Escolar — ${new Date().toLocaleString('es-VE')}
      </div>
      <script>
        window.onload = function() { window.print(); };
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
}
