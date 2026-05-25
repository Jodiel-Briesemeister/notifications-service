export function wrapEmailHtml(content: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family:Arial,sans-serif;background-color:#f4f4f4;margin:0;padding:20px;">
  <div style="max-width:600px;margin:0 auto;background-color:#ffffff;padding:40px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);">
    ${content}
    <hr style="border:none;border-top:1px solid #eee;margin:30px 0;">
    <p style="color:#999;font-size:12px;text-align:center;">
      Este é um email automático. Por favor, não responda.
    </p>
  </div>
</body>
</html>`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount);
}
